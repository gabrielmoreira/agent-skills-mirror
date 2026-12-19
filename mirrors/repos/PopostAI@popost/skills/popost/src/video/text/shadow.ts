/**
 * A shadow under outlined caption letters, read where it can be seen: over a light picture. A dark shadow behind a
 * dark outline vanishes over dark footage, and most caption lines sit over dark footage, so a test that pools every
 * line (letters.ts, shadowBeyond) hears mostly noise. Here only the lines with a light picture around them count, and
 * the fill's colour is not needed (white letters over a white page have the page's colour):
 * - along every row and column of a line's box, the outline's cores are the steps much darker than the picture, and
 *   each has a soft tail on either side: the steps that keep growing lighter until the picture. A sharp outline's tails
 *   are short and alike on both sides; a shadow cast down or to the right lengthens the tails on that side of the
 *   cores at the letters' far edges. Longer tails on one side, in the mean and in the share of long ones, give the
 *   shadow's direction, and how much longer its offset and softness;
 * - a soft glow with no offset lengthens both sides alike and is not told from a thicker outline (the style drawn for
 *   an outline has a soft shadow of its own).
 * Without enough light lines the answer is undefined: not seen is not the same as absent.
 */
import { clamp, labMedian, median, r2, type Frame, type Lab, type Rect } from './frame';

/** The picture at least this light (Lab L) shows a dark shadow. */
const LIGHT = 60;
/** A step this much darker than the picture is still in the dark around an outline. */
const DARK = 8;
/** An outline's core is at least this much darker than the picture. */
const CORE = 24;
/**
 * Mean tails this many pixels apart: a shadow cast that way. Measured on drawn lines (tests/video/read-caption-shadow):
 * sharp outlines differ by 0.2 at most, glows with no offset by 0.3 at most, a shadow offset 2 or 3 pixels by 0.3 to 0.9.
 */
const REACH = 0.25;
/** Pixels of offset per pixel of difference of the mean tails (a shadow offset 3 pixels lengthens them by about 0.6). */
const CAST = 5;
/** Outline cores per axis, and light lines, needed to say anything. */
const MIN_CORES = 60;
const MIN_LINES = 2;

/** What was read: offsets and softness as shares of the font size, as a TextStyle's shadow takes them; confidence from the light lines it was seen on (four or more: 1). */
export interface ShadowReading { x: number; y: number; blur: number; confidence: number; lines: number }

/** The soft tails on the two sides of the outline cores along one axis (before: up or left; after: down or right). */
export interface AxisTails { before: number[]; after: number[]; lines: number }

const lightness = (f: Frame, x: number, y: number): number => f.lab[3 * (y * f.w + x)] ?? 0;

/**
 * Along one scan line (a row or a column of the line's box), the outline cores: steps darker than the picture by CORE
 * or more, darker than their neighbours. From each, the soft tail on each side: steps while it keeps growing lighter
 * and is still DARK darker than the picture. A sharp outline has short tails on both sides (its blurred edge, or the
 * fill); a shadow adds a long one on the side it is cast to.
 */
const scan = (ls: number[], bg: number, into: AxisTails): void => {
  const tail = (from: number, step: number): number => {
    let n = 0;
    for (let t = from + step; t >= 0 && t < ls.length; t += step) {
      const v = ls[t] ?? 0, prev = ls[t - step] ?? 0;
      if (v >= bg - DARK || v <= prev + 0.5) break;
      n++;
    }
    return n;
  };
  for (let t = 1; t + 1 < ls.length; t++) {
    const v = ls[t] ?? 0;
    if (v > bg - CORE || v > (ls[t - 1] ?? 0) || v > (ls[t + 1] ?? 0)) continue;
    into.before.push(tail(t, -1));
    into.after.push(tail(t, 1));
  }
};

/** The lines with a light picture around them (the median lightness of the picture just around the line's box). */
const lightLines = (around: Lab[][]): number[] => around.flatMap((px, k) => (px.length && labMedian(px)[0] >= LIGHT ? [k] : []));

/** What the outline cores showed over light pictures: their tails across rows (x) and columns (y), and the boxes' median height. */
export interface ShadowSides { x: AxisTails; y: AxisTails; height: number; light: number }

/** The tails of the outline cores in the boxes of the lines with a light picture around them. */
export const shadowSides = (frames: Frame[], boxes: Rect[], around: Lab[][]): ShadowSides => {
  const x: AxisTails = { before: [], after: [], lines: 0 }, y: AxisTails = { before: [], after: [], lines: 0 };
  const light = lightLines(around);
  const heights: number[] = [];
  for (const k of light) {
    const f = frames[k], box = boxes[k];
    if (!f || !box) continue;
    const bg = labMedian(around[k] ?? [])[0], h = box.y1 - box.y0, pad = Math.round(0.3 * h);
    heights.push(h);
    const x0 = Math.max(0, Math.round(box.x0) - pad), x1 = Math.min(f.w, Math.round(box.x1) + pad);
    const y0 = Math.max(0, Math.round(box.y0) - pad), y1 = Math.min(f.h, Math.round(box.y1) + pad);
    const nx = x.before.length, ny = y.before.length;
    for (let r = Math.max(0, Math.round(box.y0)); r < Math.min(f.h, Math.round(box.y1)); r++)
      scan(Array.from({ length: x1 - x0 }, (_v, i) => lightness(f, x0 + i, r)), bg, x);
    for (let c = Math.max(0, Math.round(box.x0)); c < Math.min(f.w, Math.round(box.x1)); c++)
      scan(Array.from({ length: y1 - y0 }, (_v, i) => lightness(f, c, y0 + i)), bg, y);
    if (x.before.length > nx) x.lines++;
    if (y.before.length > ny) y.lines++;
  }
  return { x, y, height: median(heights), light: light.length };
};

const mean = (xs: number[]): number => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

/** How much longer the tails after the cores (down, right) are than those before them (up, left), in pixels; 0 when not told. */
const castAlong = (a: AxisTails): number => {
  if (a.before.length < MIN_CORES || a.lines < MIN_LINES) return 0;
  const d = mean(a.after) - mean(a.before);
  return Math.abs(d) >= REACH ? d : 0;
};

/**
 * A shadow under outlined letters, from the lines' frames, boxes and the picture around each line (pictureAround):
 * its offset and softness as shares of the font size; undefined when none was seen or too few lines had a light
 * picture to tell.
 */
export const shadowOf = (frames: Frame[], boxes: Rect[], around: Lab[][]): ShadowReading | undefined => {
  const r = shadowSides(frames, boxes, around);
  const dx = castAlong(r.x), dy = castAlong(r.y);
  if (!dx && !dy) return undefined;
  // The font is about 0.92 of the reader's box (look.ts, FONT_OF_BOX); a shadow is about twice as soft as its offset.
  const em = Math.max(1, 0.92 * r.height);
  const x = (CAST * dx) / em, y = (CAST * dy) / em;
  const lines = Math.max(r.x.lines, r.y.lines);
  return {
    x: r2(clamp(x, -0.2, 0.2)), y: r2(clamp(y, -0.2, 0.2)), blur: r2(clamp(2 * Math.max(Math.abs(x), Math.abs(y)), 0.04, 0.3)),
    confidence: r2(Math.min(1, lines / (2 * MIN_LINES))), lines,
  };
};
