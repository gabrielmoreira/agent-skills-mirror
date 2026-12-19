/**
 * The voice-over in takes, the way a narrator reads a script: the consecutive lines of the narration are spoken in one
 * call (a take, up to TAKE_MAX characters), the speaker's word times say where each line begins in it, and the picture
 * follows the voice: a caption beat lasts from its line's first word to the next line's, and the shots move with the
 * beats (retarget's re-flow, spoken.next). One call costs less than one a line and keeps the reading's own rhythm and
 * intonation. A take is cut only between two lines, in a pause the speaker really left there (pauses.ts): where the
 * reference holds the picture for more than a second between them (a shot without words), or where --keep-length keeps
 * a beat longer than the voice needs and the line ends a clause. A caption broken inside a phrase is a line break of
 * the picture, not a pause of the voice: the voice reads on over it, and no take is cut there. A beat the voice does
 * not say (a person of a clip says it) ends a take. speak.ts lays the takes.
 */
import { alignScript, tokenize } from '../align/index';
import type { SpokenWord } from '../speech/types';
import type { SpokenTime } from '../voice/index';

/** The most characters a take holds; a longer narration is spoken in several, cut between lines. */
export const TAKE_MAX = 1000;
/**
 * The most a narration in takes is sped up as a whole, by default, to keep the reference's length (pitch kept): the
 * way a narrator reads a little faster to fit the cut. --fit-tempo sets another cap (at most 1.5), also a lower one:
 * the reading is never sped up more than it allows; --fit-tempo 1: never.
 */
export const LENGTH_TEMPO = 1.25;

/** The cap of the length fit: --fit-tempo when given (1 forbids any change of tempo), else LENGTH_TEMPO. */
export const lengthCap = (fitTempo?: number): number => (fitTempo && fitTempo >= 1 ? fitTempo : LENGTH_TEMPO);

/**
 * The one tempo that brings the narrated video within `target` frames: 1 when it fits as spoken, the least that fits
 * up to `max`, else `max`. total(t): the video's frames with every take sped up t times (shorter as t grows).
 */
export const lengthTempo = (total: (t: number) => number, target: number, max: number): number => {
  if (max <= 1 || total(1) <= target) return 1;
  if (total(max) > target) return max;
  let lo = 1, hi = max;
  for (let k = 0; k < 14; k++) {
    const mid = (lo + hi) / 2;
    if (total(mid) <= target) hi = mid;
    else lo = mid;
  }
  return Math.ceil(hi * 1000) / 1000;
};

/** A pause of the reference between two lines longer than this (seconds) is kept: the take is cut there. */
export const HELD_GAP_SECONDS = 1;

export interface Take { lines: number[]; text: string }
/** Where a line is spoken in its take: seconds from the take's first sound. */
export interface Span { start: number; end: number }

const ENDS = /[。！？!?…；;，,、：:.]$/u;
const WIDE = /[\u{3000}-\u{30ff}\u{3400}-\u{9fff}\u{ac00}-\u{d7af}\u{ff00}-\u{ffef}]$/u;

/** A line that ends a clause: it carries punctuation of its own at its end. */
export const endsClause = (line: string): boolean => ENDS.test(line.trim());

/**
 * A narration punctuates its lines when at least half of the lines it says end with punctuation. A line without any
 * then runs on into the next ("打开一个" / "新对话。": one phrase drawn on two captions). In a narration written
 * without punctuation (bare caption lines) every line is a clause of its own.
 */
export const punctuates = (lines: readonly string[]): boolean => {
  const said = lines.filter((l) => l.trim());
  return said.length > 0 && said.filter(endsClause).length * 2 >= said.length;
};

/**
 * The text of a take: its lines in order. A line without punctuation of its own at its end gets a light pause after
 * it, unless the narration punctuates its lines (runOn): the line then continues into the next without one.
 */
export const takeText = (lines: readonly string[], runOn = false): string =>
  lines.reduce((text, raw, j) => {
    const line = raw.trim();
    const said = j === lines.length - 1 || ENDS.test(line) || runOn ? line : line + (WIDE.test(line) ? '，' : ',');
    return text + (text && !WIDE.test(text) ? ' ' : '') + said;
  }, '');

/**
 * The narration as the voice reads it, apart from the captions that draw it ("narration" of a fill): whole sentences
 * with their own punctuation, the same words as the caption lines the voice says, in order. The captions then only
 * say where the picture breaks the text; the voice reads the sentences. first[i] / last[i]: the sentences the first
 * and the last word of line i lie in (-1: the voice does not say the line); ends[i]: line i ends with its sentence.
 */
export interface Sentences { texts: readonly string[]; first: number[]; last: number[]; ends: boolean[] }

