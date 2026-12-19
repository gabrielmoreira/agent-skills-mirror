/**
 * Renders a project directory: a video (frames piped from Chrome into one ffmpeg process, audio mixed in the same
 * process), one frame as PNG, or a session that keeps a page open for many frames.
 */
import type { Runtime } from '../../runtime';
import { cpuBudgetOf } from '../host';
import { FfmpegError, runFfmpeg } from '../media/ffmpeg';
import { musicEndingProblems } from '../project/check-sound';
import type { FootageInfo, Problem, Project, Resolved, ResolvedAudio } from '../types';
import { audioSeconds } from '../voice/index';
import { encodeArgs, heardSeconds, type EncodeJob } from './encode';
import { verifyVideo } from './verify';
import { openSession, type ImageFormat, type Session } from './session';
import { JPEG_QUALITY, screenshots } from './shots';
import { renderInChunks, type ChunkedResult } from './chunked';
import { unitsOf, type PictureUnit } from './units';
import { personWindows } from './window-units';
import { sweepFrames } from '../cache/frames';
import { LOOK_MAX_PIXELS } from '../look/sheets';

export { checkLayout } from './layout';

export interface RenderVideoOptions {
  source?: unknown;
  outputFps?: number;
  bitrate?: number;
  audioEnabled?: boolean;
  /** The project directory and the output file, as the user typed them (against rt.cwd). */
  projectDir: string;
  out: string;
  scale?: number;
  /** First frame (default 0) and end frame, exclusive (default: the video's length). */
  from?: number;
  to?: number;
  crf?: number;
  /** Threads of the encoder (and of ffmpeg's inputs); absent: the CPU budget's. See EncodeJob.threads. */
  encoderThreads?: number;
  onProgress?: (frame: number, total: number) => void;
  /**
   * Screenshot format piped to ffmpeg. Default png: measured as fast as JPEG at quality 92 (3.9 vs 3.7 ms per frame at
   * 180x320, 18.2 vs 18.8 at 540x960) and lossless, where the JPEG route lost 39.5 dB / 42.7 dB PSNR against it.
   */
  image?: ImageFormat;
  /**
   * Pages (each its own Chrome) that draw frames side by side. A frame is a pure function of its number, so the
   * video is the same for any count. Default: POPOST_RENDER_PAGES, or by the size of the job (pagesFor).
   */
  pages?: number;
  /** false: a screenshot of every frame, also where the picture does not change (to check the reuse against). */
  reuse?: boolean;
}

export interface RenderVideoResult {
  frames: number; width: number; height: number; fps: number; ms: number;
  /** Pages that drew, and how many frames were a screenshot returned again because the picture had not changed. */
  pages: number;
  reused: number;
  /** What the finished sound lacks, for the answer (warnings): the music ending before the video. Whole renders with sound only. */
  problems: Problem[];
  /**
   * A whole render's chunks (render/chunked.ts), how many were copied from the render before and, when any was, the
   * shots (segment ids) the drawn ones show: the ones a review after a fix opens again.
   */
  chunks?: { total: number; reused: number; drawnShots?: string[] };
  /** A whole render: its shots and transitions with the state of each one's picture (render/units.ts), for the record of reviews, and its windows that show a person. */
  units?: PictureUnit[];
  /** Windows that must say more of what they show (render/window-units.ts): such a render is not delivered. */
  unplaced?: string[];
  /** A whole render: what was removed of the frame cache once the video was written (cache/frames.ts). */
  framesFreedBytes?: number;
}


/** A frame or a range that the video does not have: the caller asked for it, so the message says what it has. */
export class RenderRangeError extends Error {
  override name = 'RenderRangeError';
}

const range = (opts: RenderVideoOptions, frames: number): [number, number] => {
  const from = opts.from ?? 0;
  const to = opts.to ?? frames;
  if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || to > frames || from >= to)
    throw new RenderRangeError('renderVideo: from ' + from + ' / to ' + to + ' is not a range of this video, which has frames 0..' + (frames - 1) + '. Use whole numbers with 0 <= from < to <= ' + frames + '.');
  return [from, to];
};

export const MAX_PAGES = 4;
/** Pixels times frames that are worth one more page: below it, starting another Chrome costs more than it saves. */
const WORK_PER_PAGE = 150e6;

/**
 * How many pages draw a job of this size. Asked for (opts.pages or POPOST_RENDER_PAGES): that many, at most 8 and at
 * most one per frame. Otherwise one page per WORK_PER_PAGE, at most MAX_PAGES and a quarter of the CPU budget (one
 * page below eight processors): a page is a whole Chrome that draws in software, and the encoder needs processors too. Measured on 8 busy cores at
 * 1280x720 with video bases: 52 ms per frame with one page, 34 with two, 40 with four.
 */
