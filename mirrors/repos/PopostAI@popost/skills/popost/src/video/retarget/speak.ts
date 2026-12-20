import { nativeBeats, nativeClipFiles, withNonAiSpeech } from '../native-audio';
import { sourceBeats } from '../template/structure';
/**
 * A plan with a voice: the lines of every beat are spoken (a beat the reference only said is spoken and not drawn),
 * time is re-flowed to the spoken lines, the clips are laid on one track, and the words of that track are written token
 * by token: from the speaker's own word times when it gives them, else from a transcript of the mixed voice when a
 * transcriber is available, else spread evenly over each line. With fitTempo, a line that would run over its beat is
 * first sped up a little (tempo.ts). Notes say which lines ran long and what the voice did to the length. The one implementation behind
 * "retarget --speak" and a spoken template fill.
 */
import type { Runtime } from '../../runtime';
import { withTempDir } from '../host';
import { runFfmpegOk } from '../media/ffmpeg';
import { toFrames } from '../speech/index';
import type { Transcriber, Transcript } from '../speech/types';
import { speechPrice } from '../voice/hosted';
import { wordTimesPlan, type WordTimesPlan } from '../voice/word-times';
import { mixLines, mixPieces, speakLines, speaksHosted, type Speaker, type SpokenTime, type VoiceLine, type VoicePiece } from '../voice/index';
import type { PriceItem } from '../wallet';
import { targetFps } from './fps';
import { retarget, spokenForm, type RetargetInput, type RetargetOutput, type RetargetPlan } from './index';
import { HEARD_TEMPO, overrunNotes } from './pace';
import { unmark } from './marks';
import { fitTempo, speedUp } from './tempo';
import { pausesOf } from './pauses';
import { endsClause, flowOf, lengthCap, lengthTempo, lineSpans, piecesOf, punctuates, sentencesOf, spreadWords, takesOf, type Sentences, type Span, type Take, type TakePiece } from './takes';
import type { RetargetTiming } from './index';
import type { SpokenWord } from '../speech/types';
import { voiceWords, type VoiceWords } from './words';
import { writeVoiceReceipt } from '../project/check-sound';

export const VOICE_FILE = 'assets/voice.m4a';
export const WORDS_FILE = 'assets/voice.words.json';

export interface SpokenRetarget { result: RetargetOutput; lines: VoiceLine[]; words?: VoiceWords; notes: string[] }

/** What a transcriber hears in the mixed voice, in project frames. undefined (with a note) when it fails: words are then estimated. */
const hear = (rt: Runtime, voice: string, fps: number, transcriber: Transcriber, language: string | undefined, notes: string[]): Promise<Transcript | undefined> =>
  withTempDir(rt, 'popost-video-voice-', async (dir) => {
    try {
      const wav = rt.path.join(dir, 'voice.wav');
      await runFfmpegOk(rt, ['-y', '-i', voice, '-vn', '-ac', '1', '-ar', '16000', '-c:a', 'pcm_s16le', wav]);
      return toFrames(await transcriber.transcribe(wav, language), fps);
    } catch (e) {
      notes.push('The voice could not be transcribed (' + (e instanceof Error ? e.message.split('\n')[0] : String(e)) + '); word times are spread evenly over each line.');
      return undefined;
    }
  });

/** The speaker's own word times as a transcript on the project's clock, when every spoken line has them. */
const spokenTranscript = (lines: VoiceLine[], starts: number[], fps: number): Transcript | undefined => {
  const spoken = lines.map((l, i) => ({ l, start: starts[i] ?? 0 })).filter((x) => x.l.file);
  if (!spoken.length || spoken.some((x) => !x.l.words?.length)) return undefined;
  return {
    language: '', fps,
    words: spoken.flatMap(({ l, start }) => (l.words ?? []).map((w) => ({ text: w.text, start: start + Math.round(w.start * fps), end: start + Math.max(Math.round(w.start * fps) + 1, Math.round(w.end * fps)), confidence: 1 }))),
  };
};

