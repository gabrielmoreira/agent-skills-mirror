/**
 * What a generated clip really says, against what it was asked to say. A model speaks the lines of a prompt, but not
 * always all of them, and not exactly in their slots: so after a speaking clip is made its sound is transcribed (the
 * transcriber every command uses: the user's own, or popost.ai's, priced and agreed first), the measured word times
 * are written into the clip's speech receipt (<clip>.speech.json, "measured"), and the words are held against the
 * script. The mix and the checks then use the measured times (media/footage.ts, speechSpans), not the asked slots.
 * A clip that says less than MATCH_FLOOR of its script is reported with a named problem that offers a remake: the
 * program never pays for one by itself.
 */
import { errorText } from '../../core/error-text';
import { sha256, sha256File } from '../../core/util';
import { sleep } from '../../providers/time';
import type { Runtime } from '../../runtime';
import { probe } from '../media/ffmpeg';
import { warning } from '../project/check-common';
import { passesBy } from '../speech/hosted';
import { transcribe, type Transcriber } from '../speech/index';
import type { Problem } from '../types';
import { commonPairs, speechDiff } from './speech-diff';

/**
 * The share of the script's words a clip must say, in order, to pass. A general value, not calibrated on any set:
 * a recogniser mishears a word in ten of clean speech now and then, and a clip that drops a clause loses more.
 */
export const MATCH_FLOOR = 0.8;
/** Words closer than this are one stretch of speech: a pause of a third of a second is inside a sentence. */
export const SPAN_GAP_SECONDS = 0.35;

const CJK = /[\u{3040}-\u{30ff}\u{3400}-\u{9fff}\u{ac00}-\u{d7af}]/u;

