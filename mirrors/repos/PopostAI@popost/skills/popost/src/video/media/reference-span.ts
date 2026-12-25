/**
 * A span of a reference as it is, for a clip that re-makes it: drawn lettering that a living thing works on (a hand
 * that pulls a stroke, rolls a word up). Made apart, a clip of the hand and lettering in code never touch: the model
 * decides where the hand goes, and the drawing runs after it. A model that sees both re-makes both in one piece.
 *
 * Two things are taken out. The sound, because a model that hears the reference speaks its words again, whatever lines
 * the request has. And small lettering (wipe), because a model misspells it: code writes the new line over the clip.
 * The strokes, and nothing else in the box, are filled from the rim of the box, on the page as on skin: a rest of them,
 * however faint, is drawn again by the model. A stroke wider than small lettering has stays.
 */
import { sha256File } from '../../core/util';
import type { Runtime } from '../../runtime';
import { pl } from '../prompt-lang';
import type { Box } from '../types';
import { decodeFrames } from './decode';
import { probe, runFfmpegOk } from './ffmpeg';
import { GUIDE_SECONDS, guideReceipt, receiptedAmong } from './motion-guide';

/** Pixels of a picture the models take in a reference clip. */
const PIXELS = { least: 409_600, most: 921_600 } as const;
const FPS = { least: 24, most: 30 } as const;
/** How far strokes are closed over: this share of the box's height, in pixels, within these limits. */
const REACH = { share: 0.2, least: 3, most: 12 } as const;
/** Levels of 255 from which a thin line is lettering, and not a crease of the skin. */
const INK = 22;
/** Pixels around a stroke that go with it: its soft rim, and the gap to the next one. */
const GAPS = 6;
const LOOK = { width: 360, frames: 8 } as const;

/** A box to take small lettering out of; from, to: only between these seconds of the reference. */
export interface Wipe { box: Box; from?: number; to?: number }

export interface ReferenceSpan { version: 1; kind: 'reference-span'; sha256: string; source: string; from: number; to: number; width: number; height: number; wiped: Wipe[] }

const even = (v: number): number => 2 * Math.round(v / 2);

export const spanSize = (width: number, height: number): [number, number] => {
  const pixels = width * height, to = Math.min(PIXELS.most, Math.max(PIXELS.least * 1.01, pixels)), k = Math.sqrt(to / pixels);
  return [even(width * k), even(height * k)];
};

/** Whether the lettering in a box is darker than what it stands on: against the rim of the box above and below it, column by column (the page here, a hand there). */
export const darkOnLight = (frames: readonly Uint8Array[], width: number, height: number, box: Box): boolean => {
  const x0 = Math.floor(box[0] * width), y0 = Math.floor(box[1] * height), x1 = Math.min(width, Math.ceil((box[0] + box[2]) * width)), y1 = Math.min(height, Math.ceil((box[1] + box[3]) * height));
  let dark = 0, light = 0;
  for (const f of frames) for (let x = x0; x < x1; x++) {
    const ground = ((f[y0 * width + x] as number) + (f[(y1 - 1) * width + x] as number)) / 2;
    for (let y = y0; y < y1; y++) { const d = (f[y * width + x] as number) - ground; if (d < 0) dark -= d; else light += d; }
  }
  return dark >= light;
};

/** The filter graph from [0:v] to [v]: the size, then in each box the thin strokes (dark ones closed over, light ones opened). from: the second of the reference the span starts at. */
export const spanFilter = (size: readonly [number, number], fps: number, wipes: readonly (Wipe & { dark: boolean })[], from = 0): string => {
  const [w, h] = size;
  const steps = wipes.map(({ box, dark, ...when }, i) => {
    // One pixel of the frame stays around the box: the fill is drawn from there.
    const x = Math.max(2, even(box[0] * w)), y = Math.max(2, even(box[1] * h)), bw = Math.min(w - x - 2, Math.max(4, even(box[2] * w))), bh = Math.min(h - y - 2, Math.max(4, even(box[3] * h)));
    const n = Math.min(REACH.most, Math.max(REACH.least, Math.round(bh * REACH.share)));
    const [first, second] = dark ? ['dilation', 'erosion'] : ['erosion', 'dilation'];
    const times = (name: string, count: number): string => Array.from({ length: count }, () => name).join(',');
    const during = when.from === undefined && when.to === undefined ? '' : ":enable='between(t," + Math.max(0, (when.from ?? 0) - from).toFixed(3) + ',' + (when.to === undefined ? 99 : Math.max(0, when.to - from)).toFixed(3) + ")'";
    const l = (name: string): string => '[' + name + i + ']', cut = 'crop=' + [bw, bh, x, y].join(':') + ',format=yuv444p';
    return [
      '[p' + i + ']split=3' + l('a') + l('b') + l('e'), l('b') + cut + ',split' + l('o') + l('m'),
      // The strokes: where closing the box over changes its brightness, and the gaps between them. One mask for all three planes.
      l('m') + 'extractplanes=y,split' + l('m0') + l('m1'), l('m0') + times(first as string, n) + ',' + times(second as string, n) + l('c'),
      l('c') + l('m1') + "blend=all_mode=difference,lut=c0='if(gt(val," + INK + "),255,0)'," + times('dilation', GAPS) + ',mergeplanes=0x000000:yuv444p' + l('k'),
      // What goes there: the box drawn across from its rim. Between dense strokes there is no clean page to take.
      l('e') + 'delogo=x=' + x + ':y=' + y + ':w=' + bw + ':h=' + bh + ',' + cut + l('s'),
      l('o') + l('s') + l('k') + 'maskedmerge,format=yuv420p' + l('d'), l('a') + l('d') + 'overlay=' + x + ':' + y + during + '[p' + (i + 1) + ']',
    ].join(';');
  });
  return ['[0:v]fps=' + fps + ',scale=' + w + ':' + h + ':flags=lanczos,setsar=1,format=yuv420p[p0]', ...steps, '[p' + wipes.length + ']null[v]'].join(';');
};

