/**
 * How much a stretch of a clip moves, read cheaply: its frames decoded as small gray thumbnails, and the mean absolute
 * difference between each frame and the one before. Check asks it only for a use whose frame rate makes it repeat or
 * skip frames unevenly, to tell a shot that moves (where that stutters) from one that holds still (where it does not).
 */
import type { Runtime } from '../../runtime';
import { decodeFrames } from './decode';
import type { FootageColour } from './footage';

/** Width of the thumbnails: enough to see an object or a camera move, small enough to decode a clip in a fraction of a second. */
export const MOTION_WIDTH = 64;

/**
 * Levels (0..255) of mean absolute difference between neighbouring thumbnails from which a step counts as motion.
 * Measured at 64 px wide: a still picture encoded with x264 stays at 0; a slow push in of 0.15% a frame gives about
 * 0.5; a talking head 0.4 to 1; an object dragged across a room 0.8 to 1.6.
 */
export const MOVING_LEVEL = 0.25;

/** The differences between neighbouring frames, in levels, in order. */
export const frameSteps = (frames: readonly Uint8Array[]): number[] =>
  frames.slice(1).map((f, k) => {
    const before = frames[k] as Uint8Array;
    let sum = 0;
    for (let i = 0; i < f.length; i++) sum += Math.abs((f[i] as number) - (before[i] as number));
    return f.length ? sum / f.length : 0;
  });

/** The q-quantile of a list (q from 0 to 1), the lower neighbour; 0 for an empty list. */
export const quantile = (values: readonly number[], q: number): number => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.floor(q * (sorted.length - 1))))] ?? 0;
};

/**
 * The motion of source frames from .. from+count-1 of a clip: the step difference that a quarter of its steps reach or
 * pass (so a stretch that moves for a quarter of its length counts as moving).
 */
export const clipMotion = async (rt: Runtime, file: string, from: number, count: number, colour?: FootageColour): Promise<number> => {
  const d = await decodeFrames(rt, file, { width: MOTION_WIDTH, gray: true, startFrame: from, frameCount: Math.max(2, count), ...(colour ? { colour } : {}) });
  return quantile(frameSteps(d.frames), 0.75);
};