export const pagesFor = (rt: Runtime, job: { frames: number; width: number; height: number; pages?: number }): number => {
  const asked = job.pages ?? (Number(rt.env.POPOST_RENDER_PAGES) || undefined);
  if (asked !== undefined) return Math.max(1, Math.min(8, job.frames, Math.floor(asked)));
  const limit = Math.min(MAX_PAGES, Math.max(1, Math.floor(cpuBudgetOf(rt).cpus / 4)));
  return Math.max(1, Math.min(limit, Math.ceil((job.frames * job.width * job.height) / WORK_PER_PAGE)));
};

/**
 * A fade-out is for a sound the video cuts off (music longer than the video): an item whose file ends by itself before
 * the end of what is heard of it loses its fadeOut. A file whose length cannot be read keeps it.
 */
const cutSounds = (rt: Runtime, audio: readonly ResolvedAudio[], frames: number, fps: number): Promise<ResolvedAudio[]> =>
  Promise.all(audio.map(async (a): Promise<ResolvedAudio> => {
    if (!a.fadeOut) return a;
    const length = await audioSeconds(rt, a.src).catch(() => Infinity);
    const left = length - (a.from ? a.from.frame / a.from.fps : 0);
    // The end is written out, so that a render of a part of the video fades at the same place.
    if (left > heardSeconds(a, frames, fps) * (a.speed ?? 1)) return { ...a, end: a.end ?? frames };
    const { fadeOut: _none, ...plain } = a;
    return plain;
  }));

/**
 * A whole render at the project's frame rate and quality is drawn in chunks (render/chunked.ts), so a render after a
 * local fix draws only the shots it changed. A part of the video, another frame rate or a bitrate: one ffmpeg run.
 */
const inChunks = (opts: RenderVideoOptions, frames: number, fps: number): boolean =>
  (opts.from ?? 0) === 0 && (opts.to ?? frames) === frames && opts.bitrate === undefined && (opts.outputFps === undefined || opts.outputFps === fps);

/** Frames from .. to-1 piped from the pages into one ffmpeg run that also mixes the sound. */
const renderOnce = async (rt: Runtime, sessions: Session[], job: EncodeJob, onProgress?: (f: number, t: number) => void): Promise<undefined> => {
  const box: { error?: unknown } = {};
  // At Chrome's priority: the encoder drains the pages (runFfmpeg).
  const result = await runFfmpeg(rt, encodeArgs(job), screenshots(sessions, job.from, job.to, job.image, box, onProgress), undefined, { lowPriority: false });
  if (box.error) throw box.error;
  if (result.code !== 0) throw new FfmpegError('renderVideo: ffmpeg exited with ' + result.code + ': ' + result.stderr.trim().split('\n').slice(-3).join(' | '), result.stderr);
  return undefined;
};

/**
 * The video is written and its pages are closed: the frames extracted for it have done their work and are removed,
 * except the ones a running preview or another render shows. A later render or preview extracts what it needs again.
 */
const dropFrames = async (rt: Runtime, root: string, keys: readonly string[], started: number): Promise<number> =>
  (await sweepFrames(rt, root, { needed: keys, started, drop: true, capBytes: Infinity }).catch(() => undefined))?.freedBytes ?? 0;

export const renderVideo = async (rt: Runtime, opts: RenderVideoOptions): Promise<RenderVideoResult> => {
  const started = rt.now().getTime();
  const done = await drawVideo(rt, opts);
  if (!done.whole) return done.result;
  const framesFreedBytes = await dropFrames(rt, rt.path.resolve(rt.cwd, opts.projectDir), done.footageDirs, started);
  return { ...done.result, ...(framesFreedBytes ? { framesFreedBytes } : {}) };
};

