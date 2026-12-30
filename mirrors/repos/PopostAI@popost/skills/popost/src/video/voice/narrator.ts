/**
 * `popost video voice narrator`: makes the narration voice of a speaker whose AI clips speak (voice/narration.ts), so
 * that the narration over the video's other spans speaks with the voice of the clips. Whether the AI clips keep the
 * model's own voice or are conditioned on a catalog voice the user named, the narration voice is cloned from the
 * speaker's actual speech in the generated clips (the first clip's, and while that is under the platform's recommended
 * length SAMPLE.goodSeconds, the speech of their next clips joined to it), so it matches the model's rendered timbre
 * and room sound rather than drifting against raw studio TTS. In a clip where others speak too (a dialogue) only the
 * speaker's own lines are taken, at the times the clip's speech check measured them: without that measurement nothing
 * tells the voices of one sound track apart, and the command asks for it. A catalog voice for a speaker in no AI clip is used as
 * it is; an upload is cloned with the user's statement (--consent). When the clips are not made yet the command says
 * so and makes nothing (the clone comes after the clips). When cloning is not possible it records the fallback catalog
 * voice (--fallback, or the user's named catalog voice when there is one) with the reason, which every fill that
 * speaks it repeats for the delivery notes.
 */
import type { Runtime } from '../../runtime';
import { PopostApiError } from '../../providers/errors';
import { withTempDir } from '../host';
import { measuredLines, speechSpans } from '../media/footage';
import { runFfmpegOk } from '../media/ffmpeg';
import { generatedClip, generatedClipFiles, nativeOnly } from '../native-audio';
import { createHostedVoice, SAMPLE } from './create';
import { hasHostedVoice, selectHostedVoice } from './hosted';
import { audioSeconds, speaksHosted } from './index';
import { clipSpeakers, narrationOf, recordNarration, type NarrationVoice } from './narration';
import { conditionsClips, readVoices, registerVoice, voiceProfile, type VoiceProfile } from './profile';
import { cutSample, sampleFile, type VoiceSample } from './sample';

export interface NarratorOptions { speaker: string; consent: boolean; fallback?: string; name?: string; language?: 'zh' | 'en'; ignoreMissing?: boolean }
export interface NarratorResult { narration: NarrationVoice; made: boolean; notes: string[] }

/** Cloning is not possible, for the reason in the message: the fallback applies. */
export class NoClone extends Error { override name = 'NoClone'; }
/** The speaker's clips are not all made yet, or not measured where others speak too: nothing was made; run again once they are (no fallback). */
export class ClipsFirst extends Error { override name = 'ClipsFirst'; }

/** A little over the recommended length: speech is gathered up to here; a voice is still made from as little as SAMPLE.minSeconds. */
const TARGET = SAMPLE.goodSeconds + 0.5;
const PAD = 0.1;

interface Spoken { file: string; seconds: number; spans: [number, number][]; language?: string; /** Nobody else speaks in the clip. */ alone: boolean }
interface Piece { file: string; from: number; to: number }

/**
 * The speaker's own lines in a clip where others speak too, at their measured times, drawn in by the margin the
 * gathering adds, so that the next speaker's first sound stays out. None when the clip was not measured.
 */
const ownLines = async (rt: Runtime, full: string, speaker: string): Promise<[number, number][] | undefined> =>
  (await measuredLines(rt, full))?.filter((l) => l.speaker === speaker).map((l): [number, number] => [l.at + PAD, l.to - PAD]);

/**
 * The made clips in which `speaker` is heard with sound, each with the stretches that are theirs alone (the voice clip
 * first): the spoken stretches of a clip only they speak in, their own measured lines in a clip of several speakers.
 * Also whether they speak in any clip, the planned clips not made yet, and the clips of several speakers whose lines
 * were not measured yet.
 */
