/**
 * The soft shading a video model puts on a page that was meant to be flat: darker corners, a wash of light from one
 * side. It is smooth, so a surface of the third degree describes it: fitted in every frame to what looks like the page
 * (its hue, whatever its brightness), without what stands on it. Dividing by that surface gives an even page, as a
 * photographer evens a backdrop; the shadow under a thing is no part of the surface and stays. Hard light (a cone, a
 * horizon) is not smooth and is left in what remains: the caller refuses it. Pure, on small frames.
 */
import type { Rgb } from './flat-ground';

const TERMS = 10;
/** How far a pixel's hue may lie from the page's (largest channel difference at equal brightness, share of 1). */
const HUE = 0.035;
/** The page may be this much darker or lighter than asked for. */
const DARKEST = 0.62, LIGHTEST = 1.12;
/** Levels of 255 from the surface that still count as the page, pass by pass. */
const PASSES = [28, 16, 10, 8] as const;
/** The page must show on this share of a frame, else the frame takes the surface of the nearest one that shows it. */
const SHOWN = 0.12;
/** Frames on each side that a surface is averaged with. */
const STEADY = 4;
/** Levels of 255 from the page, after it is evened out, that make a pixel part of the subject. */
const STANDS_OFF = 24;

const basis = (x: number, y: number): number[] => [1, x, y, x * x, x * y, y * y, x * x * x, x * x * y, x * y * y, y * y * y];

/** Gaussian elimination with a small ridge: the normal equations of the fit. */
const solve = (a: number[][], b: number[]): number[] => {
  const n = b.length, m = a.map((row, i) => [...row.map((v, j) => (i === j ? v * 1.0001 + 1e-6 : v)), b[i] as number]);
  for (let i = 0; i < n; i++) {
    const p = m.slice(i).reduce((best, row, k) => (Math.abs(row[i] as number) > Math.abs((m[best] as number[])[i] as number) ? i + k : best), i);
    [m[i], m[p]] = [m[p] as number[], m[i] as number[]];
    const top = m[i] as number[];
    for (let k = i + 1; k < n; k++) {
      const row = m[k] as number[], f = (row[i] as number) / (top[i] as number);
      for (let j = i; j <= n; j++) row[j] = (row[j] as number) - f * (top[j] as number);
    }
  }
  const out = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    const row = m[i] as number[];
    out[i] = ((row[n] as number) - row.slice(i + 1, n).reduce((s, v, j) => s + v * (out[i + 1 + j] as number), 0)) / (row[i] as number);
  }
  return out;
};

/** Brightness over the page's, and whether the hue is the page's. */
const pageLike = (r: number, g: number, b: number, page: Rgb): { level: number; like: boolean } => {
  const rel = [r / page[0], g / page[1], b / page[2]] as const, level = (rel[0] + rel[1] + rel[2]) / 3;
  const off = Math.max(...rel.map((v) => Math.abs(v - level))) / Math.max(level, 0.01);
  return { level, like: off <= HUE && level >= DARKEST && level <= LIGHTEST };
};

export interface Evening {
  /** Per frame: the surface's brightness over the page's, one value a pixel. */
  levels: Float32Array[];
  /** What is left of the shading on the page (levels of 255, nine tenths of it, the worst tenth of the frames set aside). */
  left: number;
  /** The share of the frames that stands off the surface: the subject and its shadows. */
  subject: number;
}

const nearest = <T>(xs: readonly (T | undefined)[], i: number): T | undefined => {
  for (let d = 0; d < xs.length; d++) { const x = xs[i - d] ?? xs[i + d]; if (x !== undefined) return x; }
  return undefined;
};

const quantile = (xs: number[], q: number): number => xs.sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(xs.length * q))] ?? 0;

/** The surface of every frame (RGB, 3 bytes a pixel); page: its hue at the brightness asked for. undefined when the page is never seen. */
export const evenGround = (frames: readonly Uint8Array[], width: number, height: number, page: Rgb): Evening | undefined => {
  const n = width * height;
  const at = Array.from({ length: n }, (_, i) => basis(((i % width) / (width - 1)) * 2 - 1, (Math.floor(i / width) / (height - 1)) * 2 - 1));
  const valueAt = (c: readonly number[], i: number): number => (at[i] as number[]).reduce((s, v, k) => s + v * (c[k] as number), 0);
  const fits = frames.map((f) => {
    const seen: [number, number][] = [];
    for (let i = 0; i < n; i++) { const p = pageLike(f[i * 3] as number, f[i * 3 + 1] as number, f[i * 3 + 2] as number, page); if (p.like) seen.push([i, p.level]); }
    if (seen.length < n * SHOWN) return undefined;
    const middle = quantile(seen.map((s) => s[1]), 0.5);
    let c: number[] = [middle, ...new Array<number>(TERMS - 1).fill(0)], kept = seen;
    for (const within of PASSES) {
      const near = seen.filter(([i, v]) => Math.abs(v - valueAt(c, i)) * 255 <= within);
      if (near.length < n * SHOWN) break;
      kept = near;
      const a = Array.from({ length: TERMS }, () => new Array<number>(TERMS).fill(0)), b = new Array<number>(TERMS).fill(0);
      for (const [i, v] of kept) { const e = at[i] as number[]; for (let j = 0; j < TERMS; j++) { const ej = e[j] as number, row = a[j] as number[]; b[j] = (b[j] as number) + ej * v; for (let k = 0; k < TERMS; k++) row[k] = (row[k] as number) + ej * (e[k] as number); } }
      c = solve(a, b);
    }
    // Under the subject the surface is a guess: it stays between the brightnesses the page was seen at.
    const levels = kept.map((k) => k[1]);
    return { c, low: quantile(levels, 0.02), high: quantile(levels, 0.98), left: quantile(seen.map(([i, v]) => Math.abs(v / valueAt(c, i) - 1) * 255), 0.8) };
  });
  if (!fits.some(Boolean)) return undefined;
  const held = fits.map((_f, i) => { const f = nearest(fits, i) as { c: number[]; low: number; high: number }; return [...f.c, f.low, f.high]; });
  const steady = held.map((_c, i) => { const near = held.slice(Math.max(0, i - STEADY), i + STEADY + 1); return Array.from({ length: TERMS + 2 }, (_, k) => near.reduce((s, c) => s + (c[k] as number), 0) / near.length); });
  const levels = steady.map((c) => Float32Array.from({ length: n }, (_, i) => { const v = Math.min(c[TERMS + 1] as number, Math.max(c[TERMS] as number, valueAt(c, i))); return v; }));
  let off = 0;
  frames.forEach((f, k) => { const l = levels[k] as Float32Array; for (let i = 0; i < n; i++) if (page.some((v, c) => Math.abs((f[i * 3 + c] as number) / (l[i] as number) - v) > STANDS_OFF)) off++; });
  return { levels, left: quantile(fits.flatMap((f) => (f ? [f.left] : [])), 0.9), subject: off / Math.max(1, frames.length * n) };
};