/** whole: every frame of the video was drawn. footageDirs: the frame directories the pages showed. */
const drawVideo = async (rt: Runtime, opts: RenderVideoOptions): Promise<{ result: RenderVideoResult; whole: boolean; footageDirs: string[] }> => {
  const t0 = performance.now();
  const sessionOptions = { scale: opts.scale, source: opts.source, ...(opts.reuse === false ? { reuse: false } : {}) };
  // The first page also fills the project's cache (frames of video materials); the others open once it is there.
  const session = await openSession(rt, opts.projectDir, sessionOptions);
  const sessions = [session];
  const out = rt.path.resolve(rt.cwd, opts.out);
  const partial = out + '.partial' + (rt.path.extname(out) || '.mp4');
  try {
    const r = session.resolved;
    const [from, to] = range(opts, r.frames);
    const pages = pagesFor(rt, { frames: to - from, width: session.width, height: session.height, ...(opts.pages === undefined ? {} : { pages: opts.pages }) });
    for (const s of await Promise.allSettled(Array.from({ length: pages - 1 }, () => openSession(rt, opts.projectDir, sessionOptions)))) {
      if (s.status === 'fulfilled') sessions.push(s.value);
    }
    if (sessions.length < pages) throw new Error('renderVideo: only ' + sessions.length + ' of ' + pages + ' pages could be opened. Render with fewer pages (pages, or POPOST_RENDER_PAGES=1).');
    const image = opts.image ?? 'png';
    await rt.fs.mkdir(rt.path.dirname(out));
    const root = rt.path.resolve(rt.cwd, opts.projectDir);
    const audio = await cutSounds(rt, r.audio.map((a) => ({ ...a, src: rt.path.resolve(root, a.src) })), r.frames, r.canvas.fps);
    const threads = opts.encoderThreads === undefined ? {} : { threads: opts.encoderThreads };
    const chunked: ChunkedResult | undefined = inChunks(opts, r.frames, r.canvas.fps)
      ? await renderInChunks(rt, { sessions, root, image, quality: JPEG_QUALITY, crf: opts.crf ?? 18, audio, audioEnabled: opts.audioEnabled, out: partial, keep: opts.reuse !== false && rt.env.POPOST_VIDEO_CACHE !== 'off', ...threads, ...(opts.onProgress ? { onProgress: opts.onProgress } : {}) })
      : await renderOnce(rt, sessions, { out: partial, fps: r.canvas.fps, from, to, image, crf: opts.crf ?? 18, audio, outputFps: opts.outputFps, bitrate: opts.bitrate, audioEnabled: opts.audioEnabled, ...threads }, opts.onProgress);
    const outputFps = opts.outputFps ?? r.canvas.fps;
    const want = { frames: Math.max(1, Math.round((to - from) / r.canvas.fps * outputFps)), width: session.width, height: session.height, fps: outputFps };
    await verifyVideo(rt, partial, want);
    await rt.fs.rename(partial, out);
    const whole = from === 0 && to === r.frames && opts.audioEnabled !== false;
    // The build's warnings that are about the render itself (the frame cache above its cap), then the sound's.
    const problems = [...session.problems.filter((p) => p.at === '.cache/video'), ...(whole ? await musicEndingProblems(rt, root, session.project, r) : [])];
    // The shots and transitions of a whole render at the project's frame rate, each with its picture's state when the
    // chunks were keyed, and the windows that show a person (render/window-units.ts), each looked at close up.
    const units = from === 0 && to === r.frames && outputFps === r.canvas.fps ? await wholeUnits(rt, root, session.project, r, session.facts, chunked?.keys) : {};
    const result = { ...want, ms: Math.round(performance.now() - t0), pages, reused: sessions.reduce((n, s) => n + s.counts().reused, 0), problems, ...(chunked ? { chunks: chunked.chunks } : {}), ...units };
    return { result, whole: from === 0 && to === r.frames, footageDirs: session.footageDirs };
  } catch (e) {
    await rt.fs.rm(partial);
    throw e;
  } finally {
    await Promise.allSettled(sessions.map((s) => s.close()));
  }
};

/** The units of a whole render (render/units.ts) and the person windows that name no subject; the windows are best effort. */
const wholeUnits = async (rt: Runtime, root: string, project: Project, r: Resolved, facts: Readonly<Record<string, FootageInfo>> = {}, keys?: readonly string[]): Promise<{ units: PictureUnit[]; unplaced?: string[] }> => {
  const windows = await personWindows(rt, root, project, r, facts, keys).catch(() => undefined);
  return { units: [...unitsOf(r, keys), ...(windows?.units ?? [])], ...(windows?.unplaced.length ? { unplaced: windows.unplaced } : {}) };
};

export interface Renderer {
  width: number;
  height: number;
  frames: number;
  /** PNG of frame n. */
  /** PNG unless asked for JPEG (LOOK_JPEG_QUALITY): a frame to look at, about a fifth of the bytes. */
  frame(n: number, format?: ImageFormat): Promise<Buffer>;
  close(): Promise<void>;
}

/** Keeps one page open for many frames. Every frame is a screenshot of its own unless opts.reuse is true. */
export const openRenderer = async (rt: Runtime, projectDir: string, opts: { scale?: number; reuse?: boolean; lazyScenes?: boolean } = {}): Promise<Renderer> => {
  const session = await openSession(rt, projectDir, { scale: opts.scale, reuse: opts.reuse === true, lazyScenes: opts.lazyScenes });
  return { width: session.width, height: session.height, frames: session.resolved.frames, frame: (n, format = 'png') => session.frame(n, format, LOOK_JPEG_QUALITY), close: () => session.close() };
};

