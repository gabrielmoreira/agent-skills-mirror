/**
 * What a review of a render looks at: every shot (a segment of the timeline) and every transition (the change into a
 * segment that is not a cut, frames a .. a+F-1), each with its frames and the state of its picture, a hash of the
 * keys of its frames (render/chunks.ts, frameKey: the page's state of each frame, the bytes of the files it shows).
 * A key holds no render setting, so one state is one picture at any scale, and a shot a fix left alone keeps its
 * state in the next render: a look at it once is enough (render/record.ts). A render that kept no keys (--no-reuse,
 * POPOST_VIDEO_CACHE=off) gives no state: each of its shots is new until a look at that render covers it.
 *
 * A window that shows a person (render/window-units.ts) is a unit too: a look covers it only when it showed every
 * one of its moments (at), close up (look --unseen crops the render to the window's box at each).
 */
import { sha256 } from '../../core/util';
import type { Box, Resolved } from '../types';

export interface PictureUnit {
  /** The segment's id; a transition has the id of the segment it leads into; a window, the id of its item or segment. */
  id: string;
  /** The shot's number from 1 (its place in the timeline); a transition has the number of the shot it leads into, a window that of the shot it starts in. */
  n: number;
  kind: 'shot' | 'transition' | 'window';
  /** Frames from .. to-1 of the render. */
  from: number;
  to: number;
  /** The state of its picture: 16 hex digits, the same for the same picture in any render of the project. */
  state?: string;
  /** A window: the frames a look must show (its start, middle, end and where it moves), and its box on the canvas at each. */
  at?: number[];
  boxes?: Box[];
}

/** Hex digits kept of a state: enough to tell a project's pictures apart, short enough to keep the record small. */
const STATE = 16;

/** The shots and transitions of a resolved timeline in timeline order; keys: the key of every frame, when the render kept them. */
export const unitsOf = (r: Pick<Resolved, 'frames' | 'segments'>, keys?: readonly string[]): PictureUnit[] => {
  const state = (from: number, to: number): { state?: string } => {
    const s = stateOf(keys, r.frames, from, to);
    return s ? { state: s } : {};
  };
  return r.segments.flatMap((s, k): PictureUnit[] => {
    const t = s.transition;
    const from = t ? Math.max(0, t.a) : 0, to = t ? Math.min(r.frames, t.a + t.frames) : 0;
    return [
      ...(t && to > from ? [{ id: s.id, n: k + 1, kind: 'transition' as const, from, to, ...state(from, to) }] : []),
      { id: s.id, n: k + 1, kind: 'shot' as const, from: s.start, to: s.end, ...state(s.start, s.end) },
    ];
  });
};

/**
 * The units that show at least one of these frames (whole frames of the render); a window, every one of its moments,
 * give or take a frame, among close: the frames drawn cut to a window's box (look --unseen), not a whole frame where
 * it is small.
 */
export const unitsShowing = <U extends Pick<PictureUnit, 'from' | 'to' | 'at' | 'kind'>>(units: readonly U[], frames: readonly number[], close: readonly number[] = []): U[] =>
  units.filter((u) => (u.kind === 'window' ? !!u.at?.length && u.at.every((n) => close.some((f) => Math.abs(f - n) <= 1)) : frames.some((f) => f >= u.from && f < u.to)));

/** The state of the frames from .. to-1 of a render, when it kept the keys of its frames; salt sets a window's apart from a shot's. */
export const stateOf = (keys: readonly string[] | undefined, frames: number, from: number, to: number, salt = ''): string | undefined =>
  keys !== undefined && keys.length >= frames && to > from ? sha256(salt + keys.slice(from, to).join('\n')).slice(0, STATE) : undefined;

const r2 = (v: number): number => Math.round(v * 100) / 100;

/** A unit as a review names it: the shot (or the transition into it) by number and id, and its seconds in the render. */
export const unitEntry = (u: Omit<PictureUnit, 'state'>, fps: number): Record<string, unknown> => ({
  ...(u.kind === 'shot' ? { shot: u.n, id: u.id } : u.kind === 'window' ? { window: u.id, shot: u.n } : { transition: u.n, into: u.id }),
  seconds: [r2(u.from / fps), r2(u.to / fps)],
  ...(u.kind === 'window' && u.at ? { at: u.at.map((n) => r2(n / fps)) } : {}),
});

/** Three frames of a shot (a quarter, a half, three quarters in, as look's sheets of shots), or the first, middle and last of a transition; a window's moments. */
export const unitFrames = (u: Pick<PictureUnit, 'kind' | 'from' | 'to' | 'at'>): number[] => {
  if (u.kind === 'window' && u.at?.length) return [...u.at];
  const last = Math.max(u.from, u.to - 1);
  const picks = u.kind === 'shot' ? [1, 2, 3].map((k) => Math.round(u.from + ((u.to - u.from) * k) / 4)) : [u.from, Math.round((u.from + last) / 2), last];
  return [...new Set(picks.map((f) => Math.min(last, Math.max(u.from, f))))];
};