/** The sentences of a narration laid over the lines the voice says, or what keeps them from fitting (problem). */
export const sentencesOf = (lines: readonly string[], narration: readonly string[]): Sentences | { problem: string } => {
  const words = narration.flatMap((text, s) => tokenize(text).map((w, k, all) => ({ w, s, end: k === all.length - 1 })));
  const first: number[] = [], last: number[] = [], ends: boolean[] = [];
  let at = 0;
  for (const [i, line] of lines.entries()) {
    const said = tokenize(line);
    if (!said.length) { first.push(-1); last.push(-1); ends.push(true); continue; }
    for (const [k, w] of said.entries()) {
      const have = words[at + k];
      if (have?.w !== w) return { problem: '"narration" must read the same words as the caption lines the voice says, in order: captions[' + i + '] has "' + w + '" where ' + (have ? 'narration[' + have.s + '] has "' + have.w + '"' : 'the narration has ended') + '. Change the punctuation and the sentence breaks only.' };
    }
    const a = words[at] as { s: number }, b = words[at + said.length - 1] as { s: number; end: boolean };
    first.push(a.s); last.push(b.s); ends.push(b.end);
    at += said.length;
  }
  const left = words[at];
  if (left) return { problem: '"narration" must read the same words as the caption lines the voice says: narration[' + left.s + '] goes on with "' + left.w + '" after the last line.' };
  const cut = lines.findIndex((line, i) => !line.trim() && i > 0 && ends[i - 1] === false && lines.slice(0, i).some((l) => l.trim()));
  if (cut >= 0) return { problem: 'captions[' + cut + '] is not said by the voice, in the middle of a sentence of "narration": end the sentence before it.' };
  return { texts: narration.map((t) => t.trim()), first, last, ends };
};

/** The sentences a run of lines reads, joined as a text is: wide scripts without a space. */
const sentencesText = (run: readonly number[], s: Sentences): string =>
  s.texts.slice(s.first[run[0] as number], (s.last[run[run.length - 1] as number] as number) + 1).reduce((text, t) => text + (text && !WIDE.test(text) ? ' ' : '') + t, '');

/**
 * The takes of the lines the voice says, by beat ('' : the voice says nothing there). With the narration's sentences
 * a take reads them as written and ends only where a sentence does.
 */
export const takesOf = (lines: readonly string[], sentences?: Sentences): Take[] => {
  const takes: Take[] = [];
  const runOn = punctuates(lines);
  const textOf = (run: readonly number[]): string => (sentences ? sentencesText(run, sentences) : takeText(run.map((k) => lines[k] ?? ''), runOn));
  let run: number[] = [];
  const close = (): void => {
    if (run.length) takes.push({ lines: run, text: textOf(run) });
    run = [];
  };
  lines.forEach((line, i) => {
    if (!line.trim()) return close();
    const whole = !sentences || sentences.ends[run[run.length - 1] as number] !== false;
    if (run.length && whole && textOf([...run, i]).length > TAKE_MAX) close();
    run.push(i);
  });
  close();
  return takes;
};

/**
 * Where each line of a take is spoken in it, from the words the speaker timed (seconds from its first sound). The
 * lines' words are matched to what was said (align/index.ts); a word that was said otherwise takes the time of what
 * was said in its place, one nobody said shares the time around it. matched: the share of words said as written.
 */
export const lineSpans = (lines: readonly string[], words: readonly SpokenTime[]): { spans: Span[]; matched: number } => {
  const heard: SpokenWord[] = words.map((w) => ({ text: w.text, start: Math.round(w.start * 1000), end: Math.round(w.end * 1000), confidence: 1 }));
  const a = alignScript(lines.join(' '), heard);
  let k = 0, last = 0;
  const spans = lines.map((line) => {
    const part = a.tokens.slice(k, k + tokenize(line).length);
    k += part.length;
    const first = part[0], end = part[part.length - 1];
    const span = first && end ? { start: first.start / 1000, end: end.end / 1000 } : { start: last, end: last };
    last = span.end;
    return span;
  });
  return { spans, matched: a.matchedShare };
};

/** Words of the lines spread evenly over a take of `seconds`: when nothing timed or heard them. */
export const spreadWords = (lines: readonly string[], seconds: number): SpokenTime[] => {
  const units = lines.flatMap((l) => tokenize(l));
  const each = seconds / Math.max(1, units.length);
  return units.map((text, k) => ({ text, start: k * each, end: (k + 1) * each }));
};

/** The reference's beats on the project's clock: where beat i starts and how long it is. */
export interface BeatClock { starts: readonly number[]; slots: readonly number[] }

/** A stretch of a take laid where its first line's beat begins: its lines, and the seconds of the take it holds. */
export interface TakePiece { lines: number[]; from: number; to?: number; why?: string }

