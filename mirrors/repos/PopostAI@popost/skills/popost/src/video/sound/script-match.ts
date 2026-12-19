/**
 * Heard words against a script, tolerant of what a recogniser gets wrong. Both are compared as spoken tokens: the
 * words of comparedWords (a Latin word, or one CJK character) with numbers in one form (三, three and 3 are "3", a
 * number of several digits is its digits), so punctuation, case, width and the way a number is written do not count.
 * A recogniser also writes a homophone (他 for 它), drops a short word or adds one: the alignment is a longest common
 * subsequence, and what lies between two tokens said as written is a substitution (as many heard tokens as script
 * tokens), tokens of the script not heard, or tokens heard besides. Only runs of at least MIN_RUN_UNITS count as words
 * said twice or words the script does not have: a single odd character is the recogniser's, a phrase is the sound's.
 */
import { comparedWords } from './speech-check';
import { commonPairs } from './speech-diff';

const CJK = /[\u{3040}-\u{30ff}\u{3400}-\u{9fff}\u{ac00}-\u{d7af}]/u;

const DIGIT_OF: Readonly<Record<string, string>> = {
  零: '0', 〇: '0', 一: '1', 二: '2', 两: '2', 兩: '2', 三: '3', 四: '4', 五: '5', 六: '6', 七: '7', 八: '8', 九: '9',
  zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '10', eleven: '11', twelve: '12',
};

/** The tokens of a text as they are compared: comparedWords with every number in digits, one digit a token. */
export const spokenTokens = (text: string): string[] =>
  comparedWords(text).flatMap((w) => {
    const digits = DIGIT_OF[w] ?? (/^\d+$/.test(w) ? w : undefined);
    return digits === undefined ? [w] : [...digits];
  });

/**
 * How much speech a run of tokens is: a CJK character or a digit is one unit, any other word two. A run said twice, or
 * heard besides the script, counts from MIN_RUN_UNITS: three characters, or two words. Shorter ones are what speakers
 * and recognisers do by themselves ("好的好的", "I I think", an "嗯" at the end).
 */
export const MIN_RUN_UNITS = 3;
export const unitsOf = (tokens: readonly string[]): number => tokens.reduce((n, t) => n + (t.length === 1 && (CJK.test(t) || /\d/.test(t)) ? 1 : 2), 0);

/** Tokens joined back into text: a space only between two Latin or digit words. */
export const joinedTokens = (tokens: readonly string[]): string =>
  tokens.reduce((s, w, i) => (i > 0 && /[\p{Script=Latin}\d]$/u.test(s) && /^[\p{Script=Latin}\d]/u.test(w) ? s + ' ' + w : s + w), '');

/**
 * Two runs of the same length are the same words as a recogniser hears them: the first and the last token are equal
 * and at most one token in four differs (a homophone inside the phrase).
 */
export const alike = (a: readonly string[], b: readonly string[]): boolean => {
  const n = a.length;
  if (n !== b.length || n === 0 || a[0] !== b[0] || a[n - 1] !== b[n - 1]) return false;
  let off = 0;
  for (let i = 1; i < n - 1; i++) if (a[i] !== b[i] && ++off > Math.floor(n / 4)) return false;
  return true;
};

/** Where a run is in a text, as a recogniser hears it (alike): the index of its first token, or -1. */
export const findRun = (text: readonly string[], run: readonly string[], from = 0): number => {
  for (let i = from; i + run.length <= text.length; i++) if (text[i] === run[0] && alike(text.slice(i, i + run.length), run)) return i;
  return -1;
};

/** A run of heard tokens said again right after itself: `at` is where the second saying starts, `length` its tokens. */
export interface SaidAgain { at: number; length: number }

/**
 * The runs said twice in a row where the script does not say them twice: heard[at - length .. at) and
 * heard[at .. at + length) are the same words (alike), at least MIN_RUN_UNITS long. The longest run at each place
 * wins; of words said three times, each further saying is one more.
 */
