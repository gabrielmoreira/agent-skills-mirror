/**
 * A window that moves: the box and the corner radii of a picture or video item as a pure function of the frame
 * (types.ts WindowMove; the header has the frames). Shared by resolve, the page runtime, the build step (how large to
 * extract footage), the checks and the tests, so that every one of them sees the same box on the same frame.
 */
import type { Box, Canvas, Ease, ResolvedWindowMove, WindowMove } from '../types';
import { clamp01, ease, lerp } from './easing';

/** The outline of a window as it is written: its box, its radius (a fraction of the box's smaller side) and its mask. */
export interface WindowOutline { box: Box; radius: number; ellipse: boolean }

/**
 * A window on one frame: its box, its corner radii as fractions of the canvas' width and of its height, and how much
 * of its border it wears, 0..1: all of it where it rests as a window, none where it is the full frame (a picture that
 * fills the canvas has no ring), and in between while it travels from one to the other.
 */
export interface WindowState { box: Box; corner: [number, number]; ring: number }

/** A box that covers the whole canvas: the full frame. */
export const isFullFrame = (b: Box): boolean => b[0] <= 1e-3 && b[1] <= 1e-3 && b[0] + b[2] >= 1 - 1e-3 && b[1] + b[3] >= 1 - 1e-3;

export const WINDOW_EASE: Ease = 'in-out';

/**
 * The corner radii of an outline, [x, y] in fractions of the canvas' width and height: an ellipse has half its box
 * each way, a rounded rectangle the same length on screen both ways (radius times the box's smaller side, in pixels).
 */
export const cornerOf = (o: WindowOutline, canvas: Pick<Canvas, 'width' | 'height'>): [number, number] => {
  if (o.ellipse) return [o.box[2] / 2, o.box[3] / 2];
  const px = Math.max(0, o.radius) * Math.min(o.box[2] * canvas.width, o.box[3] * canvas.height);
  return [px / canvas.width, px / canvas.height];
};

/** The outline a move ends in: what it leaves out stays, "radius" alone is a rounded rectangle, a mask is said by name. */
export const outlineAfter = (before: WindowOutline, m: Pick<WindowMove, 'box' | 'radius' | 'mask'>): WindowOutline => ({
  box: m.box,
  radius: m.radius ?? before.radius,
  ellipse: m.mask !== undefined ? m.mask === 'ellipse' : m.radius !== undefined ? false : before.ellipse,
});

/**
 * The moves of an item in absolute frames, each with the state before it and its own. start: the item's first frame;
 * segmentStart: the first frame of a segment by id (a move that names one counts from it; unknown: the item's start).
 */
export const resolveMoves = (first: WindowOutline, moves: readonly WindowMove[], start: number, canvas: Pick<Canvas, 'width' | 'height'>, segmentStart: (id: string) => number | undefined): ResolvedWindowMove[] => {
  let before = first;
  return moves.map((m): ResolvedWindowMove => {
    const origin = (m.segment !== undefined ? segmentStart(m.segment) : undefined) ?? start;
    const after = outlineAfter(before, m);
    const out: ResolvedWindowMove = { from: origin + m.from, to: origin + m.to, box: [before.box, after.box], corner: [cornerOf(before, canvas), cornerOf(after, canvas)], ease: m.ease ?? WINDOW_EASE };
    before = after;
    return out;
  });
};

/** What the page and the checks need of an item to place its window: ResolvedItem and a check's Window both have it. */
export interface Moving { box: Box; moves?: readonly ResolvedWindowMove[] }

/** The move that decides frame n and the eased share of it done: the move under way, else the last one begun, else the first at 0. */
const moveAt = (moves: readonly ResolvedWindowMove[], n: number): { move: ResolvedWindowMove; e: number } | undefined => {
  const first = moves[0];
  if (!first) return undefined;
  let move = first;
  for (const m of moves) if (n >= m.from) move = m;
  return { move, e: n < move.from ? 0 : ease(move.ease, clamp01((n - move.from) / Math.max(1, move.to - move.from))) };
};

/** The box of a window on frame n: its own when it has no moves. */
export const boxAt = (w: Moving, n: number): Box => {
  const at = w.moves ? moveAt(w.moves, n) : undefined;
  if (!at) return w.box;
  const [a, b] = at.move.box;
  return [lerp(a[0], b[0], at.e), lerp(a[1], b[1], at.e), lerp(a[2], b[2], at.e), lerp(a[3], b[3], at.e)];
};

/** The box and corner radii of a moving window on frame n; undefined for a window without moves (its static CSS stands). */
export const windowAt = (w: Moving, n: number): WindowState | undefined => {
  const at = w.moves ? moveAt(w.moves, n) : undefined;
  if (!at) return undefined;
  const [c0, c1] = at.move.corner;
  const ring = lerp(isFullFrame(at.move.box[0]) ? 0 : 1, isFullFrame(at.move.box[1]) ? 0 : 1, at.e);
  return { box: boxAt(w, n), corner: [lerp(c0[0], c1[0], at.e), lerp(c0[1], c1[1], at.e)], ring };
};

/** Every box the window rests in: its own, then the one each move ends in (a box under way lies between two of them). */
export const restBoxes = (w: Moving): Box[] => [w.box, ...(w.moves ?? []).map((m) => m.box[1])];

/**
 * The frames worth a look where a window moves, inside start .. end-1: the first, middle and last frame of each move,
 * and the frame before it starts.
 */
export const moveFrames = (w: Moving, start: number, end: number): number[] => {
  const frames = (w.moves ?? []).flatMap((m) => [m.from - 1, m.from, Math.round((m.from + m.to) / 2), m.to]);
  return [...new Set(frames.filter((n) => n >= start && n < end))].sort((a, b) => a - b);
};

/**
 * The box a window rests in longest, as it is written (before resolve): its own up to its first move, then each
 * move's until the next. length: the item's frames, when known; without it the last rest counts as the longest, which
 * is where the window ends up. Moves that count from a segment are left out (their frames are not the item's).
 */
export const mainBox = (box: Box, moves: readonly WindowMove[] | undefined, length?: number): Box => {
  const own = (moves ?? []).filter((m) => m.segment === undefined && m.to > m.from);
  if (!own.length) return box;
  const rests = own.map((m, i) => ({ box: m.box, frames: (own[i + 1]?.from ?? length ?? Infinity) - m.to }));
  return [{ box, frames: own[0]?.from ?? 0 }, ...rests].reduce((a, b) => (b.frames >= a.frames ? b : a)).box;
};