/**
 * The quality of a frame written as JPEG to be looked at. Every picture an agent opens is sent to its model, so a
 * frame to look at is a JPEG (a fifth to a tenth of the PNG's bytes, the same picture to the eye); a PNG stays for
 * exact pixels.
 */
export const LOOK_JPEG_QUALITY = 85;

/** JPEG for a file named .jpg or .jpeg, else PNG. */
export const frameFormatOf = (file: string): ImageFormat => (/\.jpe?g$/i.test(file) ? 'jpeg' : 'png');

/**
 * The scale of a frame to look at when none was asked for: the canvas drawn at most at LOOK_MAX_PIXELS (a model scales
 * a larger picture down after it was sent). 1 for a canvas within it, and when video.json cannot be read (the
 * renderer then says what is wrong with the project).
 */
export const lookScale = async (rt: Runtime, projectDir: string): Promise<number> => {
  const canvas = await rt.fs.readText(rt.path.resolve(rt.cwd, projectDir, 'video.json')).then((t) => (JSON.parse(t) as { canvas?: { width?: unknown; height?: unknown } }).canvas, () => undefined);
  const w = Number(canvas?.width), h = Number(canvas?.height);
  return w > 0 && h > 0 ? Math.min(1, Math.floor(Math.sqrt(LOOK_MAX_PIXELS / (w * h)) * 1000) / 1000) : 1;
};

/** The scale to draw at: the one asked for, else for a JPEG lookScale, else 1. */
const scaleFor = async (rt: Runtime, projectDir: string, format: ImageFormat, scale: number | undefined): Promise<number | undefined> =>
  scale ?? (format === 'jpeg' ? await lookScale(rt, projectDir) : undefined);

/** The file of frame n in a directory of frames: f000045.png (or .jpg), so that names sort as the frames do. */
export const frameFileName = (n: number, format: ImageFormat = 'png'): string => 'f' + String(n).padStart(6, '0') + (format === 'jpeg' ? '.jpg' : '.png');

/**
 * Several frames of the project, drawn in one browser session (one page load instead of one a frame) into outDir as
 * frameFileName(n), in frame order, each frame once. The page is a pure function of the frame number, so a frame
 * reached by jumping is the one a render draws. A frame the video does not have stops it before anything is drawn.
 */
export const renderFrames = async (rt: Runtime, opts: { projectDir: string; frames: readonly number[]; outDir: string; scale?: number; format?: ImageFormat }): Promise<{ width: number; height: number; files: { frame: number; out: string }[] }> => {
  const renderer = await openRenderer(rt, opts.projectDir, { scale: await scaleFor(rt, opts.projectDir, opts.format ?? 'png', opts.scale) });
  try {
    const outside = opts.frames.find((n) => !Number.isInteger(n) || n < 0 || n >= renderer.frames);
    if (outside !== undefined || !opts.frames.length)
      throw new RenderRangeError('renderFrames: ' + (outside === undefined ? 'no frame was asked for' : 'frame ' + outside + ' is outside the video') + '; the video has frames 0..' + (renderer.frames - 1) + '.');
    await rt.fs.mkdir(rt.path.resolve(rt.cwd, opts.outDir));
    const files: { frame: number; out: string }[] = [];
    for (const n of [...new Set(opts.frames)].sort((a, b) => a - b)) {
      const out = rt.path.join(opts.outDir, frameFileName(n, opts.format));
      await rt.fs.writeFile(rt.path.resolve(rt.cwd, out), await renderer.frame(n, opts.format));
      files.push({ frame: n, out });
    }
    return { width: renderer.width, height: renderer.height, files };
  } finally {
    await renderer.close();
  }
};

/** Writes one frame: JPEG for an out named .jpg or .jpeg, else PNG. projectDir and out: as the user typed them (against rt.cwd). */
export const renderFrame = async (rt: Runtime, opts: { projectDir: string; frame: number; out: string; scale?: number }): Promise<{ width: number; height: number }> => {
  const renderer = await openRenderer(rt, opts.projectDir, { scale: await scaleFor(rt, opts.projectDir, frameFormatOf(opts.out), opts.scale) });
  try {
    if (!Number.isInteger(opts.frame) || opts.frame < 0 || opts.frame >= renderer.frames)
      throw new RenderRangeError('renderFrame: frame ' + opts.frame + ' is outside the video, which has frames 0..' + (renderer.frames - 1) + '.');
    await rt.fs.writeFile(rt.path.resolve(rt.cwd, opts.out), await renderer.frame(opts.frame, frameFormatOf(opts.out)));
    return { width: renderer.width, height: renderer.height };
  } finally {
    await renderer.close();
  }
};