export interface SpeakOptions {
  input: Omit<RetargetInput, 'spoken' | 'wordsFile'>;
  outDir: string;
  speaker: Speaker;
  transcriber?: Transcriber;
  language?: string;
  /** A beat keeps its reference length when its line is shorter (RetargetInput.spoken.hold). */
  hold?: boolean;
  /** Preserve long silent reference holds between phrases; otherwise a take stays continuous. */
  keepPauses?: boolean;
  /** A line that would run over its beat is sped up by at most this much (1.12: hardly heard); undefined: never. */
  fitTempo?: number;
}

/**
 * The lines a plan has spoken, as the voice says them: without their marks (marks.ts; retarget draws them), in their
 * spoken form. dialogue: the beats the person of a clip says, which the voice leaves out ("": not spoken).
 */
export const spokenLinesOf = (plan: RetargetPlan, dialogue: readonly number[] = []): string[] => (plan.captions ?? []).map((l, i) => (dialogue.includes(i) ? '' : spokenForm(unmark(l).text, plan.say)));

/** The sentences of a plan's "narration" over the lines the voice says; undefined without one. Throws what keeps them from fitting. */
export const narrationOf = (plan: RetargetPlan, spoken: readonly string[]): Sentences | undefined => {
  const narration = (plan.narration ?? []).filter((t) => t.trim());
  if (!narration.length) return undefined;
  const fit = sentencesOf(spoken, narration);
  if ('problem' in fit) throw new Error(fit.problem);
  return fit;
};

/** The takes a plan is spoken in: by its narration's sentences when it has them, else by its caption lines. */
const takesOfPlan = (plan: RetargetPlan, spoken: readonly string[]): Take[] => takesOf(spoken, narrationOf(plan, spoken));

/** What speaking a plan costs with popost.ai (free quotes): nothing when a speaker of the user's own speaks its voice. */
export const spokenPrice = (rt: Runtime, plan: RetargetPlan, dialogue: readonly number[] = []): Promise<PriceItem[]> =>
  // popost.ai times its words, so it speaks the narration in takes (takes.ts): one price a take.
  speaksHosted(rt, plan.voice) ? speechPrice(rt, takesOfPlan(plan, spokenLinesOf(plan, dialogue)).map((t) => t.text), plan.voice, plan.speed ?? 1) : Promise.resolve([]);

/**
 * What a spoken plan costs and how its words are timed: the speech, and for a voice that gives no word times the
 * hearing of it (voice/word-times.ts). `hear` false: no transcriber is given to speakRetarget.
 */
export const spokenCost = async (rt: Runtime, plan: RetargetPlan, dialogue: readonly number[] = [], o: { noWordTimes?: boolean } = {}): Promise<WordTimesPlan> => {
  const speech = await spokenPrice(rt, plan, dialogue);
  if (!speaksHosted(rt, plan.voice)) return { items: speech, hear: true };
  const timing = await wordTimesPlan(rt, spokenLinesOf(plan, dialogue), plan.voice, { ...(o.noWordTimes ? { declined: true } : {}) });
  return { ...timing, items: [...speech, ...timing.items] };
};

/**
 * A take as spoken: its clip, the words in it (seconds from its first sound), where its lines are, where the speaker
 * paused (pauses.ts; on the clock of spans: the take as first spoken), the lines that run on, and how it is cut.
 */
interface SpokenTake { take: Take; clip: VoiceLine; words: SpokenTime[]; spans: Span[]; pauses: Span[]; runsOn: (line: number) => boolean; pieces: TakePiece[] }