/** What the sound of a take says of its cuts: where the speaker paused (seconds), and the lines that run on into the next. */
export interface TakeSound { pauses?: readonly Span[]; runsOn?: (line: number) => boolean }

/**
 * How far around the place the word times give a pause between two lines is looked for (seconds): a speaker's word
 * times run early or late by a few tenths of a second. Never more than most of the line on that side, so that a pause
 * inside a short line is not taken for the one between the lines.
 */
const PAUSE_REACH_SECONDS = 0.4, PAUSE_REACH_LEAST = 0.15, PAUSE_REACH_OF_LINE = 0.6;

/**
 * The middle of the pause the speaker left between two lines: the longest one around the place their word times give
 * (the pause after a clause is longer than a gap between two words), the nearest of two as long. undefined: none.
 */
export const pauseBetween = (pauses: readonly Span[], a: Span, b: Span): number | undefined => {
  const reach = (line: Span): number => Math.min(PAUSE_REACH_SECONDS, Math.max(PAUSE_REACH_LEAST, (line.end - line.start) * PAUSE_REACH_OF_LINE));
  const lo = a.end - reach(a), hi = b.start + reach(b), mid = (a.end + b.start) / 2;
  let best: Span | undefined;
  for (const p of pauses) {
    if (p.end <= lo || p.start >= hi) continue;
    const longer = !best || p.end - p.start > best.end - best.start + 1e-9;
    const nearer = best && Math.abs(p.end - p.start - (best.end - best.start)) <= 1e-9 && Math.abs((p.start + p.end) / 2 - mid) < Math.abs((best.start + best.end) / 2 - mid);
    if (longer || nearer) best = p;
  }
  return best ? Math.round(((best.start + best.end) / 2) * 1000) / 1000 : undefined;
};

/**
 * A take stays whole unless keepPauses preserves a reference hold longer than HELD_GAP_SECONDS, or hold keeps a
 * beat longer than the voice needs. Then it is cut in the pause between the two lines: in the middle of the pause
 * heard there when the take's pauses are known (sound.pauses), else between the two lines' word times. A held beat
 * is not cut where its line runs on into the next (sound.runsOn). When the pauses are known, nothing is cut where the
 * speaker left none: a cut by word times alone falls inside a word, and a hold given up is the lesser fault.
 */
export const piecesOf = (take: Take, spans: readonly Span[], ref: BeatClock, fps: number, hold: boolean, keepPauses = false, sound: TakeSound = {}): TakePiece[] => {
  const pieces: TakePiece[] = [];
  let lines = [take.lines[0] as number], from = 0;
  for (let j = 1; j < take.lines.length; j++) {
    const a = take.lines[j - 1] as number, b = take.lines[j] as number;
    const sa = spans[j - 1] as Span, sb = spans[j] as Span;
    const gap = (ref.starts[b] ?? 0) - ((ref.starts[a] ?? 0) + (ref.slots[a] ?? 0));
    const held = (ref.starts[b] ?? 0) - (ref.starts[a] ?? 0) > (sb.start - sa.start) * fps;
    const paused = sound.pauses ? pauseBetween(sound.pauses, sa, sb) : undefined;
    const heard = !sound.pauses || paused !== undefined;
    const silent = (keepPauses || hold) && gap > HELD_GAP_SECONDS * fps && heard;
    const keeps = hold && held && !sound.runsOn?.(a) && heard;
    const why = silent ? 'the reference holds the picture ' + (gap / fps).toFixed(1) + ' s before the next line' : keeps ? 'the beat keeps its reference length (--keep-length)' : undefined;
    if (!why) { lines.push(b); continue; }
    const cut = Math.max(from, paused ?? Math.round(((sa.end + sb.start) / 2) * 1000) / 1000);
    pieces.push({ lines, from, to: cut, why });
    lines = [b];
    from = cut;
  }
  return [...pieces, { lines, from }];
};

/**
 * What the re-flow needs from the pieces: frames[i], how long line i is spoken; next[i], how many frames after line
 * i starts the next line of its piece starts (from the piece's first line, so that rounding does not add up).
 */
export const flowOf = (pieces: readonly TakePiece[], spanOf: (i: number) => Span, fps: number, count: number): { frames: number[]; next: (number | undefined)[] } => {
  const frames = Array.from({ length: count }, () => 0);
  const next: (number | undefined)[] = Array.from({ length: count }, () => undefined);
  for (const piece of pieces) {
    const s0 = spanOf(piece.lines[0] as number).start;
    const at = (i: number): number => Math.round((spanOf(i).start - s0) * fps);
    piece.lines.forEach((i, q) => {
      const s = spanOf(i), after = piece.lines[q + 1];
      frames[i] = Math.max(1, Math.round((s.end - s.start) * fps));
      if (after !== undefined) next[i] = Math.max(1, at(after) - at(i));
    });
  }
  return { frames, next };
};
