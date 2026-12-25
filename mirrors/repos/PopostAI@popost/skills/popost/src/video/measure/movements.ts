/**
 * When each movement of a long designed shot starts and ends. An animation on one flat ground can run for half a
 * minute without a cut the measurement counts, and a dozen frames spread over it show a few moments of ten different
 * moves: nobody can tell from them where a movement begins, what it does and when the next thing stands there. The
 * motion curve (amount.ts) has it: runs of samples that move, the rests between them, and single samples in which a
 * new picture stands at once after a rest. So such a shot is divided into parts (at a new picture, then at the
 * longest rests), each short enough to be shown densely, with its movements in numbers. Filmed shots and shots that a
 * dozen frames already show are left alone. Pure.
 */
import type { Measure } from '../types';
import { MOVING_FLOOR, shotActivity } from './amount';

/** A shot shorter than this (seconds) is shown well enough by its own sheet: a dozen frames are then under a second apart. */
export const LONG_SHOT = 10;
/** Its ground is flat when its largest colour covers this share of it. */
const FLAT_GROUND = 0.6;
/** Samples that move this close together (seconds) are one movement. */
const BRIDGE = 0.2;
/** A new picture: a jump of at least NEW_PICTURE after a sample under QUIET, that stands out from the sample after it. */
const NEW_PICTURE = 1.5;
const QUIET = 0.5;
const STANDS_OUT = 2.2;
/** A part is at most this long (seconds), longer when the video would have more than MOST_PARTS. */
const PART_SECONDS = 6;
export const MOST_PARTS = 16;

/** Frames of the video, end excluded; strongest: the frame it moves most at. */
export interface Movement { start: number; end: number; strongest: number }
export interface ShotPart {
  /** Frames of the video, end excluded. */
  start: number;
  end: number;
  /** A new picture stands at its first frame at once, without a movement that brings it. */
  newPicture: boolean;
  movements: Movement[];
}

interface Sample { at: number; v: number }

const samplesOf = (m: Measure, k: number): Sample[] => {
  const c = m.motion, s = m.shots[k];
  if (!c || !s) return [];
  return c.amount.flatMap((v, i) => {
    const at = i * c.step;
    return at < s.start || at + c.step > s.end - 1 || m.boundaries.some((b) => at < b.end && at + c.step > b.start) ? [] : [{ at, v }];
  });
};

/** Whether a shot is a long animation on a flat ground: only those are divided. */
export const isLongAnimation = (m: Measure, k: number): boolean => {
  const s = m.shots[k];
  if (!s || !m.motion || (s.end - s.start) / m.source.fps < LONG_SHOT || (s.palette[0]?.share ?? 0) < FLAT_GROUND) return false;
  const kind = shotActivity(m, k)?.kind;
  return kind === 'moves throughout' || kind === 'moves in parts';
};

const isNewPicture = (xs: readonly Sample[], i: number): boolean => {
  const v = xs[i]?.v ?? 0;
  return i > 0 && v >= NEW_PICTURE && (xs[i - 1]?.v ?? 0) <= QUIET && v >= STANDS_OUT * (xs[i + 1]?.v ?? 0);
};

/** The runs of moving samples; the sample in which a new picture stands at once is no movement and ends the run before it. */
const movementsOf = (xs: readonly Sample[], step: number, fps: number): Movement[] => {
  const out: (Movement & { peak: number })[] = [];
  xs.forEach((x, i) => {
    if (x.v < MOVING_FLOOR || isNewPicture(xs, i)) return;
    const last = out[out.length - 1];
    if (last && x.at - last.end <= BRIDGE * fps && !(i > 0 && isNewPicture(xs, i - 1))) {
      last.end = x.at + step;
      if (x.v > last.peak) { last.peak = x.v; last.strongest = x.at; }
    } else out.push({ start: x.at, end: x.at + step, strongest: x.at, peak: x.v });
  });
  return out.map(({ peak: _peak, ...rest }) => rest);
};

/**
 * Where to divide [from, to): the middle of its longest rest between two movements, clear of both ends, or the calmest
 * sample of its middle half when it never rests; undefined when what moves in it is short enough for one part.
 */