export const saidAgain = (script: readonly string[], heard: readonly string[]): SaidAgain[] => {
  const out: SaidAgain[] = [];
  for (let i = 0; i < heard.length;) {
    let found = 0;
    for (let n = Math.floor((heard.length - i) / 2); n >= 1 && !found; n--) {
      if (heard[i] !== heard[i + n]) continue;
      const first = heard.slice(i, i + n), second = heard.slice(i + n, i + 2 * n);
      if (unitsOf(first) >= MIN_RUN_UNITS && alike(first, second) && findRun(script, [...first, ...second]) < 0) found = n;
    }
    if (!found) { i++; continue; }
    out.push({ at: i + found, length: found });
    i += found;
  }
  return out;
};

export interface Alignment {
  /** Script token i was heard as heard token j, as written. */
  pairs: [number, number][];
  /** Script token i was heard as another token j (a homophone, a misheard word): neither missing nor besides. */
  said: [number, number][];
  /** Script tokens with nothing heard in their place, and heard tokens with nothing of the script in theirs. */
  missing: number[];
  extra: number[];
}

/** The heard tokens against the script's, in order. */
export const align = (script: readonly string[], heard: readonly string[]): Alignment => {
  const pairs = commonPairs(script, heard);
  const out: Alignment = { pairs, said: [], missing: [], extra: [] };
  const anchors: [number, number][] = [[-1, -1], ...pairs, [script.length, heard.length]];
  for (let p = 1; p < anchors.length; p++) {
    const [i0, j0] = anchors[p - 1] as [number, number], [i1, j1] = anchors[p] as [number, number];
    const s = i1 - i0 - 1, h = j1 - j0 - 1, both = Math.min(s, h);
    for (let q = 0; q < both; q++) out.said.push([i0 + 1 + q, j0 + 1 + q]);
    for (let q = both; q < s; q++) out.missing.push(i0 + 1 + q);
    for (let q = both; q < h; q++) out.extra.push(j0 + 1 + q);
  }
  return out;
};

/** Indexes in a row as runs: [first, last] of each. */
export const runsOf = (indexes: readonly number[]): [number, number][] => {
  const out: [number, number][] = [];
  for (const i of indexes) {
    const last = out[out.length - 1];
    if (last && i === last[1] + 1) last[1] = i; else out.push([i, i]);
  }
  return out;
};

/** How a line of a script was heard: the share of its tokens said as written, and what of it was not heard at all. */
export interface LineHeard {
  tokens: number;
  matched: number;
  share: number;
  /** Tokens of the line with nothing heard in their place, as runs of the line's own indexes (from 0). */
  gaps: [number, number][];
}

/** Under this share of its tokens said as written, a line was not said: a recogniser's slips stay well above it. */
export const LINE_FLOOR = 0.5;
/** A gap at an end of a line (or inside it) counts from two units and this share of the line: one dropped particle does not. */
const GAP_SHARE = 0.15;

/** What is wrong with how a line was heard: nothing, not said, or words of it not heard (where: its start, end or inside). */
export type LineFault = { kind: 'missing' } | { kind: 'cut'; where: 'start' | 'end' | 'inside'; words: string };

export const lineFault = (line: readonly string[], heard: LineHeard): LineFault | undefined => {
  if (!line.length) return undefined;
  if (heard.share < LINE_FLOOR) return { kind: 'missing' };
  for (const [a, b] of heard.gaps) {
    const words = line.slice(a, b + 1), units = unitsOf(words);
    const edge = a === 0 ? 'start' : b === line.length - 1 ? 'end' : 'inside';
    const floor = edge === 'inside' ? MIN_RUN_UNITS : 2;
    if (units >= floor && words.length >= GAP_SHARE * line.length) return { kind: 'cut', where: edge, words: joinedTokens(words) };
  }
  return undefined;
};

/** Each line of a script (its tokens) as it was heard, from an alignment of all the lines' tokens in order. */
export const linesHeard = (lines: readonly (readonly string[])[], a: Alignment): LineHeard[] => {
  const matched = new Set(a.pairs.map(([i]) => i)), missing = new Set(a.missing);
  let base = 0;
  return lines.map((line) => {
    const own = line.map((_t, k) => base + k);
    const m = own.filter((i) => matched.has(i)).length;
    const gaps = runsOf(own.filter((i) => missing.has(i))).map(([x, y]): [number, number] => [x - base, y - base]);
    base += line.length;
    return { tokens: line.length, matched: m, share: line.length ? m / line.length : 1, gaps };
  });
};
