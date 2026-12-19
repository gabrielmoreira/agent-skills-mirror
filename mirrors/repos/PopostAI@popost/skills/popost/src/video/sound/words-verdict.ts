/**
 * Whether a clip said its script, as the program works it out from the words heard in it (sound/script-match.ts). The
 * review of a clip's speech has two findings, the words and the articulation. Only eyes can judge the mouth; the words
 * are text against text, so they are compared here and nobody's "passed" stands in for the comparison. A clip fails
 * when under WORDS_FLOOR of its script's tokens were heard as written, when a run of words was heard that the script
 * does not have (at its start or its end too: the first words of another line, left in by a cut past the pause), or
 * when a run was said twice in a row. One homophone, one dropped particle or a number written another way fails nothing.
 * played: the parts of the clip a video plays with its sound (seconds of the clip); words besides the script that no
 * use plays are in the file and not in the video, and do not fail it.
 */
import { align, joinedTokens, MIN_RUN_UNITS, runsOf, saidAgain, spokenTokens, unitsOf } from './script-match';

/** The share of the script's tokens a clip must say as written: the floor speech-check reports under (MATCH_FLOOR). */
export const WORDS_FLOOR = 0.8;

export interface HeardRun { words: string; start: number; end: number }

export interface WordsVerdict {
  verdict: 'passed' | 'failed';
  /** Tokens of the script heard as written, of all its tokens. */
  share: number;
  /** Runs heard besides the script (where in what was heard), and runs said twice in a row (the second saying): seconds of the clip. */
  extra: (HeardRun & { where: 'start' | 'end' | 'inside' })[];
  twice: HeardRun[];
  /** Runs of the script not heard, as text. */
  missing: string[];
}

type Word = { text: string; start: number; end: number };
type Range = readonly [number, number];

const within = (r: HeardRun, played: readonly Range[] | undefined): boolean =>
  played === undefined || played.some(([a, b]) => Math.min(r.end, b) > Math.max(r.start, a));

/** words: what was heard in the clip, in seconds of the clip, in order. */
export const wordsVerdict = (scriptText: string, words: readonly Word[], played?: readonly Range[]): WordsVerdict => {
  const script = spokenTokens(scriptText);
  const all = words.flatMap((w) => spokenTokens(w.text).map((t) => ({ t, start: w.start, end: w.end })));
  const run = (xs: readonly { t: string; start: number; end: number }[]): HeardRun => ({ words: joinedTokens(xs.map((x) => x.t)), start: xs[0]?.start ?? 0, end: xs[xs.length - 1]?.end ?? 0 });
  const again = saidAgain(script, all.map((x) => x.t));
  const gone = new Set(again.flatMap((r) => Array.from({ length: r.length }, (_x, q) => r.at + q)));
  const heard = all.filter((_x, j) => !gone.has(j));
  const a = align(script, heard.map((x) => x.t));
  const share = script.length ? Math.round((a.pairs.length / script.length) * 100) / 100 : 1;
  const extra = runsOf(a.extra).map(([x, y]) => ({ tokens: heard.slice(x, y + 1), where: x === 0 ? 'start' as const : y === heard.length - 1 ? 'end' as const : 'inside' as const }))
    .filter((r) => unitsOf(r.tokens.map((t) => t.t)) >= MIN_RUN_UNITS).map((r) => ({ ...run(r.tokens), where: r.where })).filter((r) => within(r, played));
  const twice = again.map((r) => run(all.slice(r.at, r.at + r.length))).filter((r) => within(r, played));
  const missing = runsOf(a.missing).map(([x, y]) => script.slice(x, y + 1)).filter((r) => unitsOf(r) >= MIN_RUN_UNITS).map(joinedTokens);
  const failed = script.length > 0 && (share < WORDS_FLOOR || extra.length > 0 || twice.length > 0);
  return { verdict: failed ? 'failed' : 'passed', share, extra, twice, missing };
};

const at = (r: HeardRun): string => r.start.toFixed(2) + ' to ' + r.end.toFixed(2) + ' s of the clip';

/** What a failed verdict found, as a sentence part: "heard besides its script at its end: "…" (2.71 to 3.13 s of the clip)". */
export const verdictText = (v: WordsVerdict): string => [
  ...(v.share < WORDS_FLOOR ? ['it says ' + Math.round(v.share * 100) + '% of its script\'s words as written, under ' + Math.round(WORDS_FLOOR * 100) + '%' + (v.missing.length ? ' (not heard: ' + v.missing.map((m) => '"' + m + '"').join(', ') + ')' : '')] : []),
  ...v.extra.map((r) => 'heard besides its script ' + (r.where === 'inside' ? 'inside it' : 'at its ' + r.where) + ': "' + r.words + '" (' + at(r) + ')'),
  ...v.twice.map((r) => 'said twice in a row: "' + r.words + '" (again ' + at(r) + ')'),
].join('; ');