const restIn = (xs: readonly Sample[], from: number, to: number, step: number, most: number, margin: number): number | undefined => {
  const moving = xs.filter((x) => x.at >= from && x.at < to && x.v >= MOVING_FLOOR);
  const first = moving[0]?.at ?? to, last = moving[moving.length - 1]?.at ?? from;
  if (last + step - first <= most) return undefined;
  const inside = xs.filter((x) => x.at > first && x.at < last && x.at >= from + margin && x.at + step <= to - margin);
  if (!inside.length) return undefined;
  let best: Sample[] = [], run: Sample[] = [];
  for (const x of inside) {
    run = x.v < MOVING_FLOOR ? [...run, x] : [];
    if (run.length > best.length) best = run;
  }
  const middle = (first + last) / 2, central = inside.filter((x) => Math.abs(x.at - middle) <= (last - first) / 4);
  const calmest = (central.length ? central : inside).reduce((a, b) => (b.v < a.v || (b.v === a.v && Math.abs(b.at - middle) < Math.abs(a.at - middle)) ? b : a));
  return (best[Math.floor(best.length / 2)] ?? calmest).at;
};

const divide = (xs: readonly Sample[], from: number, to: number, step: number, most: number, margin: number): number[] => {
  const at = restIn(xs, from, to, step, most, margin);
  return at === undefined ? [] : [...divide(xs, from, at, step, most, margin), at, ...divide(xs, at, to, step, most, margin)];
};

/** The parts of shot k (from 0) of a measurement; [] when it is not a long animation. most: the longest part, in seconds. */
export const partsOfShot = (m: Measure, k: number, most = PART_SECONDS): ShotPart[] => {
  const s = m.shots[k], step = m.motion?.step ?? 0, fps = m.source.fps;
  if (!s || !isLongAnimation(m, k)) return [];
  const xs = samplesOf(m, k);
  const fresh = xs.flatMap((x, i) => (isNewPicture(xs, i) ? [x.at + step] : []));
  const at = [s.start, ...fresh.filter((f, i) => f - (fresh[i - 1] ?? s.start) >= 0.5 * fps), s.end];
  const cuts = at.slice(0, -1).flatMap((from, i) => [from, ...divide(xs, from, at[i + 1] as number, step, most * fps, 0.6 * fps)]);
  const all = movementsOf(xs, step, fps);
  return cuts.map((start, i) => {
    const end = cuts[i + 1] ?? s.end;
    return { start, end, newPicture: fresh.includes(start), movements: all.flatMap((x) => (x.start < end && x.end > start ? [{ start: Math.max(x.start, start), end: Math.min(x.end, end), strongest: Math.min(end - 1, Math.max(start, x.strongest)) }] : [])) };
  });
};

/** The parts of every shot, the longest allowed part growing until the video has no more than MOST_PARTS. */
export const shotParts = (m: Measure): ShotPart[][] => {
  for (let most = PART_SECONDS; ; most *= 1.5) {
    const parts = m.shots.map((_s, k) => partsOfShot(m, k, most));
    if (parts.reduce((n, p) => n + p.length, 0) <= MOST_PARTS || most > m.source.duration) return parts;
  }
};

/** At most n frames of a part: the first and last frame of every movement, the rest spread over the frames that move. */
export const partFrames = (p: ShotPart, n: number): number[] => {
  const moving = p.movements.flatMap((x) => Array.from({ length: x.end - x.start + 1 }, (_, i) => Math.min(p.end - 1, x.start + i)));
  const pool = [...new Set([p.start, ...moving, p.end - 1])].sort((a, b) => a - b);
  if (pool.length <= n) return pool;
  const ends = [...new Set([p.start, ...p.movements.flatMap((x) => [x.start, Math.min(p.end - 1, x.end)]), p.end - 1])].sort((a, b) => a - b);
  const kept = ends.length <= n / 2 ? ends : [p.start, p.end - 1];
  const spread = Array.from({ length: n - kept.length }, (_, i) => pool[Math.round(((i + 0.5) * (pool.length - 1)) / (n - kept.length))] as number);
  return [...new Set([...kept, ...spread])].sort((a, b) => a - b);
};
