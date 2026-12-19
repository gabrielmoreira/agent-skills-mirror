/**
 * How what a clip said differs from its script, word by word, in the four ways a speaker gets a line wrong: a word
 * left out, a word said besides, a word said twice ("音效、音效"), and a word said in place of another ("背景音乐" said
 * as "配乐"). The words are those of comparedWords (a Latin word, or one CJK character). A repetition is a run of one
 * to four heard words said again right after itself where the script does not say it twice; it is taken out first, so
 * that it is not mistaken for a substitution. The rest is aligned in order (the longest common subsequence): between
 * two words said as written, script words and heard words both left over are a substitution, script words alone are
 * missing, heard words alone are extra.
 */

/** The longest run said again: a repetition of more words is rare, and more often the script's own. */
const LONGEST_REPEAT = 4;

/** The pairs (script word, heard word) of a longest common subsequence: what was said, in order. */
export const commonPairs = (a: readonly string[], b: readonly string[]): [number, number][] => {
  const n = a.length, m = b.length;
  const table = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  const at = (i: number, j: number): number => (table[i] as Uint16Array)[j] ?? 0;
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) (table[i] as Uint16Array)[j] = a[i] === b[j] ? at(i + 1, j + 1) + 1 : Math.max(at(i + 1, j), at(i, j + 1));
  const pairs: [number, number][] = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) pairs.push([i++, j++]);
    else if (at(i + 1, j) >= at(i, j + 1)) i++;
    else j++;
  }
  return pairs;
};

/** Words joined back into text: a space only between two Latin or digit words. */
const joined = (words: readonly string[]): string =>
  words.reduce((s, w, i) => (i > 0 && /[\p{Script=Latin}\d]$/u.test(s) && /^[\p{Script=Latin}\d]/u.test(w) ? s + ' ' + w : s + w), '');

const sameRun = (words: readonly string[], a: number, b: number, k: number): boolean => {
  for (let q = 0; q < k; q++) if (words[a + q] !== words[b + q]) return false;
  return true;
};

const scriptSays = (script: readonly string[], run: readonly string[]): boolean => {
  const twice = [...run, ...run];
  for (let i = 0; i + twice.length <= script.length; i++) if (twice.every((w, q) => script[i + q] === w)) return true;
  return false;
};

/** The heard words said again right after themselves where the script does not say them twice: their indexes, and each run. */
const repeats = (script: readonly string[], heard: readonly string[]): { gone: Set<number>; runs: string[] } => {
  const gone = new Set<number>(), runs: string[] = [];
  for (let j = 1; j < heard.length;) {
    let found = 0;
    for (let k = Math.min(LONGEST_REPEAT, j, heard.length - j); k >= 1 && !found; k--)
      if (sameRun(heard, j - k, j, k) && !scriptSays(script, heard.slice(j, j + k))) found = k;
    if (!found) { j++; continue; }
    for (let q = 0; q < found; q++) gone.add(j + q);
    runs.push(joined(heard.slice(j, j + found)));
    j += found;
  }
  return { gone, runs };
};

export interface SpeechDiff {
  /** Script words not said at all, and heard words that are neither in the script nor a repetition or a substitution. */
  missing: string[];
  extra: string[];
  /** Runs of words said twice where the script says them once, as heard. */
  repeated: string[];
  /** Script words said as other words: what the script has, and what was heard in its place. */
  said: { script: string; heard: string }[];
}

/** The difference of the heard words from the script's (both as comparedWords gives them). */
export const speechDiff = (script: readonly string[], heard: readonly string[]): SpeechDiff => {
  const { gone, runs } = repeats(script, heard);
  const kept = heard.flatMap((w, j) => (gone.has(j) ? [] : [w]));
  const pairs = commonPairs(script, kept);
  const out: SpeechDiff = { missing: [], extra: [], repeated: runs, said: [] };
  // The gaps between words said as written, and after the last one.
  const anchors: [number, number][] = [[-1, -1], ...pairs, [script.length, kept.length]];
  for (let p = 1; p < anchors.length; p++) {
    const [i0, j0] = anchors[p - 1] as [number, number], [i1, j1] = anchors[p] as [number, number];
    const s = script.slice(i0 + 1, i1), h = kept.slice(j0 + 1, j1);
    if (s.length && h.length) out.said.push({ script: joined(s), heard: joined(h) });
    else if (s.length) out.missing.push(...s);
    else out.extra.push(...h);
  }
  return out;
};