const ownSpeech = async (rt: Runtime, dir: string, speaker: string): Promise<{ made: Spoken[]; heard: boolean; missing: string[]; unmeasured: string[] }> => {
  const made: Spoken[] = [], missing: string[] = [], unmeasured: string[] = [];
  let heard = false;
  for (const file of await generatedClipFiles(rt, dir)) {
    const full = rt.path.resolve(dir, file);
    if (!(await rt.fs.stat(full))) { missing.push(file); continue; }
    const said = await clipSpeakers(rt, full);
    if (!said?.speakers.includes(speaker)) continue;
    heard = true;
    const seconds = await audioSeconds(rt, full).catch(() => 0);
    if (!(seconds > 0)) continue;
    const spans = said.speakers.length === 1 ? (await speechSpans(rt, full, seconds)) ?? [[0, seconds] as [number, number]] : await ownLines(rt, full, speaker);
    if (!spans) { unmeasured.push(file); continue; }
    made.push({ file, seconds, spans, alone: said.speakers.length === 1, ...(said.language ? { language: said.language } : {}) });
  }
  const sample = await rt.fs.readText(rt.path.join(dir, sampleFile(speaker) + '.json')).then((t) => JSON.parse(t) as VoiceSample, () => undefined);
  const first = sample?.from === 'clip' ? sample.source : undefined;
  return { made: [...made.filter((m) => rt.path.basename(m.file) === first), ...made.filter((m) => rt.path.basename(m.file) !== first)], heard, missing, unmeasured };
};

/** The speech of whole clips, in order, until there is enough of it (TARGET): the stretches each clip's receipt times, padded a little. */
const gather = (clips: readonly Spoken[]): { pieces: Piece[]; seconds: number } => {
  const pieces: Piece[] = [];
  let seconds = 0;
  for (const c of clips) {
    if (seconds >= TARGET) break;
    for (const [a, b] of c.spans) {
      const from = Math.max(0, a - PAD), to = Math.min(c.seconds, b + PAD);
      if (to - from < 0.2) continue;
      pieces.push({ file: c.file, from, to });
      seconds += to - from;
    }
  }
  return { pieces, seconds };
};

/** The pieces joined into one mono WAV at the platform's rate. */
const joinSpeech = async (rt: Runtime, dir: string, pieces: readonly Piece[], out: string): Promise<void> => {
  const chains = pieces.map((p, i) => '[' + i + ':a]atrim=start=' + p.from.toFixed(3) + ':end=' + p.to.toFixed(3) + ',asetpts=PTS-STARTPTS,aresample=' + SAMPLE.rate + '[p' + i + ']');
  const filter = [...chains, pieces.map((_p, i) => '[p' + i + ']').join('') + 'concat=n=' + pieces.length + ':v=0:a=1[out]'].join(';');
  await runFfmpegOk(rt, ['-y', '-loglevel', 'error', ...pieces.flatMap((p) => ['-i', rt.path.resolve(dir, p.file)]), '-filter_complex', filter, '-map', '[out]', '-ac', '1', '-ar', String(SAMPLE.rate), '-c:a', 'pcm_s16le', out]);
};

/** A personal voice made from `file`: the platform's refusals (a plan without room, a sample it cannot use) are NoClone. */
const clone = async (rt: Runtime, file: string, o: { name: string; language?: 'zh' | 'en'; description: string }): Promise<{ voice: string; seconds: number }> => {
  try {
    const made = await createHostedVoice(rt, { file, name: o.name, consent: true, description: o.description, ...(o.language ? { language: o.language } : {}) });
    return { voice: 'popost:' + String(made.voice.id), seconds: made.sample.seconds };
  } catch (e) {
    const refused = e instanceof PopostApiError && e.status !== undefined && e.status >= 400 && e.status < 500 && e.status !== 401 && e.status !== 429;
    if (refused) throw new NoClone('popost.ai did not make the voice (' + (e.code ?? '') + ': ' + e.message + ')');
    throw e;
  }
};

/** --language, else the language of the first clip whose lines name one (zh or en; the platform takes no other). */
const languageOf = (o: NarratorOptions, clips: readonly Spoken[]): 'zh' | 'en' | undefined => {
  const tag = clips.find((c) => c.language)?.language ?? '';
  return o.language ?? (/^zh/i.test(tag) ? 'zh' : /^en/i.test(tag) ? 'en' : undefined);
};

const nameOf = (rt: Runtime, dir: string, o: NarratorOptions): string => (o.name?.trim() || o.speaker + ' · ' + rt.path.basename(rt.path.resolve(dir))).slice(0, 100);

