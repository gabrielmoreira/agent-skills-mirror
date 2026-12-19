/**
 * A shot that moves and shows the same picture twice at a steady interval: footage of a lower frame rate than the
 * video's, shown frame by frame without interpolation (24 fps on 30 repeats one frame in five, which stutters on steady
 * motion). Read from the every-frame thumbnails: the difference of each frame from the one before. A frame that differs
 * far less than the frames around it is a repeat; repeats spaced evenly over a moving shot are the pattern. A still
 * shot, or one whose motion comes in bursts, has none.
 */
import { frameSteps, quantile } from '../media/motion';

/** The middle step of a shot (levels at the thumbnail size, about 128 x 72) from which it moves. */
export const MOVING_STEP = 0.4;
/** A frame whose step is below this share of the steps around it repeats the frame before. */
export const REPEAT_SHARE = 0.3;
/** Steps around a frame that its own is held against, on each side. */
const AROUND = 6;
/** Fewer repeats than this are not a pattern. */
const MIN_REPEATS = 3;
/** The longest interval looked for: one repeat a second at 30 fps. */
const MAX_EVERY = 30;
/** The share of intervals within one frame of the usual one, and of the repeats the shot should hold at that interval. */
const REGULAR = 0.7;
const FOUND = 0.5;

const median = (v: readonly number[]): number => quantile(v, 0.5);

/** The repeats of the frames lo .. hi of a video (gray thumbnails, every frame), or undefined when there is no even pattern. */
export const repeatsIn = (gray: readonly Uint8Array[], fps: number, lo: number, hi: number): { every: number; frames: number; perSecond: number } | undefined => {
  const steps = frameSteps(gray.slice(Math.max(0, lo), hi + 1));
  if (steps.length < 4 * MIN_REPEATS || median(steps) < MOVING_STEP) return undefined;
  const low = steps.flatMap((d, k) => {
    const around = [...steps.slice(Math.max(0, k - AROUND), k), ...steps.slice(k + 1, k + 1 + AROUND)];
    return d < REPEAT_SHARE * median(around) ? [k] : [];
  });
  if (low.length < MIN_REPEATS) return undefined;
  const gaps = low.slice(1).map((k, i) => k - (low[i] as number));
  const every = Math.round(median(gaps));
  if (every < 2 || every > MAX_EVERY) return undefined;
  const regular = gaps.filter((g) => Math.abs(g - every) <= 1).length / gaps.length;
  if (regular < REGULAR || low.length < FOUND * (steps.length / every)) return undefined;
  return { every, frames: low.length, perSecond: Math.round((fps / every) * 100) / 100 };
};
