/**
 * A cover at the start of a video: apps save a post with its cover picture (a title card, a poster) as the first one
 * or few frames, then the video itself begins with a cut. Nobody sees it while the video plays, but measured as any
 * other cut it becomes the first shot, with a layout, words and a clip of its own to pay for.
 *
 * Told by three facts together: the first shot is at most COVER_SECONDS long, nothing moves in it, and the shot after
 * the cut lasts at least NEXT_SECONDS (a run of very short shots is a fast montage, not a cover). Its frames then
 * belong to the first real shot, so no time in the video moves (its length, its sound, the words said), and the
 * measurement says that they are a cover. Pure.
 */
import type { Boundary, ShotMeasure } from '../types';

export const COVER_SECONDS = 0.2;
const NEXT_SECONDS = 0.5;
/** Mean change of the gray thumbnail against the first frame, in levels of 255: more than what compression does to a still. */
const STILL = 3;

const meanChange = (a: Uint8Array, b: Uint8Array): number => {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += Math.abs((a[i] ?? 0) - (b[i] ?? 0));
  return a.length ? sum / a.length : 0;
};

/** How many frames at the start are a cover; undefined when the video opens on its first shot. */
export const coverFrames = (t: { gray: readonly Uint8Array[]; fps: number }, boundaries: readonly Boundary[]): number | undefined => {
  const cut = boundaries[0];
  if (cut?.kind !== 'cut' || cut.frame < 1 || cut.frame > Math.round(COVER_SECONDS * t.fps)) return undefined;
  const next = boundaries[1]?.frame ?? t.gray.length;
  if (next - cut.frame < NEXT_SECONDS * t.fps) return undefined;
  const first = t.gray[0];
  return first && t.gray.slice(1, cut.frame).every((g) => meanChange(first, g) <= STILL) ? cut.frame : undefined;
};

/** The boundaries and the shots with the cover's frames given to the shot after it, whose own measurement stays as it is. */
export const foldCover = (boundaries: readonly Boundary[], shots: readonly ShotMeasure[]): { boundaries: Boundary[]; shots: ShotMeasure[] } => ({
  boundaries: boundaries.slice(1),
  shots: shots.slice(1).map((s, k) => ({ ...s, index: k, ...(k === 0 ? { start: 0 } : {}) })),
});
