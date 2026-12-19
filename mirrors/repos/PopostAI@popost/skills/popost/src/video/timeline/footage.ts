/**
 * Video footage as pictures: which source frame a use of a video material shows at project frame n, the file name of
 * that frame's picture, and every frame the timeline shows (what the build step extracts). A use with resample
 * 'interpolate' shows pictures of its own sequence instead, one per project frame (header of types.ts). DOM-free and
 * pure: the page runtime, the build step, check and the tests share it, so they agree on every frame.
 */
import type { Resolved, ResolvedFootage, ResolvedPlay } from '../types';
import { visibleRange } from './frame';

/** File names of lossless frame pictures: the source frame with at least this many digits, then ".png". */
export const FRAME_DIGITS = 6;

/**
 * The source frame shown at project frame n (the mapping in the header of types.ts): with i = n - play.start,
 * in + round(i * fps * speed / canvasFps), clamped to the source's last frame; "in" for i <= 0.
 */
export const sourceFrame = (play: Pick<ResolvedPlay, 'start' | 'in' | 'speed'>, source: Pick<ResolvedFootage, 'fps' | 'frames'>, canvasFps: number, n: number): number => {
  const last = Math.max(0, source.frames - 1);
  const i = n - play.start;
  if (i <= 0) return Math.min(play.in, last);
  return Math.min(last, play.in + Math.round((i * source.fps * play.speed) / canvasFps));
};

/**
 * The exact source position a use shows at frame n: in + max(0, i) * fps * speed / canvasFps, clamped to the last
 * frame, for resample 'interpolate'; the source frame of the mapping for 'nearest'. An overlay indexes what it follows
 * by it, so a mark stands still when the picture repeats and glides with an interpolated one.
 */
export const sourcePosition = (play: Pick<ResolvedPlay, 'start' | 'in' | 'speed' | 'resample'>, source: Pick<ResolvedFootage, 'fps' | 'frames'>, canvasFps: number, n: number): number => {
  if (play.resample !== 'interpolate') return sourceFrame(play, source, canvasFps, n);
  const last = Math.max(0, source.frames - 1);
  const i = Math.max(0, n - play.start);
  return Math.min(last, Math.min(play.in, last) + (i * source.fps * play.speed) / canvasFps);
};

/** The key of an interpolated use's sequence among its footage's: uses with the same in and speed share the pictures. */
export const sequenceKey = (play: Pick<ResolvedPlay, 'in' | 'speed'>): string => play.in + '@' + play.speed;

/**
 * L of the header: how many pictures an interpolated use has, one per project frame from its start up to the last one
 * whose position is still inside the source. The small tolerance keeps a position that lands on the last frame inside.
 */
export const sequenceLength = (play: Pick<ResolvedPlay, 'in' | 'speed'>, source: Pick<ResolvedFootage, 'fps' | 'frames'>, canvasFps: number): number => {
  const last = Math.max(0, source.frames - 1);
  const room = Math.max(0, last - Math.min(play.in, last));
  return Math.floor((room * canvasFps) / (source.fps * play.speed) + 1e-9) + 1;
};

/** Picture j of an interpolated use at frame n: i clamped to 0 .. L-1. */
export const sequenceIndex = (play: Pick<ResolvedPlay, 'start' | 'in' | 'speed'>, source: Pick<ResolvedFootage, 'fps' | 'frames'>, canvasFps: number, n: number): number =>
  Math.min(sequenceLength(play, source, canvasFps) - 1, Math.max(0, n - play.start));

/** The picture of a source frame, relative to the project directory. */
export const framePath = (dir: string, frame: number): string => dir + '/' + String(frame).padStart(FRAME_DIGITS, '0') + '.png';

/** The URL of the picture a play shows at frame n, or undefined when its pictures have not been made (no dir). */
export const frameUrl = (r: Resolved, play: ResolvedPlay, n: number): string | undefined => {
  const f = r.footage?.[play.material];
  if (!f) return undefined;
  if (play.resample === 'interpolate') {
    const dir = f.sequences?.[sequenceKey(play)]?.dir;
    return dir === undefined ? undefined : framePath(dir, sequenceIndex(play, f, r.canvas.fps, n));
  }
  return f.dir === undefined ? undefined : framePath(f.dir, sourceFrame(play, f, r.canvas.fps, n));
};

