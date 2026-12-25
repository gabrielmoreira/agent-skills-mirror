/**
 * Generated clips on a flat designed ground. A video model asked for "a plain ground" makes a studio: a horizon, a
 * shadow, a gradient, and lettering drawn over that never sits on one page with the shots beside it. Started from a
 * picture of the empty page it holds the ground flat, only a few levels off its colour and mottled by compression.
 * So there are two halves: the blank picture a clip starts from (blankPicture, the request's "firstFrame"), and the
 * clip's ground set to the page's exact colour (flattenGround): each channel is scaled so that the measured ground
 * meets the colour asked for, then what is left within a few levels of it is replaced by it. The subject is untouched
 * but for that small gain. Soft shading on the page (darker corners, a wash of light) is evened out first
 * (even-ground.ts). A studio with hard light or a horizon is refused: keying it out leaves holes in a hand.
 */
import { sha256File } from '../../core/util';
import type { Runtime } from '../../runtime';
import { materialReceiptFile, readMaterialReceipt } from '../generate/provenance';
import { decodeFrames, readColour } from './decode';
import { evenGround } from './even-ground';
import { probe, runFfmpegOk } from './ffmpeg';

export type Rgb = readonly [number, number, number];

/** How far the rim of a clip may lie from its own middle colour (levels of 255, nine tenths of it), and that colour from the one asked for. */
const FLAT = 12;
const REACH = 48;
/** What may be left of a soft shading after it is evened out (levels of 255); more is hard light, no shading. */
const EVENED = 7;
/** 8-bit gain pictures: this value is a gain of one. */
const ONE = 128;
/** colorkey: what is replaced outright, and the soft edge after it (shares of the largest RGB distance). */
const KEY = { similarity: 0.035, blend: 0.05 } as const;
const LOOK = { width: 64, frames: 12 } as const;

export const parseHex = (typed: string): Rgb | undefined => {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(typed.trim());
  return m ? [parseInt(m[1] as string, 16), parseInt(m[2] as string, 16), parseInt(m[3] as string, 16)] : undefined;
};
export const toHex = (c: Rgb): string => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const ff = (c: Rgb): string => '0x' + toHex(c).slice(1);

const median = (xs: number[]): number => xs.sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? 0;
const distance = (a: Rgb, b: Rgb): number => Math.max(...a.map((v, i) => Math.abs(v - (b[i] as number))));

/** The colour of the rim of some frames and how far nine tenths of the rim lie from it. The subject may cross the rim on a part of it. */
export const rimGround = (frames: readonly Uint8Array[], width: number, height: number): { color: Rgb; spread: number } => {
  const rim: Rgb[] = [];
  for (const f of frames) for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (x > 1 && y > 1 && x < width - 2 && y < height - 2) continue;
    const i = (y * width + x) * 3;
    rim.push([f[i] as number, f[i + 1] as number, f[i + 2] as number]);
  }
  const color = [0, 1, 2].map((c) => median(rim.map((p) => p[c] as number))) as unknown as Rgb;
  const off = rim.map((p) => distance(p, color)).sort((a, b) => a - b);
  // A hand that comes in covers up to a third of the rim: what is flat is judged on the calmer two thirds.
  return { color, spread: off[Math.floor(off.length * 0.65)] ?? 0 };
};

/** The share of a frame that is not the ground, over some frames. */
const subjectShare = (frames: readonly Uint8Array[], ground: Rgb): number => {
  let off = 0, all = 0;
  for (const f of frames) for (let i = 0; i + 2 < f.length; i += 3) { all++; if (distance([f[i] as number, f[i + 1] as number, f[i + 2] as number], ground) > 24) off++; }
  return all ? off / all : 0;
};

export const blankPicture = async (rt: Runtime, out: string, color: Rgb, size: { width: number; height: number }): Promise<void> => {
  await rt.fs.mkdir(rt.path.dirname(out));
  await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=' + ff(color) + ':s=' + size.width + 'x' + size.height + ',format=rgb24', '-frames:v', '1', out]);
};

const RECEIPTS = ['.sound.json', '.speech.json', '.voice.json', '.words.json', '.generation.json', '.mode.json', '.cast.json'] as const;

/** The records of a clip go with its corrected copy: it is the same generated material. */
const carryReceipts = async (rt: Runtime, clip: string, out: string): Promise<void> => {
  const material = await readMaterialReceipt(rt, clip);
  if (material) await rt.fs.writeFile(materialReceiptFile(out), JSON.stringify({ ...material, sha256: await sha256File(rt, out) }, null, 2) + '\n');
  for (const ext of RECEIPTS) {
    const kept = await rt.fs.readFile(clip + ext).catch(() => undefined);
    if (kept) await rt.fs.writeFile(out + ext, kept);
  }
};

/**
 * The clip with its soft shading divided out, as the input of the filter chain: a small gain picture for every frame,
 * enlarged and multiplied in. undefined when what is on the page is no soft shading.
 */