/** The words of a take: the speaker's, else what a transcriber hears in it, else spread over it (with a note). */
const takeWords = async (rt: Runtime, o: SpeakOptions, clip: VoiceLine, lines: string[], fps: number, notes: string[]): Promise<{ words: SpokenTime[]; own: boolean }> => {
  if (clip.words?.length) return { words: clip.words, own: true };
  const heard = o.transcriber && clip.file ? await hear(rt, clip.file, fps, o.transcriber, o.language, notes) : undefined;
  if (heard?.words.length) return { words: heard.words.map((w) => ({ text: w.text, start: w.start / fps, end: w.end / fps })), own: false };
  notes.push('A take came back without word times and nothing could hear it: its lines are placed by their share of its words.');
  return { words: spreadWords(lines, clip.frames / fps), own: false };
};

/** The takes at a tempo, as the re-flow sees them: their lines' places t times sooner, cut again where the reference holds. */
const atTempo = (said: readonly SpokenTake[], t: number, ref: RetargetTiming, fps: number, o: SpeakOptions): SpokenTake[] =>
  said.map((s) => {
    const at = (xs: readonly Span[]): Span[] => (t === 1 ? [...xs] : xs.map((x) => ({ start: x.start / t, end: x.end / t })));
    const spans = at(s.spans);
    return { ...s, spans, pieces: piecesOf(s.take, spans, ref, fps, o.hold === true, o.keepPauses === true, { pauses: at(s.pauses), runsOn: s.runsOn }) };
  });

/** What the re-flow needs from the takes (takes.ts, flowOf). */
const flowOfTakes = (said: readonly SpokenTake[], fps: number, count: number) => {
  const spanOf = (i: number): Span => { const t = said.find((s) => s.take.lines.includes(i)) as SpokenTake; return t.spans[t.take.lines.indexOf(i)] as Span; };
  return flowOf(said.flatMap((t) => t.pieces), spanOf, fps, count);
};

/**
 * Keeps the reference's length with one tempo for the whole reading: when the video the voice gives runs longer than
 * the reference, every take is sped up by one tempo (pitch kept), the least that fits, at most lengthCap(--fit-tempo).
 */
const fitLength = async (rt: Runtime, said: SpokenTake[], ref: RetargetTiming, fps: number, o: SpeakOptions, notes: string[]): Promise<SpokenTake[]> => {
  const count = spokenLinesOf(o.input.plan, o.input.dialogue).length;
  const total = (t: number): number => {
    const flow = flowOfTakes(atTempo(said, t, ref, fps, o), fps, count);
    return retarget({ ...o.input, spoken: { frames: flow.frames, next: flow.next, ...(o.hold ? { hold: true } : {}) } }).timing?.total ?? Infinity;
  };
  const cap = lengthCap(o.fitTempo), natural = total(1);
  const tempo = lengthTempo(total, ref.total, cap);
  const s = (frames: number): string => (frames / fps).toFixed(1) + ' s';
  if (tempo <= 1) {
    if (natural < ref.total * 0.95) notes.push('The narration gives ' + s(natural) + ' against the reference\'s ' + s(ref.total) + ': the video is that much shorter (the picture follows the voice).');
    return said;
  }
  const faster: SpokenTake[] = [];
  for (const t of said) {
    const clip = await speedUp(rt, { ...t.clip, words: t.words }, tempo, fps);
    // The pauses are heard again in the faster clip, and kept on the clock of the spans (atTempo brings both to the clip's).
    const pauses = clip.file ? (await pausesOf(rt, clip.file)).map((x) => ({ start: x.start * tempo, end: x.end * tempo })) : t.pauses;
    faster.push({ ...t, clip, pauses, words: clip.words ?? t.words.map((w) => ({ ...w, start: w.start / tempo, end: w.end / tempo })) });
  }
  const after = total(tempo), over = after - ref.total;
  notes.push('The narration gave ' + s(natural) + ' against the reference\'s ' + s(ref.total) + ': every take sped up ' + tempo.toFixed(2) + ' (pitch kept), so the video is ' + s(after) + '.' +
    (over > 0 ? ' That is the most (' + cap + '); it is still ' + s(over) + ' longer: shorten the lines by about ' + Math.round((over / after) * 100) + '% of their words, or allow more with --fit-tempo (at most 1.5).' : '') +
    (tempo > HEARD_TEMPO ? ' A reading sped up more than ' + HEARD_TEMPO + ' sounds hurried: for a natural pace shorten the lines by about ' + Math.round((1 - HEARD_TEMPO / tempo) * 100) + '% of their words and speak them again.' : ''));
  return atTempo(faster, tempo, ref, fps, o);
};

