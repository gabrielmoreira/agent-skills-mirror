/**
 * The windows of a render that show a person, as units a review must look at (render/units.ts): an item, a base its
 * fit crops, or a base under the opening its overlay leaves (project/check-subject.ts), whose use names a person as its
 * subject or whose file shows one of the cast. A shot sheet shows such a window small, among the rest of the frame,
 * and a person cut by it or pushed to its edge is easy to miss there; so each one is looked at close up, at its start,
 * middle and end and where it moves (the subject's keys, an opening that moves), before the render is delivered.
 * Windows of one file in a row (a window drawn as an item a frame) are one unit. The windows that must say more are
 * listed apart (check-subject.ts unplacedWindow): a cast person with no subject, or a clip no record speaks of that has
 * speech or sound and does not say whether it shows a person. check asks for it, and the render is not delivered
 * without it.
 */
import type { Runtime } from '../../runtime';
import type { Box, FootageInfo, Project, Resolved } from '../types';
import { timelineWindows } from '../project/check-window';
import { unplacedWindow, type SubjectWindow } from '../project/check-subject';
import { stateOf, type PictureUnit } from './units';
import { windowBox } from '../timeline/clock';
import { moveFrames } from '../presets/window';

/** Moments looked at per window at most: start, middle, end and a few where it moves. */
const MOST = 8;
/** An opening that moves by more than this share of the canvas between two measured moments is looked at there too. */
const MOVES = 0.02;

export interface WindowReview {
  units: PictureUnit[];
  /** Windows (ids) that must say more of what they show: a cast person with no subject, a speaking clip with no person stated. */
  unplaced: string[];
}

/** Where a window lies on the canvas at frame n: the opening measured nearest it, or the item's box on that frame, or the whole canvas. */
const boxAt = (sw: SubjectWindow, n: number): Box => {
  if (sw.opening) {
    const near = sw.opening.at.filter((a) => a.box).sort((a, b) => Math.abs(a.frame - n) - Math.abs(b.frame - n))[0];
    return near?.box ?? sw.opening.declared ?? [0, 0, 1, 1];
  }
  return sw.window.segment === undefined ? windowBox(sw.window, n) : [0, 0, 1, 1];
};

/** The frames of a run of windows where something moves: the subject's keys, an opening that moved since the moment before. */
const movesOf = (r: Resolved, run: readonly SubjectWindow[]): number[] => run.flatMap((sw) => {
  const w = sw.window;
  const keys = (sw.subject?.keys ?? []).flatMap((k) => {
    const f = w.play ? r.footage?.[w.play.material] : undefined;
    if (!w.play || !f) return [];
    const n = Math.round(w.play.start + ((k.at * f.fps - w.play.in) * r.canvas.fps) / (f.fps * w.play.speed));
    return n >= w.start && n < w.end ? [n] : [];
  });
  const at = sw.opening?.at ?? [];
  const opening = at.flatMap((a, i) => {
    const b = at[i - 1]?.box, c = a.box;
    return i > 0 && b && c && c.some((v, j) => Math.abs(v - (b[j] ?? v)) > MOVES) ? [a.frame] : [];
  });
  // A window that moves is looked at before, during and after each move.
  return [...keys, ...opening, ...moveFrames(w, w.start, w.end)];
});

/** At most `most` of these frames, spread over them, the first and last kept. */
const spread = (frames: readonly number[], most: number): number[] => {
  const all = [...new Set(frames)].sort((a, b) => a - b);
  if (all.length <= most) return all;
  return [...new Set(Array.from({ length: most }, (_v, i) => all[Math.round((i * (all.length - 1)) / (most - 1))] as number))];
};

/** Person windows of one file one right after the other: one unit. */
const runsOf = (windows: readonly SubjectWindow[]): SubjectWindow[][] => {
  const runs: SubjectWindow[][] = [];
  for (const sw of [...windows].sort((a, b) => a.window.start - b.window.start)) {
    const run = runs.find((x) => {
      const last = x.at(-1) as SubjectWindow;
      return last.window.src === sw.window.src && Math.abs(last.window.end - sw.window.start) <= 1 && !!last.opening === !!sw.opening;
    });
    if (run) run.push(sw);
    else runs.push([sw]);
  }
  return runs;
};

/** The shot (from 1) frame n lies in. */
const shotOf = (r: Resolved, n: number): number => Math.max(0, r.segments.findIndex((s) => n >= s.start && n < s.end)) + 1;

/**
 * The person windows of a whole render as units, each with its moments and its box at each, and its state from the
 * keys of the render's frames (none kept: a state of this render only). facts: the footage of the project by material.
 */
export const personWindows = async (rt: Runtime, root: string, project: Project, r: Resolved, facts: Readonly<Record<string, FootageInfo>>, keys?: readonly string[]): Promise<WindowReview> => {
  const { windows } = await timelineWindows(rt, root, project, r, facts, { browser: true });
  const person = windows.filter((sw) => sw.framed && sw.person);
  const units = runsOf(person).map((run): PictureUnit => {
    const first = run[0] as SubjectWindow, last = run.at(-1) as SubjectWindow;
    const from = first.window.start, to = last.window.end, end = Math.max(from, to - 1);
    const at = spread([from, Math.round((from + end) / 2), end, ...movesOf(r, run)], MOST);
    const inRun = (n: number): SubjectWindow => run.find((sw) => n >= sw.window.start && n < sw.window.end) ?? first;
    const id = first.window.id + (run.length > 1 ? '..' + last.window.id : '');
    const state = stateOf(keys, r.frames, from, to, 'window:' + id + ':');
    return { id, n: shotOf(r, from), kind: 'window', from, to, at, boxes: at.map((n) => boxAt(inRun(n), n)), ...(state ? { state } : {}) };
  });
  // Named as the units are: a run of windows of one file (an item a frame) by its first and last id.
  const unplaced = runsOf(windows.filter(unplacedWindow)).map((run) => (run[0] as SubjectWindow).window.id + (run.length > 1 ? '..' + (run.at(-1) as SubjectWindow).window.id : ''));
  return { units, unplaced };
};