/** Writes from .. to (seconds) of a video without its sound, the lettering in each wipe box taken out, and its receipt. */
export const cutReferenceSpan = async (rt: Runtime, o: { video: string; out: string; from?: number; to?: number; wipe?: readonly Wipe[] }): Promise<ReferenceSpan> => {
  const p = await probe(rt, o.video), from = o.from ?? 0, to = Math.min(o.to ?? p.duration, p.duration), seconds = to - from;
  if (!(from >= 0 && seconds >= GUIDE_SECONDS.least - 0.01 && seconds <= GUIDE_SECONDS.most + 0.01))
    throw new RangeError('A span is ' + GUIDE_SECONDS.least + ' to ' + GUIDE_SECONDS.most + ' s of the video (' + p.duration.toFixed(2) + ' s long); ' + from + ' to ' + to.toFixed(2) + ' is ' + seconds.toFixed(2) + ' s. Name the span of one generated clip with --from and --to.');
  const size = spanSize(p.width, p.height), wipe = [...(o.wipe ?? [])], fps = Math.min(FPS.most, Math.max(FPS.least, p.fps));
  await rt.fs.mkdir(rt.path.dirname(o.out));
  const cut = async (wipes: readonly (Wipe & { dark: boolean })[]): Promise<void> => {
    await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-ss', String(from), '-i', o.video, '-t', String(Math.min(seconds, GUIDE_SECONDS.most)), '-filter_complex', spanFilter(size, fps, wipes, from), '-map', '[v]', '-an', '-map_metadata', '-1',
      '-c:v', 'libx264', '-crf', '14', '-preset', 'medium', '-movflags', '+faststart', o.out]);
  };
  await cut([]);
  if (wipe.length) {
    const seen = await decodeFrames(rt, o.out, { width: LOOK.width, every: Math.max(1, Math.floor((seconds * fps) / LOOK.frames)), gray: true });
    await cut(wipe.map((x) => ({ ...x, dark: darkOnLight(seen.frames, seen.width, seen.height, x.box) })));
  }
  const span: ReferenceSpan = { version: 1, kind: 'reference-span', sha256: await sha256File(rt, o.out), source: await sha256File(rt, o.video), from, to, width: size[0], height: size[1], wiped: wipe };
  await rt.fs.writeFile(guideReceipt(o.out), JSON.stringify(span, null, 2));
  return span;
};

/** The files of a list of paths (relative to dir) that are spans as they were cut. */
export const spansAmong = (rt: Runtime, dir: string, files: readonly unknown[]): Promise<Set<string>> => receiptedAmong(rt, dir, files, 'reference-span');

/** What the model is told of the span that is its nth reference clip. */
export const spanSentence = (n: number): string => pl(
  'Re-make @video' + n + ' in one piece: the same framing and cuts, the same order and timing, where each hand comes in, what it touches and how the drawn lettering answers it. Lettering stays attached to the fingers that hold it. Change only what is described here, and add no other words.',
  '照着 @video' + n + ' 整体重做：镜头和剪切点、动作的先后和时间点、每只手从哪里进来、碰到哪里、画出来的字怎么跟着变，都按它来。被手拿住的笔画始终和手指连在一起。只改这里写明的内容，不要加别的文字。');

/** A request with the sentence of each span among its reference clips; the same object when it has none. */
export const withSpans = <R extends { prompt: string; videos?: string[] }>(r: R, spans: ReadonlySet<string>): R => {
  const said = (r.videos ?? []).flatMap((v, i) => (spans.has(v) ? [spanSentence(i + 1)] : []));
  return said.length ? { ...r, prompt: [r.prompt, ...said].join(' ') } : r;
};
