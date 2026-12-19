/**
 * The clock an overlay is given on every frame (types.ts FootageClock): which source frame of its base is on screen,
 * the exact source position, and where the whole source picture lies on the canvas after its fit, focus and camera.
 * DOM-free and pure: the page runtime calls it with the frame number, and the tests compute the same values.
 */
import type { Box, Focus, FootageClock, Resolved, ResolvedPlay, ResolvedWindowMove } from '../types';
import { boxAt } from '../presets/window';
import { cameraAt } from './frame';
import { sourceFrame, sourcePosition } from './footage';

type Rect = [number, number, number, number];

/**
 * Where a picture of size p lies along one side of a box of size B, from the box's start: the point f of the picture
 * (a fraction of p) at the middle of the box, as near as the picture's edges allow. A picture larger than the box
 * ("cover") never leaves an edge of the box uncovered; a smaller one ("contain") stays whole inside it. The middle of
 * the picture, the default, is placed exactly as before: half of what is left over on each side.
 */
const placeAlong = (p: number, B: number, f: number): number => {
  if (f === 0.5 || p === B) return (B - p) / 2;
  return Math.min(Math.max(0, B - p), Math.max(Math.min(0, B - p), B / 2 - f * p));
};

/**
 * Where a picture of w x h pixels lies in a box of W x H under fit and focus: scaled to cover the box or to fit inside
 * it (CSS object-fit), then moved so that the point focus of the picture (types.ts Focus) is at the middle of the box,
 * clamped at the picture's edges.
 */
export const fitRect = (w: number, h: number, W: number, H: number, fit: 'cover' | 'contain', focus: Focus = [0.5, 0.5]): Rect => {
  const s = fit === 'cover' ? Math.max(W / w, H / h) : Math.min(W / w, H / h);
  const pw = w * s, ph = h * s;
  return [placeAlong(pw, W, focus[0]), placeAlong(ph, H, focus[1]), pw, ph];
};

/**
 * The CSS object-position, as fractions of the room left over on each side, that draws a picture of w x h in a box of
 * W x H where fitRect puts it (the page writes it as percentages). A side with no room left over takes 0.5.
 */
export const objectPosition = (w: number, h: number, W: number, H: number, fit: 'cover' | 'contain', focus: Focus): [number, number] => {
  const [x, y, pw, ph] = fitRect(w, h, W, H, fit, focus);
  const along = (offset: number, B: number, p: number): number => (Math.abs(B - p) < 1e-9 ? 0.5 : offset / (B - p));
  return [along(x, W, pw), along(y, H, ph)];
};

/** The share of a picture's width and height a cover crop keeps in a box, and how much it cuts on each side (fractions of the picture). */
export const coverCut = (w: number, h: number, W: number, H: number, focus: Focus = [0.5, 0.5]): { kept: [number, number]; left: number; right: number; top: number; bottom: number } => {
  const [x, y, pw, ph] = fitRect(w, h, W, H, 'cover', focus);
  const left = Math.max(0, -x / pw), top = Math.max(0, -y / ph), keptX = W / pw, keptY = H / ph;
  return { kept: [keptX, keptY], left, right: 1 - keptX - left, top, bottom: 1 - keptY - top };
};

/**
 * The clock of the overlay of segment k at frame n, or undefined when its base is not a picture or footage. size: the
 * picture's own size, which the page reads from the decoded picture of a picture base; footage brings its own (resolve
 * writes it), and the canvas stands in when neither is known.
 */
export const footageClock = (r: Resolved, k: number, n: number, size?: { width: number; height: number }): FootageClock | undefined => {
  const base = r.segments[k]?.base;
  if (!base || (base.kind !== 'video' && base.kind !== 'image')) return undefined;
  const W = r.canvas.width, H = r.canvas.height;
  const f = base.kind === 'video' ? r.footage?.[base.play.material] : undefined;
  const w = f?.width ?? size?.width ?? W, h = f?.height ?? size?.height ?? H;
  const [x, y, pw, ph] = fitRect(w, h, W, H, base.fit, base.focus);
  // The camera scales the picture's element round the canvas' centre and moves it (page/apply.ts transformCss).
  const cam = cameraAt(r, k, n);
  const box: Rect = [W / 2 + (x - W / 2) * cam.scale + cam.translate[0] * W, H / 2 + (y - H / 2) * cam.scale + cam.translate[1] * H, pw * cam.scale, ph * cam.scale];
  if (base.kind === 'image' || !f) return { frame: 0, position: 0, fps: r.canvas.fps, frames: 1, box };
  const position = sourcePosition(base.play, f, r.canvas.fps, n);
  const frame = base.play.resample === 'interpolate' ? Math.round(position) : sourceFrame(base.play, f, r.canvas.fps, n);
  return { frame, position, fps: f.fps, frames: f.frames, box };
};

/** What is shown in a window: the box on the canvas, how the picture fills it, its file and its play (a clip). */
export interface Window {
  id: string;
  /** The index of the segment when the window is a segment's base (its box is then the whole canvas). */
  segment?: number;
  box: Box;
  /** The moves of an item's window (ResolvedItem.moves): box is then where it starts, and windowBox where it is on a frame. */
  moves?: ResolvedWindowMove[];
  fit: 'cover' | 'contain';
  focus?: Focus;
  src: string;
  play?: ResolvedPlay;
  start: number;
  end: number;
}

/** Where a window is on the canvas on frame n: its box, or the box its moves give that frame (presets/window.ts). */
export const windowBox = (w: Pick<Window, 'box' | 'moves'>, n: number): Box => boxAt(w, n);

/** The window of a video or image track, or of the picture or footage base of a segment, by id; undefined when there is none. */
export const windowOf = (r: Resolved, id: string): Window | undefined => {
  const item = r.items.find((it) => it.id === id && (it.type === 'video' || it.type === 'image'));
  if (item) {
    const src = item.play ? r.footage?.[item.play.material]?.src : item.src;
    return src ? { id, box: item.box, ...(item.moves?.length ? { moves: item.moves } : {}), fit: item.fit ?? 'contain', ...(item.focus ? { focus: item.focus } : {}), src, ...(item.play ? { play: item.play } : {}), start: item.start, end: item.end } : undefined;
  }
  const seg = r.segments.find((s) => s.id === id);
  const b = seg?.base;
  if (!seg || !b || (b.kind !== 'video' && b.kind !== 'image')) return undefined;
  const src = b.kind === 'video' ? r.footage?.[b.play.material]?.src : b.src;
  return src ? { id, segment: seg.index, box: [0, 0, 1, 1], fit: b.fit, ...(b.focus ? { focus: b.focus } : {}), src, ...(b.kind === 'video' ? { play: b.play } : {}), start: seg.start, end: seg.end } : undefined;
};

/** Every window of a timeline: its video and image tracks, then its segments with a picture or footage base. */
export const windowsOf = (r: Resolved): Window[] =>
  [...r.items.map((it) => it.id), ...r.segments.map((s) => s.id)].flatMap((id) => windowOf(r, id) ?? []);