/** The voice the model gave the speaker, cloned from their speech in the generated clips of the project. */
const cloneNative = async (rt: Runtime, dir: string, profile: VoiceProfile | undefined, o: NarratorOptions, notes: string[]): Promise<NarrationVoice> => {
  const { made, heard, missing, unmeasured } = await ownSpeech(rt, dir, o.speaker);
  const { pieces, seconds } = gather(made);
  const waiting = missing.length > 0 && !o.ignoreMissing;
  if (seconds < SAMPLE.goodSeconds && waiting) throw new ClipsFirst(o.speaker + '\'s narration voice is made from their speech in the AI clips, and ' + (made.length ? 'the clips made so far hold ' + seconds.toFixed(1) + ' s of it (' + SAMPLE.goodSeconds + ' s make a good voice)' : 'none of their clips is made yet') + '. Make the planned clips first (not made yet: ' + missing.slice(0, 3).join(', ') + (missing.length > 3 ? ', …' : '') + '), then run this again; if those clips will not be made, add --ignore-missing.');
  if (!heard) {
    if (profile?.origin === 'preset' && profile.chosenByUser && profile.providerVoice)
      return { speaker: o.speaker, voice: profile.providerVoice, from: 'chosen' };
    throw new Error(o.speaker + ' speaks in no AI clip of this project, so there is no voice of theirs to keep. A narrator who is in no clip gets a catalog voice as usual: popost video voice use <project> --speaker ' + o.speaker + ' --voice <voice>.');
  }
  if (!hasHostedVoice(rt)) throw new NoClone('cloning a voice needs a connected popost.ai account (popost auth login)');
  // Their lines in a dialogue clip are theirs to take once the clip's speech check has timed them: that comes first.
  if (seconds < SAMPLE.goodSeconds && unmeasured.length) throw new ClipsFirst(o.speaker + ' speaks together with others in ' + unmeasured.slice(0, 3).join(', ') + (unmeasured.length > 3 ? ', …' : '') + ', and only the measured time of each line tells whose voice is heard when. Run popost video speech-check on the project first (it times every line of the clips), then run this again: the narration voice is then made from ' + o.speaker + '\'s own lines.');
  if (!made.length) throw new NoClone('none of ' + o.speaker + '\'s lines in the AI clips can be taken by itself (the clips have no sound, or the lines were not heard in them), and a voice is made from one person\'s speech');
  if (seconds < SAMPLE.minSeconds) throw new NoClone(o.speaker + ' speaks ' + seconds.toFixed(1) + ' s alone in the AI clips, and a voice needs ' + SAMPLE.minSeconds + ' s');
  const solo = made.find((m) => m.alone);
  if (!profile && solo) await adoptFirstClip(rt, dir, o.speaker, solo.file, notes);
  const language = languageOf(o, made), name = nameOf(rt, dir, o);
  const got = await withTempDir(rt, 'popost-narrator-', async (temp) => {
    const joined = rt.path.join(temp, 'speech.wav');
    await joinSpeech(rt, dir, pieces, joined);
    return clone(rt, joined, { name, description: 'Made from the speech a video model generated for this project; it is no real person\'s voice.', ...(language ? { language } : {}) });
  });
  if (got.seconds < SAMPLE.goodSeconds) notes.push('The narration voice of ' + o.speaker + ' was made from ' + got.seconds.toFixed(1) + ' s of speech, all the clips hold of them speaking alone; ' + SAMPLE.goodSeconds + ' to ' + SAMPLE.bestSeconds + ' s gives a closer voice. Listen to a narration line against a clip, and say so in the delivery notes if they differ.');
  return { speaker: o.speaker, voice: got.voice, from: 'clone', sources: [...new Set(pieces.map((p) => p.file))], seconds: got.seconds, name };
};

/**
 * A speaker with one speaking clip needed no voice before it was made (generate/voice-clips.ts): that clip's voice
 * becomes their registered voice now, so a clip of theirs made later keeps it too.
 */