const evening = async (rt: Runtime, clip: string, seen: Rgb, to: Rgb, fps: number, tmp: string): Promise<{ inputs: string[]; left: number; subject: number; tint: Rgb } | undefined> => {
  const d = await decodeFrames(rt, clip, { width: LOOK.width, gray: false });
  // The page as it came may be tinted: its own hue at the brightness asked for, and the way from there to the page's colour.
  const bright = (c: Rgb): number => c[0] + c[1] + c[2], own = seen.map((v) => Math.max(1, (v * bright(to)) / Math.max(1, bright(seen)))) as unknown as Rgb;
  const e = evenGround(d.frames, d.width, d.height, own);
  if (!e || e.left > EVENED) return undefined;
  const gains = new Uint8Array(e.levels.length * d.width * d.height);
  e.levels.forEach((l, f) => l.forEach((v, i) => { gains[f * d.width * d.height + i] = Math.min(255, Math.round(ONE / v)); }));
  await rt.fs.writeFile(tmp, gains);
  return { inputs: ['-f', 'rawvideo', '-pix_fmt', 'gray', '-s', d.width + 'x' + d.height, '-r', String(fps), '-i', tmp], left: Number(e.left.toFixed(1)), subject: e.subject, tint: to.map((v, i) => v / (own[i] as number)) as unknown as Rgb };
};

export interface FlatGround { measured: string; spread: number; /** Levels of soft shading left after it was evened out; only where there was some. */ evened?: number; ground: string; subject: number }

/** Writes a copy of a clip whose flat ground is exactly `to`. Throws RangeError when the ground is not flat, or not near that colour. */
export const flattenGround = async (rt: Runtime, o: { clip: string; out: string; to: Rgb }): Promise<FlatGround> => {
  const p = await probe(rt, o.clip), colour = await readColour(rt, o.clip, p);
  const every = Math.max(1, Math.floor((p.duration * p.fps) / LOOK.frames));
  const look = async (file: string) => decodeFrames(rt, file, { width: LOOK.width, every, gray: false });
  const seen = await look(o.clip);
  const { color, spread } = rimGround(seen.frames, seen.width, seen.height);
  await rt.fs.mkdir(rt.path.dirname(o.out));
  const tmp = o.out + '.gain-' + rt.randomUUID();
  const even = await evening(rt, o.clip, color, o.to, p.fps, tmp);
  if (spread > FLAT && !even) throw new RangeError('The ground of this clip is not flat: around its edge it varies by ' + spread + ' levels of 255 (hard light, a horizon or a shadow), so it cannot be set to one colour. Make the clip again from a picture of the empty page: popost video ground picture, named as "firstFrame" in the request.');
  if (!even && distance(color, o.to) > REACH) throw new RangeError('The ground of this clip is ' + toHex(color) + ', too far from ' + toHex(o.to) + ' to be corrected without changing the colours of what stands on it. Make the clip from a picture of the empty page in that colour (popost video ground picture), or give the page the clip\'s colour.');
  const gain = even ? even.tint : color.map((v, i) => Math.min(1.35, Math.max(0.7, (o.to[i] as number) / Math.max(1, v)))) as unknown as Rgb;
  const chain = '[0:v]scale=in_color_matrix=' + colour.matrix + ':in_range=' + colour.range + ':flags=accurate_rnd+full_chroma_int,format=gbrp,'
    + (even ? 'null[lit];[2:v]scale=' + p.width + ':' + p.height + ':flags=bicubic,format=gbrp[gain];[lit][gain]blend=shortest=1:all_expr=\'min(255,A*B/' + ONE + ')\',' : '')
    + 'colorchannelmixer=rr=' + gain[0].toFixed(4) + ':gg=' + gain[1].toFixed(4) + ':bb=' + gain[2].toFixed(4) + ',format=rgba,colorkey=' + ff(o.to) + ':' + KEY.similarity + ':' + KEY.blend + '[subject];'
    // format=rgb: the default mixes in YUV with another matrix (4 levels off), and planar RGB (gbrp) drops the keyed layer altogether.
    + '[1:v]format=rgba[page];[page][subject]overlay=shortest=1:format=rgb,format=rgb24,scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuv420p[v]';
  await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-i', o.clip, '-f', 'lavfi', '-i', 'color=c=' + ff(o.to) + ':s=' + p.width + 'x' + p.height + ':r=' + p.fps + ',format=rgba', ...(even?.inputs ?? []), '-filter_complex', chain,
    '-map', '[v]', '-map', '0:a?', '-c:a', 'copy', '-c:v', 'libx264', '-crf', '14', '-preset', 'medium', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', o.out]).finally(() => (even ? rt.fs.rm(tmp) : undefined));
  const made = await look(o.out);
  const before = even?.subject ?? subjectShare(seen.frames, color), after = subjectShare(made.frames, o.to);
  if (before > 0.005 && after < before * 0.7) {
    await rt.fs.rm(o.out);
    throw new RangeError('What stands on the ground is too close to its colour to be told from it: the correction would have taken ' + Math.round((1 - after / before) * 100) + '% of it away. Nothing was written; give the page the clip\'s own ground, ' + toHex(color) + '.');
  }
  await carryReceipts(rt, o.clip, o.out);
  return { measured: toHex(color), spread, ...(even ? { evened: even.left } : {}), ground: toHex(rimGround(made.frames, made.width, made.height).color), subject: Number(after.toFixed(3)) };
};