/** The words of a text as they are compared: Latin words in lower case without punctuation, CJK one character each. */
export const comparedWords = (text: string): string[] => {
  const out: string[] = [];
  for (const piece of text.normalize('NFKC').toLowerCase().split(/[^\p{L}\p{N}']+/u)) {
    let run = '';
    for (const ch of piece) {
      if (CJK.test(ch)) { if (run) out.push(run); run = ''; out.push(ch); } else run += ch;
    }
    if (run.replace(/'/g, '')) out.push(run.replace(/^'+|'+$/g, ''));
  }
  return out;
};

export interface SpeechMatch {
  /** Words of the script, words heard, and how many of the script's were heard in order. */
  script: number; heard: number; matched: number;
  /** matched / script; 1 for an empty script. */
  share: number;
  /**
   * Words of the script not heard at all, and words heard that the script does not have, in order (the first 12 of
   * each); neither counts the words of a repetition or a substitution, which are listed apart (sound/speech-diff.ts).
   */
  missing: string[]; extra: string[];
  /** Runs of words said twice where the script says them once, as heard ("音效"); absent when none. */
  repeated?: string[];
  /** Script words said as other words ({ script: "背景音", heard: "配" }); absent when none. */
  said?: { script: string; heard: string }[];
}

/** The script's words against the heard words: how many were said in order, and what is missing or extra. */
export const matchSpeech = (script: string, heard: string): SpeechMatch => {
  const a = comparedWords(script), b = comparedWords(heard);
  const n = a.length, matched = commonPairs(a, b).length;
  const d = speechDiff(a, b);
  return {
    script: n, heard: b.length, matched, share: n ? Math.round((matched / n) * 100) / 100 : 1, missing: d.missing.slice(0, 12), extra: d.extra.slice(0, 12),
    ...(d.repeated.length ? { repeated: d.repeated.slice(0, 12) } : {}), ...(d.said.length ? { said: d.said.slice(0, 12) } : {}),
  };
};

/** What a clip said differently, as a problem says it: repeated, said as other words, not heard, heard besides. */
const differences = (m: SpeechMatch): string =>
  (m.repeated?.length ? '; said twice: ' + m.repeated.join(' ') : '') + (m.said?.length ? '; said differently: ' + m.said.map((x) => x.script + ' → ' + x.heard).join(', ') : '') +
  (m.missing.length ? '; not heard: ' + m.missing.join(' ') : '') + (m.extra.length ? '; heard besides: ' + m.extra.join(' ') : '');

/**
 * When each line of the script was said, from the heard words matched to its words (seconds of the clip); null for a
 * line none of whose words was heard. The captions of a clip's lines follow these times (template fill).
 */
export const lineTimes = (lines: readonly string[], words: readonly { text: string; start: number; end: number }[]): ({ at: number; to: number } | null)[] => {
  const perLine = lines.map((l) => comparedWords(l));
  const owner = perLine.flatMap((w, k) => w.map(() => k));
  // Each heard word is one or more compared words (a CJK word is one per character): every piece keeps its word's time.
  const pieces = words.flatMap((w) => comparedWords(w.text).map((t) => ({ t, start: w.start, end: w.end })));
  const pairs = commonPairs(perLine.flat(), pieces.map((p) => p.t));
  return lines.map((_l, k) => {
    const heard = pairs.filter(([i]) => owner[i] === k).map(([, j]) => pieces[j] as { start: number; end: number });
    if (!heard.length) return null;
    return { at: Math.min(...heard.map((h) => h.start)), to: Math.max(...heard.map((h) => h.end)) };
  });
};

/** Words in seconds as stretches of speech: joined where they lie closer than SPAN_GAP_SECONDS. */
export const spokenSpans = (words: readonly { start: number; end: number }[], gap = SPAN_GAP_SECONDS): [number, number][] => {
  const out: [number, number][] = [];
  for (const w of [...words].sort((x, y) => x.start - y.start)) {
    const last = out[out.length - 1];
    if (last && w.start - last[1] <= gap) last[1] = Math.max(last[1], w.end);
    else out.push([w.start, w.end]);
  }
  return out.map(([s, e]) => [Math.round(s * 100) / 100, Math.round(e * 100) / 100]);
};

export interface MeasuredSpeech {
  /** The hash of the clip the words were heard in: a clip made again is measured again. */
  videoSha256: string;
  language: string;
  words: { text: string; start: number; end: number }[];
  spans: [number, number][];
  match: SpeechMatch;
  /** When each line of the receipt was said (seconds of the clip), in the order of its lines; null for a line not heard. */
  lines?: ({ at: number; to: number } | null)[];
  /** The clip has no audio stream (it came back without sound): it says nothing, and nothing was transcribed. */
  silent?: true;
}

export const SPEECH_PROBLEM = 'speech-not-as-written';

/** The problems of a measured clip: model omissions are warnings to disclose, not failed provider generations. */
export const speechMatchProblems = (file: string, m: SpeechMatch, key?: string): Problem[] => {
  if (m.share >= MATCH_FLOOR) return differences(m)
    ? [warning(file, 'The clip says ' + m.matched + ' of the ' + m.script + ' words of its script' + differences(m) + '.', 'Listen to it; a recogniser mishears a word now and then.' + (m.repeated?.length || m.said?.length ? ' A word you hear said twice or said differently is in the clip: disclose it as a model-output limitation, and let its caption say what the clip says when the difference changes the meaning.' : '') + ' The captions and the mix follow the measured times.')]
    : [];
  return [warning(file, SPEECH_PROBLEM + ': the clip says ' + m.matched + ' of the ' + m.script + ' words of its script (' + Math.round(m.share * 100) + '%, under ' + Math.round(MATCH_FLOOR * 100) + '%)' + differences(m) + '.',
    'Listen to confirm the actual words. Disclose this model-output limitation and preserve the generated clip; no automatic regeneration or replacement dubbing.' + (key ? ' Request key: ' + key : ''))];
};

/** The problem of a speaking clip that came back without an audio stream: none of its lines is heard. */
export const silentClipProblems = (file: string): Problem[] => [warning(file, SPEECH_PROBLEM + ': the clip has no sound (no audio stream), so it says none of its lines.',
  'Disclose missing native speech as a model-output limitation. Keep the generated video; do not automatically regenerate or add replacement audio.')];

type Receipt = Record<string, unknown> & { text?: unknown; language?: unknown; lines?: { text?: unknown }[]; measured?: MeasuredSpeech };

const receiptOf = (rt: Runtime, clip: string): Promise<Receipt | undefined> =>
  rt.fs.readText(clip + '.speech.json').then((t) => JSON.parse(t) as Receipt, () => undefined);

/** The measurement a receipt keeps for this very clip (its hash), or undefined when it was never measured or the clip changed. */
export const keptMeasurement = async (rt: Runtime, dir: string, file: string): Promise<MeasuredSpeech | undefined> => {
  const clip = rt.path.resolve(dir, file), receipt = await receiptOf(rt, clip);
  if (!receipt?.measured || !Array.isArray(receipt.measured.words)) return undefined;
  if (receipt.measured.videoSha256 !== await sha256File(rt, clip)) return undefined;
  // Held against the script again: the same words give the same counts, and a measurement made before repetitions and
  // substitutions were told apart gets them.
  const m = receipt.measured;
  return typeof receipt.text === 'string' && !m.silent ? { ...m, match: matchSpeech(receipt.text, m.words.map((w) => w.text).join(' ')) } : m;
};

const CLIP_EXT = ['.mp4', '.mov', '.webm', '.mkv', '.m4v'];

/** The clips under assets/ of a project that were asked to say a script (a speech receipt with its text), as project paths. */
export const speakingClips = async (rt: Runtime, dir: string, sub = 'assets', depth = 3): Promise<string[]> => {
  const here = rt.path.join(dir, sub);
  if (depth < 0 || !(await rt.fs.stat(here))?.isDirectory) return [];
  const out: string[] = [];
  for (const name of (await rt.fs.readdir(here)).sort()) {
    const rel = sub + '/' + name, full = rt.path.join(here, name);
    if ((await rt.fs.stat(full))?.isDirectory) out.push(...await speakingClips(rt, dir, rel, depth - 1));
    else if (CLIP_EXT.includes(rt.path.extname(name).toLowerCase()) && typeof (await receiptOf(rt, full))?.text === 'string') out.push(rel);
  }
  return out;
};

/**
 * Transcribes a speaking clip of a project and writes what was measured into its receipt. Returns undefined for a
 * clip without a speech receipt (nobody was asked to speak in it), and the receipt's own measurement when the clip
 * was measured before (nothing is transcribed, or charged, twice). A clip that needs hearing and no transcriber throws.
 */
export const measureClipSpeech = async (rt: Runtime, dir: string, file: string, transcriber?: Transcriber): Promise<MeasuredSpeech | undefined> => {
  const clip = rt.path.resolve(dir, file), receiptFile = clip + '.speech.json';
  const receipt = await receiptOf(rt, clip);
  if (!receipt || typeof receipt.text !== 'string') return undefined;
  const videoSha256 = sha256(await rt.fs.readFile(clip));
  if (receipt.measured?.videoSha256 === videoSha256 && Array.isArray(receipt.measured.words)) return receipt.measured;
  const language = typeof receipt.language === 'string' ? receipt.language.split('-')[0] : undefined;
  const info = await probe(rt, clip);
  // A clip without an audio stream is silence: nothing to hear, and nothing to pay for.
  if (!info.hasAudio) {
    const silent: MeasuredSpeech = { videoSha256, language: language ?? '', words: [], spans: [], match: matchSpeech(receipt.text, ''), silent: true };
    await rt.fs.writeFile(receiptFile, JSON.stringify({ ...receipt, measured: silent }, null, 2));
    return silent;
  }
  if (!transcriber) throw new Error('The clip ' + file + ' has not been heard yet and there is no transcriber.');
  const heard = await transcribe(rt, clip, transcriber, language);
  const fps = heard?.fps ?? info.fps;
  const words = (heard?.words ?? []).map((w) => ({ text: w.text, start: Math.round((w.start / fps) * 1000) / 1000, end: Math.round((w.end / fps) * 1000) / 1000 }));
  const scripted = Array.isArray(receipt.lines) ? receipt.lines.map((l) => (typeof l?.text === 'string' ? l.text : '')) : [];
  const measured: MeasuredSpeech = {
    videoSha256, language: heard?.language ?? language ?? '', words, spans: spokenSpans(words), match: matchSpeech(receipt.text, words.map((w) => w.text).join(' ')),
    ...(scripted.length ? { lines: lineTimes(scripted, words) } : {}),
  };
  await rt.fs.writeFile(receiptFile, JSON.stringify({ ...receipt, measured }, null, 2));
  return measured;
};

/**
 * Tries of one clip against a failure that passes by itself (speech/hosted.ts, passesBy: a dropped connection, a
 * timeout, a 5xx, a failed upload), and the pauses before the second and the third: an overloaded machine or network
 * mostly recovers within seconds, and a few tries keep a command from failing on one lost answer.
 */
export const CLIP_TRIES = 3;
export const CLIP_PAUSES_MS: readonly number[] = [5_000, 20_000];

export interface PassingRetry {
  tries?: number;
  pausesMs?: readonly number[];
  /** A line for the user before each new try. */
  say?: (line: string) => void;
}

/**
 * attempt, tried again after a failure that passes by itself, with the pauses of CLIP_PAUSES_MS (rt.sleep in tests);
 * any other failure, and the last one, is thrown as it is. Safe for a paid transcription: the same sound finds its job
 * again, and nothing is charged twice for it.
 */
export const retryPassing = async <T>(rt: Runtime, what: string, attempt: () => Promise<T>, o: PassingRetry = {}): Promise<T> => {
  const tries = o.tries ?? CLIP_TRIES, pauses = o.pausesMs ?? CLIP_PAUSES_MS;
  for (let n = 1; ; n += 1) {
    try {
      return await attempt();
    } catch (e) {
      if (n >= tries || !passesBy(e)) throw e;
      const pause = pauses[Math.min(n - 1, pauses.length - 1)] ?? 0;
      o.say?.(what + ' failed (' + errorText(e) + '); trying again in ' + Math.round(pause / 1000) + ' s (try ' + (n + 1) + ' of ' + tries + ')');
      await sleep(rt, pause);
    }
  }
};
