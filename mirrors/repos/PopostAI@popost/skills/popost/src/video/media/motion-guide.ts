/**
 * A motion guide: a span of a reference video with who is in it taken out. Words and key frames cannot carry a dance
 * or a run of gestures, and the reference itself, sent to a video model, brings its creator's face along whatever cast
 * picture is sent beside it. So the span is redrawn as a few flat greys: a wide median takes out what is small (eyes,
 * mouth, letters, prints) and keeps what is large (arms, hands near the lens, hair, clothes), and the levels take out
 * the shading a face could still be read from. What is left is where every large shape is on every frame.
 *
 * The receipt beside the file (its hash) is what lets a request with a new cast name it in "videos": a clip without
 * one is taken for the reference itself and refused (generate/index.ts).
 */
import { sha256, sha256File } from '../../core/util';
import type { Runtime } from '../../runtime';
import { error } from '../project/check-common';
import { pl } from '../prompt-lang';
import type { Problem } from '../types';
import { probe, runFfmpegOk } from './ffmpeg';

/** What the integrated models take as a reference clip: its seconds, and its least picture (pixels). */
export const GUIDE_SECONDS = { least: 2, most: 15 } as const;
const LEAST_PIXELS = 409_600;
/** The short side the shapes are drawn at, the median's radius there, the grey levels, and the frames a second. */
const DRAWN = { side: 360, radius: 8, levels: 6, fps: 24 } as const;

export interface MotionGuide { version: 1; kind: 'motion-guide'; sha256: string; source: string; from: number; to: number; width: number; height: number }

export const guideReceipt = (file: string): string => file + '.guide.json';

const even = (v: number): number => 2 * Math.ceil(v / 2);

/** The size a guide is drawn at and the size it is written at: the source's shape, never under what a model takes. */
export const guideSizes = (width: number, height: number): { drawn: [number, number]; out: [number, number] } => {
  const small = DRAWN.side / Math.min(width, height), large = Math.sqrt(LEAST_PIXELS / (width * height));
  return { drawn: [even(width * small), even(height * small)], out: [even(width * large), even(height * large)] };
};

/** Chroma (distance from neutral, of 255) from which a pixel has a colour of its own: skin and leaves do, lettering, greys and a cream page do not. */
const COLOURED = 9;

/**
 * page: only what has a colour of its own (a hand, a plant) is drawn, on this colour. For a designed shot: its
 * lettering and shapes are the scene's to draw, and a clip made after a guide that shows them would copy them.
 */
export const guideFilter = (width: number, height: number, page?: readonly [number, number, number]): string => {
  const { drawn, out } = guideSizes(width, height), step = Math.floor(256 / DRAWN.levels);
  if (page) {
    const [r, g, b] = page, y = Math.round(16 + 0.183 * r + 0.614 * g + 0.062 * b), cb = Math.round(128 - 0.101 * r - 0.339 * g + 0.439 * b), cr = Math.round(128 + 0.439 * r - 0.399 * g - 0.04 * b);
    const own = "if(gt(hypot(cb(X,Y)-128,cr(X,Y)-128)," + COLOURED + ")";
    return ['fps=' + DRAWN.fps, 'scale=' + drawn.join(':') + ':out_color_matrix=bt709:out_range=tv', 'format=yuv444p', 'median=radius=' + DRAWN.radius,
      "geq=lum='" + own + ',floor(lum(X,Y)/' + step + ')*' + step + '+' + Math.floor(step / 2) + ',' + y + ")':cb='" + own + ',128,' + cb + ")':cr='" + own + ',128,' + cr + ")'",
      'scale=' + out.join(':') + ':flags=bilinear', 'setsar=1', 'format=yuv420p'].join(',');
  }
  return ['fps=' + DRAWN.fps, 'scale=' + drawn.join(':'), 'format=gray', 'median=radius=' + DRAWN.radius,
    "lutyuv=y='min(floor(val/" + step + ')*' + step + '+' + Math.floor(step / 2) + ",255)'", 'scale=' + out.join(':') + ':flags=bilinear', 'setsar=1', 'format=yuv420p'].join(',');
};

