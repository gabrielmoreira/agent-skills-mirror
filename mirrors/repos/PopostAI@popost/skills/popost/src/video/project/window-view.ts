/**
 * What a window shows of its picture at a frame: where the whole picture lies on the canvas (after its fit, focus and,
 * for a base, its camera), and the part of it the window lets through: the item's box, the canvas for a base, or the
 * opening an overlay leaves over a base (render/openings.ts). Pure; check-window.ts, check-subject.ts and the window
 * sheet share it, so the outline drawn and the numbers said are one.
 */
import type { Box, Resolved } from '../types';
import { fitRect, footageClock, windowBox, type Window } from '../timeline/clock';

type Rect = [number, number, number, number];

/** Where the whole picture (w x h pixels) of a window lies on the canvas at frame n, in CSS pixels. */
export const pictureRect = (r: Resolved, w: Window, n: number, size: { width: number; height: number }): Rect => {
  if (w.segment !== undefined) {
    const clock = footageClock(r, w.segment, n, size);
    if (clock) return clock.box;
  }
  const W = r.canvas.width, H = r.canvas.height;
  // A window that moves is fitted to the box it has on this frame, as the page draws it.
  const box = windowBox(w, n);
  const [x, y, pw, ph] = fitRect(size.width, size.height, box[2] * W, box[3] * H, w.fit, w.focus);
  return [box[0] * W + x, box[1] * H + y, pw, ph];
};

/** The part of the canvas a window lets its picture show through on frame n, in CSS pixels: its box then, within an opening when there is one. */
const frameRect = (r: Resolved, w: Window, n: number, opening?: Box): Rect => {
  const W = r.canvas.width, H = r.canvas.height;
  const own = windowBox(w, n), b = opening ?? own;
  const x0 = Math.max(0, b[0] * W, own[0] * W), y0 = Math.max(0, b[1] * H, own[1] * H);
  const x1 = Math.min(W, (b[0] + b[2]) * W, (own[0] + own[2]) * W), y1 = Math.min(H, (b[1] + b[3]) * H, (own[1] + own[3]) * H);
  return [x0, y0, Math.max(0, x1 - x0), Math.max(0, y1 - y0)];
};

export interface WindowView {
  frame: number;
  /** The part of the picture shown, fractions of its width and height; absent when nothing of it is. */
  kept?: Box;
  /** Where that part is on the canvas, fractions of the canvas. */
  place?: Box;
  /** Where the whole picture lies on the canvas, fractions of the canvas (it reaches past the canvas when cropped). */
  picture: Box;
}

const r4 = (v: number): number => Math.round(v * 1e4) / 1e4;

/** What window w shows of its picture at frame n; opening: the opening of its overlay at that frame (fractions of the canvas). */
export const viewAt = (r: Resolved, w: Window, n: number, size: { width: number; height: number }, opening?: Box): WindowView => {
  const W = r.canvas.width, H = r.canvas.height;
  const pic = pictureRect(r, w, n, size);
  const [fx, fy, fw, fh] = frameRect(r, w, n, opening);
  const x0 = Math.max(pic[0], fx), y0 = Math.max(pic[1], fy), x1 = Math.min(pic[0] + pic[2], fx + fw), y1 = Math.min(pic[1] + pic[3], fy + fh);
  const picture: Box = [r4(pic[0] / W), r4(pic[1] / H), r4(pic[2] / W), r4(pic[3] / H)];
  if (x1 - x0 < 0.5 || y1 - y0 < 0.5) return { frame: n, picture };
  return {
    frame: n, picture,
    kept: [r4((x0 - pic[0]) / pic[2]), r4((y0 - pic[1]) / pic[3]), r4((x1 - x0) / pic[2]), r4((y1 - y0) / pic[3])],
    place: [r4(x0 / W), r4(y0 / H), r4((x1 - x0) / W), r4((y1 - y0) / H)],
  };
};

/** A box of the picture (fractions) where it lies on the canvas at a view (fractions of the canvas). */
export const onCanvas = (v: WindowView, b: Box): Box => [
  r4(v.picture[0] + b[0] * v.picture[2]), r4(v.picture[1] + b[1] * v.picture[3]), r4(b[2] * v.picture[2]), r4(b[3] * v.picture[3]),
];
