/**
 * What the speaking clips of a project say, for the lengths and the spans that follow speech (timeline/follow.ts): the
 * lines of each clip's speech receipt (<clip>.speech.json) with their times in seconds of the clip. The times are those
 * heard in this very clip, from popost video speech-check's measurement (its hash is the clip's) or from the clip's
 * speech observation, each line placed on the words sorted to it (placeWords); a line none of whose words was heard is
 * null, and words that belong to no line are kept apart ("besides"), so that no length follows into them.
 * Without either, the slots the lines were asked for. A video material without a receipt with lines is left out.
 */
import type { Runtime } from '../../runtime';
import type { Project } from '../types';
import { isOutside } from './check';
import { MIN_RUN_UNITS, spokenTokens, unitsOf } from '../sound/script-match';
import { keptMeasurement } from '../sound/speech-check';
import { commonPairs } from '../sound/speech-diff';
import { observedWords } from '../replication/speech-observed';
import type { SaidClip, SaidLine, SaidTable } from '../timeline/follow';

interface ReceiptLine { text?: unknown; at?: unknown; to?: unknown; beat?: unknown }

const beatOf = (l: ReceiptLine): { beat?: number } => (typeof l.beat === 'number' && Number.isInteger(l.beat) ? { beat: l.beat } : {});
const textOf = (l: ReceiptLine): string => (typeof l.text === 'string' ? l.text : '');
const asked = (l: ReceiptLine): SaidLine | null => (typeof l.at === 'number' && typeof l.to === 'number' && l.to > l.at ? { at: l.at, to: l.to, ...beatOf(l), text: textOf(l) } : null);

type Word = { text: string; start: number; end: number };

/**
 * The heard words sorted to the lines: a word said as written belongs to its line; a word heard in place of a script
 * word (a homophone, a misheard name) belongs to that word's line, so a line whose last word was misheard still ends
 * after it; between two lines, such words go to the earlier line from the front and to the later one from the back.
 * A line none of whose words was heard as written is null. besides: runs of words that belong to no line (at least
 * MIN_RUN_UNITS: the first words of another take's line left in by a cut, something the speaker added).
 */
export const placeWords = (texts: readonly string[], words: readonly Word[]): { times: ({ at: number; to: number } | null)[]; besides: [number, number][] } => {
  const perLine = texts.map((t) => spokenTokens(t)), owner = perLine.flatMap((w, k) => w.map(() => k));
  const pieces = words.flatMap((w, wi) => spokenTokens(w.text).map((t) => ({ t, w: wi })));
  const pairs = commonPairs(perLine.flat(), pieces.map((x) => x.t));
  const lineOf = new Map<number, number>(), exact = new Set<number>();
  const give = (j: number, line: number): void => { const w = (pieces[j] as { w: number }).w; if (!lineOf.has(w)) lineOf.set(w, line); };
  for (const [i, j] of pairs) { give(j, owner[i] as number); exact.add(owner[i] as number); }
  const anchors: [number, number][] = [[-1, -1], ...pairs, [owner.length, pieces.length]];
  for (let p = 1; p < anchors.length; p++) {
    const [i0, j0] = anchors[p - 1] as [number, number], [i1, j1] = anchors[p] as [number, number];
    const s = Array.from({ length: i1 - i0 - 1 }, (_x, q) => i0 + 1 + q), h = Array.from({ length: j1 - j0 - 1 }, (_x, q) => j0 + 1 + q);
    const head = s.filter((i) => i0 >= 0 && owner[i] === owner[i0]), tail = s.slice(head.length);
    head.slice(0, h.length).forEach((i, q) => give(h[q] as number, owner[i] as number));
    const left = h.slice(Math.min(head.length, h.length));
    const n = Math.min(tail.length, left.length);
    for (let q = 0; q < n; q++) give(left[left.length - n + q] as number, owner[tail[tail.length - n + q] as number] as number);
  }
  const times = texts.map((_t, k) => {
    const mine = words.filter((_w, wi) => lineOf.get(wi) === k);
    return exact.has(k) && mine.length ? { at: Math.min(...mine.map((w) => w.start)), to: Math.max(...mine.map((w) => w.end)) } : null;
  });
  const besides: [number, number][] = [];
  let run: Word[] = [];
  const flush = (): void => {
    if (run.length && unitsOf(run.flatMap((w) => spokenTokens(w.text))) >= MIN_RUN_UNITS) besides.push([(run[0] as Word).start, (run[run.length - 1] as Word).end]);
    run = [];
  };
  words.forEach((w, wi) => { if (lineOf.has(wi) || !spokenTokens(w.text).length) flush(); else run.push(w); });
  flush();
  return { times, besides };
};

/** What one clip says, or undefined when its receipt has no lines. root: the project directory; file: as video.json names it. */
export const saidByClip = async (rt: Runtime, root: string, file: string): Promise<SaidClip | undefined> => {
  const receipt = await rt.fs.readText(rt.path.resolve(root, file) + '.speech.json').then((t) => JSON.parse(t) as { lines?: unknown } | null, () => undefined);
  const lines: ReceiptLine[] = Array.isArray(receipt?.lines) ? receipt.lines.filter((l): l is ReceiptLine => !!l && typeof l === 'object') : [];
  if (!lines.length) return undefined;
  const measured = await keptMeasurement(rt, root, file).catch(() => undefined);
  const words = measured ? (measured.silent ? [] : measured.words) : await observedWords(rt, root, file).catch(() => undefined);
  const slots = lines.map(asked);
  if (!words) return { lines: slots, asked: slots, words: [], basis: 'asked' };
  const { times, besides } = placeWords(lines.map(textOf), words);
  return { lines: lines.map((l, i) => { const t = times[i]; return t ? { ...t, ...beatOf(l), text: textOf(l) } : null; }), asked: slots, words, basis: 'measured', ...(besides.length ? { besides } : {}) };
};

/** What every video material of the project with a speech receipt says, by material id. root: the project directory. */
export const readSaid = async (rt: Runtime, root: string, project: Project): Promise<SaidTable> => {
  const clips = project.materials.filter((m) => m.kind === 'video' && m.file && !isOutside(m.file));
  const read = await Promise.all(clips.map(async (m) => [m.id, await saidByClip(rt, root, m.file ?? '')] as const));
  return Object.fromEntries(read.flatMap(([id, said]) => (said ? [[id, said] as const] : [])));
};