/** The pieces of the takes laid where their first lines' beats begin, and their words on the project's clock. */
const layTakes = (takes: readonly SpokenTake[], timing: RetargetTiming, fps: number, notes: string[]): { pieces: VoicePiece[]; words: SpokenWord[] } => {
  const pieces: VoicePiece[] = [], words: SpokenWord[] = [];
  for (const t of takes) for (const p of t.pieces) {
    const spanOf = (i: number): Span => t.spans[t.take.lines.indexOf(i)] as Span;
    const lead = p.lines[0] as number;
    const at0 = (timing.starts[lead] ?? 0) / fps - (spanOf(lead).start - p.from);
    const from = at0 < 0 ? p.from - at0 : p.from, at = Math.max(0, at0);
    pieces.push({ file: t.clip.file as string, from, ...(p.to === undefined ? {} : { to: p.to }), at });
    for (const w of t.words) if (w.start >= from - 1e-6 && (p.to === undefined || w.start < p.to)) {
      const start = Math.round((at + w.start - from) * fps);
      words.push({ text: w.text, start, end: Math.max(start + 1, Math.round((at + w.end - from) * fps)), confidence: 1 });
    }
    const drift = p.lines.map((i) => Math.abs(at + spanOf(i).start - from - (timing.starts[i] ?? 0) / fps)).reduce((a, b) => Math.max(a, b), 0);
    if (drift > 1.5 / fps) notes.push('The voice of captions[' + p.lines.join(', ') + '] is ' + drift.toFixed(2) + ' s off its beats.');
  }
  return { pieces, words };
};

/**
 * The narration spoken in takes and the picture re-flowed to it (takes.ts): one call a take, the lines found in it by
 * the speaker's word times, each beat as long as its line in the take. A take stays continuous across the reference's
 * pauses unless asked to preserve a hold, or --keep-length holds a beat.
 */