/** Draws the guide of from .. to (seconds) of a video, without its sound, and writes its receipt beside it. */
export const makeMotionGuide = async (rt: Runtime, o: { video: string; out: string; from?: number; to?: number; page?: readonly [number, number, number] }): Promise<MotionGuide> => {
  const p = await probe(rt, o.video);
  const from = o.from ?? 0, to = Math.min(o.to ?? p.duration, p.duration), seconds = to - from;
  if (!(from >= 0 && seconds >= GUIDE_SECONDS.least - 0.01 && seconds <= GUIDE_SECONDS.most + 0.01))
    throw new RangeError('A motion guide covers ' + GUIDE_SECONDS.least + ' to ' + GUIDE_SECONDS.most + ' s of the video (' + p.duration.toFixed(2) + ' s long); ' + from + ' to ' + to.toFixed(2) + ' is ' + seconds.toFixed(2) + ' s. Name the span of one generated clip with --from and --to.');
  await rt.fs.mkdir(rt.path.dirname(o.out));
  await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-ss', String(from), '-i', o.video, '-t', String(Math.min(seconds, GUIDE_SECONDS.most)), '-map', '0:v:0', '-an', '-map_metadata', '-1', '-vf', guideFilter(p.width, p.height, o.page), ...(o.page ? ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv'] : []), '-c:v', 'libx264', '-crf', '18', '-movflags', '+faststart', o.out]);
  const [width, height] = guideSizes(p.width, p.height).out;
  const guide: MotionGuide = { version: 1, kind: 'motion-guide', sha256: await sha256File(rt, o.out), source: await sha256File(rt, o.video), from, to, width, height };
  await rt.fs.writeFile(guideReceipt(o.out), JSON.stringify(guide, null, 2));
  return guide;
};

/** The files of a list of paths (relative to dir) that are of this kind as they were written: a receipt with the file's own hash. */
export const receiptedAmong = async (rt: Runtime, dir: string, files: readonly unknown[], kind: string): Promise<Set<string>> => {
  const out = new Set<string>();
  for (const f of new Set(files)) {
    if (typeof f !== 'string') continue;
    const file = rt.path.resolve(dir, f);
    const receipt = await rt.fs.readText(guideReceipt(file)).then((t) => JSON.parse(t) as { kind?: unknown; sha256?: unknown } | null, () => undefined);
    if (receipt?.kind !== kind || typeof receipt.sha256 !== 'string') continue;
    if ((await rt.fs.readFile(file).then(sha256, () => undefined)) === receipt.sha256) out.add(f);
  }
  return out;
};

/** The motion guides among them. */
export const guidesAmong = (rt: Runtime, dir: string, files: readonly unknown[]): Promise<Set<string>> => receiptedAmong(rt, dir, files, 'motion-guide');

/** What the model is told of the guide that is its nth reference clip: what to take from it, and what never to. */
export const guideSentence = (n: number): string => pl(
  '@video' + n + ' is a motion guide only: a flat grey drawing of a performance. Follow it for every body and hand movement, their order and timing, the distance to the camera and the moments of change. Take nothing else from it: its greys are not clothes, so never copy a collar, a sleeve, a cut or a mark they suggest. The result is a normal, sharp, full-colour picture, and who is in it, what they wear at each moment and the place are those described here.',
  '@video' + n + ' 只是动作参考：一段表演的灰色平涂画面。身体和手部的每个动作、先后和时间点、与镜头的距离、变化发生的时刻都按它来。除此之外不要从中取任何内容：灰色块不是服装，不要照着它画衣领、袖子、版型或标记。成片是正常、清晰的彩色画面，人物、每个时刻穿的服装和场景都以这里的描述为准。');

/** A request with the sentence of each guide among its reference clips; the same object when it has none. */
export const withGuides = <R extends { prompt: string; videos?: string[] }>(r: R, guides: ReadonlySet<string>): R => {
  const said = (r.videos ?? []).flatMap((v, i) => (guides.has(v) ? [guideSentence(i + 1)] : []));
  return said.length ? { ...r, prompt: [r.prompt, ...said].join(' ') } : r;
};

/**
 * A clip that follows a guide and is ordered silent for the reference's own music: that music is refused under an AI
 * clip when the video is filled, after the clip is paid for, and the dance is delivered without a sound. plan: what
 * the project's music plan says (music/provenance.ts).
 */
export const guideSoundProblems = (r: { sound?: unknown; videos?: unknown }, at: string, guides: ReadonlySet<string>, plan: string | undefined): Problem[] =>
  plan === 'reference' && r.sound === 'silent' && Array.isArray(r.videos) && r.videos.some((v) => guides.has(v as string))
    ? [error(at + '.sound', 'This clip is ordered silent for the reference\'s own music, and that music cannot go under an AI clip: the video would have no sound.',
      'Let the clip make its music: leave "sound" out, say in "prompt" that nobody speaks and what the music is (kind, instruments, tempo, the second it drops), and record it with popost video music plan --project <dir> --native-clips. A music file of the user\'s goes in with popost video music own.')]
    : [];