const adoptFirstClip = async (rt: Runtime, dir: string, speaker: string, file: string, notes: string[]): Promise<void> => {
  if (!(await generatedClip(rt, dir, file))) return;
  const clip = rt.path.resolve(dir, file);
  const registered = await registerVoice(rt, dir, speaker, clip, 'native-reference', undefined, 'native');
  const cut = await cutSample(rt, dir, registered, { file: clip, from: 'clip' }).then(() => true, () => false);
  if (cut) notes.push(file + ': the voice ' + speaker + ' speaks with here is now theirs (assets/voices/' + speaker + '.sample.wav): a later clip of theirs takes it as its reference sound.');
};

/** The user's upload cloned, with their statement that they own the voice or have the speaker's permission. */
const cloneUpload = async (rt: Runtime, dir: string, profile: VoiceProfile, o: NarratorOptions): Promise<NarrationVoice> => {
  if (!o.consent) throw new NoClone('the user has not stated that they own the uploaded voice of ' + o.speaker + ' or have the speaker\'s permission to make a voice of it (--consent)');
  if (!hasHostedVoice(rt)) throw new NoClone('cloning a voice needs a connected popost.ai account (popost auth login)');
  const reference = rt.path.resolve(dir, profile.reference);
  const seconds = await audioSeconds(rt, reference);
  if (seconds < SAMPLE.minSeconds) throw new NoClone('the uploaded voice of ' + o.speaker + ' is ' + seconds.toFixed(1) + ' s, and a voice needs ' + SAMPLE.minSeconds + ' s');
  const got = await clone(rt, reference, { name: nameOf(rt, dir, o), description: 'The voice the user gave for ' + o.speaker + '.', ...(o.language ? { language: o.language } : {}) });
  return { speaker: o.speaker, voice: got.voice, from: 'clone', sources: [profile.reference], seconds: got.seconds, name: nameOf(rt, dir, o) };
};

/** The fallback voice as the narration names it: a catalog voice resolved to its id, or a voice of the user's own speaker as given. */
const fallbackVoice = async (rt: Runtime, given: string): Promise<{ voice: string; name?: string }> => {
  if (!speaksHosted(rt, given)) return { voice: given };
  const v = await selectHostedVoice(rt, given);
  return { voice: 'popost:' + v.id, name: v.name };
};

/** Makes (or reads) the narration voice of a speaker; see the head of this file. */
export const makeNarrator = async (rt: Runtime, dir: string, o: NarratorOptions): Promise<NarratorResult> => {
  if ((await rt.fs.stat(rt.path.join(dir, 'video.json'))) && (await nativeOnly(rt, dir)))
    throw new Error('Every span of this video is an AI clip, so it has no narration of its own: the clips speak with their own voice. Nothing was made.');
  const kept = await narrationOf(rt, dir, o.speaker);
  if (kept) return { narration: kept, made: false, notes: [] };
  const profile = (await readVoices(rt, dir)).speakers.find((v) => v.id === o.speaker);
  if (profile) await voiceProfile(rt, dir, o.speaker);
  const notes: string[] = [];
  try {
    const upload = profile !== undefined && (profile.origin === 'user' || (!profile.origin && conditionsClips(profile)));
    const narration = upload ? await cloneUpload(rt, dir, profile, o) : await cloneNative(rt, dir, profile, o, notes);
    await recordNarration(rt, dir, narration);
    return { narration, made: narration.from === 'clone', notes };
  } catch (e) {
    if (!(e instanceof NoClone)) throw e;
    const fallback = o.fallback ?? (profile?.origin === 'preset' && profile.chosenByUser ? profile.providerVoice : undefined);
    if (!fallback) throw new NoClone('The narration cannot speak with ' + o.speaker + '\'s voice: ' + e.message + '. Run this again with --fallback <catalog voice> (default-male, default-female or an id from popost video voice list): the narration then speaks with that one voice, and the fill says so for the delivery notes.');
    const chosen = await fallbackVoice(rt, fallback);
    const narration: NarrationVoice = { speaker: o.speaker, voice: chosen.voice, from: 'fallback', reason: e.message, ...(chosen.name ? { name: chosen.name } : {}) };
    await recordNarration(rt, dir, narration);
    return { narration, made: true, notes };
  }
};