const speakInTakes = async (rt: Runtime, o: SpeakOptions): Promise<SpokenRetarget> => {
  const { measure, plan } = o.input;
  const notes: string[] = [];
  const fps = targetFps(measure.source.fps, o.input.fps);
  const captions = (plan.captions ?? []).map((l) => unmark(l).text);
  const spoken = spokenLinesOf(plan, o.input.dialogue);
  // The reference's clock: nothing spoken, every beat as long as it was.
  const still = retarget({ ...o.input, spoken: { frames: spoken.map(() => 0) } });
  if (!still.timing) return { result: still, lines: [], notes };
  const ref = still.timing;
  const sentences = narrationOf(plan, spoken);
  const takes = takesOf(spoken, sentences);
  const clips = await speakLines(rt, { lines: takes.map((t) => t.text), dir: rt.path.join(o.outDir, 'assets', 'voice'), speaker: o.speaker, fps, name: 'take', ...(plan.voice ? { voice: plan.voice } : {}), ...(plan.speed ? { speed: plan.speed } : {}) });
  const said: SpokenTake[] = [];
  // In a narration that punctuates its lines, a line without punctuation runs on into the next: no take is cut after it.
  // With the narration's sentences, a line that does not end its sentence runs on, whatever its own punctuation.
  const joins = punctuates(spoken);
  const runsOn = (i: number): boolean => (sentences ? sentences.ends[i] === false : joins && !endsClause(spoken[i] ?? ''));
  let own = true;
  for (const [k, take] of takes.entries()) {
    const clip = clips[k] as VoiceLine, lines = take.lines.map((i) => spoken[i] ?? '');
    const got = await takeWords(rt, o, clip, lines, fps, notes);
    const words = got.words;
    own = own && got.own;
    const { spans, matched } = lineSpans(lines, words);
    if (matched < 0.6) notes.push('Only ' + Math.round(matched * 100) + '% of the words of the take of captions[' + take.lines[0] + '..' + take.lines[take.lines.length - 1] + '] were said as written: its lines are placed by the words around them.');
    const pauses = clip.file ? await pausesOf(rt, clip.file) : [];
    said.push({ take, clip, words, spans, pauses, runsOn, pieces: piecesOf(take, spans, ref, fps, o.hold === true, o.keepPauses === true, { pauses, runsOn }) });
  }
  const lengthNotes: string[] = [];
  const fitted = await fitLength(rt, said, ref, fps, o, lengthNotes);
  said.splice(0, said.length, ...fitted);
  const flow = flowOfTakes(said, fps, spoken.length);
  const result = retarget({ ...o.input, plan: { ...plan, sound: VOICE_FILE }, ...(plan.sound ? { music: plan.sound } : {}), spoken: { frames: flow.frames, next: flow.next, ...(o.hold ? { hold: true } : {}) }, wordsFile: WORDS_FILE });
  const fileOf = (i: number): string | undefined => said.find((s) => s.take.lines.includes(i))?.clip.file;
  const lines: VoiceLine[] = spoken.map((text, i) => (flow.frames[i] ? { text, file: fileOf(i) as string, frames: flow.frames[i] as number } : { text, frames: 0 }));
  if (!result.project || !result.timing) return { result, lines, notes };
  const cuts = said.flatMap((t) => t.pieces.filter((p) => p.why).map((p) => 'after captions[' + p.lines[p.lines.length - 1] + '] (' + p.why + ')'));
  notes.push(lines.filter((l) => l.file).length + ' line(s) spoken in ' + takes.length + ' take(s), one call each; the picture follows the voice: each beat lasts from its line\'s first word to the next line\'s' + (cuts.length ? '. A take is cut ' + cuts.join('; ') + '.' : '.'), ...lengthNotes);
  const laid = layTakes(said, result.timing, fps, notes);
  await mixPieces(rt, { pieces: laid.pieces, seconds: result.timing.total / fps, out: rt.path.join(o.outDir, VOICE_FILE) });
  await writeVoiceReceipt(rt, rt.path.join(o.outDir, VOICE_FILE), lines.filter((l) => l.file).length);
  const words = voiceWords({ lines: captions, starts: result.timing.starts, frames: flow.frames, fps, ...(plan.say ? { say: plan.say } : {}), transcript: { language: '', fps, words: laid.words } });
  await rt.fs.writeFile(rt.path.join(o.outDir, WORDS_FILE), JSON.stringify({ fps: words.fps, tokens: words.tokens }, null, 1) + '\n');
  notes.push(words.tokens.length + ' word times written to ' + WORDS_FILE + (own ? ' (the speaker\'s own word times).' : ' (heard or spread over the takes, see above).'));
  return { result, lines, words, notes };
};