/** Every play of the timeline with the frames on which it is visible: a base on its whole visible range, an item on start .. end-1. */
export const playsOf = (r: Resolved): { play: ResolvedPlay; first: number; last: number }[] => [
  ...r.segments.flatMap((s, k) => {
    if (s.base.kind !== 'video') return [];
    const [first, last] = visibleRange(r, k);
    return [{ play: s.base.play, first, last }];
  }),
  ...r.items.flatMap((it) => (it.play && it.end > it.start ? [{ play: it.play, first: it.start, last: it.end - 1 }] : [])),
];

/** The source frames each video material's 'nearest' uses show somewhere on the timeline, ascending: exactly what has to be extracted. */
export const usedFrames = (r: Resolved): Map<string, number[]> => {
  const sets = new Map<string, Set<number>>();
  for (const { play, first, last } of playsOf(r)) {
    const f = r.footage?.[play.material];
    if (!f || play.resample === 'interpolate') continue;
    const set = sets.get(play.material) ?? new Set<number>();
    for (let n = Math.max(0, first); n <= Math.min(last, r.frames - 1); n++) set.add(sourceFrame(play, f, r.canvas.fps, n));
    sets.set(play.material, set);
  }
  return new Map([...sets].map(([id, set]) => [id, [...set].sort((a, b) => a - b)] as const));
};

/** One interpolated sequence the timeline shows: its material, its key, a use it is made for and how many of its first pictures are shown. */
export interface UsedSequence { material: string; key: string; play: ResolvedPlay; count: number }

/** The interpolated sequences the timeline shows, each with the number of its first pictures it needs (the build step makes those). */
export const usedSequences = (r: Resolved): UsedSequence[] => {
  const need = new Map<string, UsedSequence>();
  for (const { play, last } of playsOf(r)) {
    const f = r.footage?.[play.material];
    if (!f || play.resample !== 'interpolate') continue;
    const key = sequenceKey(play), id = play.material + '|' + key;
    const count = sequenceIndex(play, f, r.canvas.fps, Math.min(last, r.frames - 1)) + 1;
    const had = need.get(id);
    need.set(id, { material: play.material, key, play: had?.play ?? play, count: Math.max(count, had?.count ?? 0) });
  }
  return [...need.values()];
};

/**
 * How a 'nearest' use paces its source over project frames first .. last, up to where its source runs out: frames
 * counted, repeats (frames that show the same source frame as the frame before), skips (source frames never shown
 * between two frames) and whether the pace is even (every source frame held as long and every step as long: 15 fps on
 * a 30 fps canvas is even, 24 fps is not). An uneven pace is what stutters on steady motion.
 */
export interface Cadence { frames: number; repeats: number; skips: number; even: boolean }

export const cadenceOf = (play: Pick<ResolvedPlay, 'start' | 'in' | 'speed'>, source: Pick<ResolvedFootage, 'fps' | 'frames'>, canvasFps: number, first: number, last: number): Cadence => {
  const end = Math.max(0, source.frames - 1);
  const shown: number[] = [];
  for (let n = Math.max(first, play.start); n <= last; n++) {
    const f = sourceFrame(play, source, canvasFps, n);
    shown.push(f);
    if (f >= end) break;
  }
  const holds: number[] = [], steps: number[] = [];
  let repeats = 0, skips = 0, run = 1;
  for (let k = 1; k < shown.length; k++) {
    const step = (shown[k] as number) - (shown[k - 1] as number);
    if (step === 0) { repeats++; run++; continue; }
    skips += Math.max(0, step - 1);
    steps.push(step);
    holds.push(run);
    run = 1;
  }
  // The first hold may be cut by the span's start, and the last (never pushed) by its end: the pace is judged between.
  const inner = holds.slice(1);
  return { frames: shown.length, repeats, skips, even: new Set(inner).size <= 1 && new Set(steps).size <= 1 };
};