export const speakRetarget = async (rt: Runtime, o: SpeakOptions): Promise<SpokenRetarget> => {
  const { measure, plan } = o.input;
  const nativeFiles = o.input.nativeClips ?? await nativeClipFiles(rt, o.outDir, plan);
  if (nativeFiles.length && !o.input.nativeClips) o = { ...o, input: { ...o.input, nativeClips: nativeFiles } };
  const native = await nativeBeats(rt, o.outDir, plan, measure.shots.map(s => s.start), measure.source.frames, o.input.beats ?? sourceBeats(measure, o.input.text, o.input.transcript, o.input.kinds).beats);
  if (native.length) {
    o = { ...o, input: { ...o.input, dialogue: [...new Set([...(o.input.dialogue ?? []), ...native])] } };
    const speaker = o.speaker;
    o = { ...o, speaker: { ...speaker, remote: speaker.remote?.bind(speaker), timed: speaker.timed?.bind(speaker), speak: (text, out, opts) => withNonAiSpeech(rt, () => speaker.speak(text, out, opts)) } };
    if (!spokenLinesOf(plan, o.input.dialogue).some(line => line.trim())) throw new Error('AI video narration stays native. Fill without --speak; uploaded timbre is a video-model reference.');
  }
  // A speaker that times its words reads the narration in takes; one that does not says each line on its own.
  if ((await o.speaker.timed?.(plan.voice)) && spokenLinesOf(plan, o.input.dialogue).some((l) => l.trim())) return speakInTakes(rt, o);
  const notes: string[] = [];
  if (plan.narration?.some((t) => t.trim())) notes.push('"narration" is read only by a speaker that times its words (popost.ai): this speaker says each caption line on its own.');
  const fps = targetFps(measure.source.fps, o.input.fps);
  // What is said and timed is the line without its marks (marks.ts); retarget draws the marks.
  const captions = (plan.captions ?? []).map((l) => unmark(l).text);
  const said = await speakLines(rt, {
    lines: spokenLinesOf(plan, o.input.dialogue), dir: rt.path.join(o.outDir, 'assets', 'voice'), speaker: o.speaker, fps,
    ...(plan.voice ? { voice: plan.voice } : {}), ...(plan.speed ? { speed: plan.speed } : {}),
  });
  const flow = (ls: VoiceLine[]): RetargetOutput => retarget({ ...o.input, plan: { ...plan, sound: VOICE_FILE }, ...(plan.sound ? { music: plan.sound } : {}), spoken: { frames: ls.map((l) => l.frames), ...(o.hold ? { hold: true } : {}) }, wordsFile: WORDS_FILE });
  const first = flow(said);
  // The beats' lengths do not depend on the voice: the first re-flow gives them, and a line sped up re-flows again.
  const fit = o.fitTempo && first.timing ? await fitTempo(rt, { lines: said, captions, slots: first.timing.slots, max: o.fitTempo, fps }) : undefined;
  const lines = fit?.lines ?? said;
  const result = fit?.tempos.some((t) => t > 1) ? flow(lines) : first;
  if (!result.project || !result.timing) return { result, lines, notes };
  notes.push(...(fit?.notes ?? []));
  const t = result.timing;
  notes.push(...overrunNotes({ lines: captions, slots: t.slots, spoken: lines.map((l) => l.frames), reference: t.reference, total: t.total, fps, ...(plan.speed ? { speed: plan.speed } : {}) }));
  await mixLines(rt, { lines, starts: result.timing.starts, fps, totalFrames: result.timing.total, out: rt.path.join(o.outDir, VOICE_FILE) });
  // The record that this voice is the one the engine spoke and mixed (project/check-sound.ts).
  await writeVoiceReceipt(rt, rt.path.join(o.outDir, VOICE_FILE), lines.filter((l) => l.file).length);
  const own = spokenTranscript(lines, result.timing.starts, fps);
  const transcript = own ?? (o.transcriber ? await hear(rt, rt.path.join(o.outDir, VOICE_FILE), fps, o.transcriber, o.language, notes) : undefined);
  const words = voiceWords({ lines: captions, starts: result.timing.starts, frames: lines.map((l) => l.frames), fps, ...(plan.say ? { say: plan.say } : {}), ...(transcript ? { transcript } : {}) });
  await rt.fs.writeFile(rt.path.join(o.outDir, WORDS_FILE), JSON.stringify({ fps: words.fps, tokens: words.tokens }, null, 1) + '\n');
  notes.push(words.tokens.length + ' word times written to ' + WORDS_FILE + (words.estimated ? ' (estimated: no transcriber, so each line\'s time is shared evenly among its words).' : (own ? ' (the speaker\'s own word times).' : ' (from a transcript of the voice).')));
  return { result, lines, words, notes };
};
