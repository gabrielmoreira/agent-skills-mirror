/**
 * A whole render in chunks (render/chunks.ts): the chunks whose key the project keeps are copied, the others drawn
 * and kept, and the picture of all of them is put together with the sound in one last ffmpeg run that copies it.
 */
import type { Runtime } from '../../runtime';
import { FfmpegError, runFfmpeg } from '../media/ffmpeg';
import type { Resolved, ResolvedAudio } from '../types';
import { chunkDir, chunkKey, chunkRanges, frameKey, keyContext, type KeyContext } from './chunks';
import { encodeArgs, muxArgs } from './encode';
import type { ImageFormat, Session } from './session';
import { screenshots } from './shots';
import { markSetUsed } from '../cache/project';

export interface ChunkedJob {
  sessions: Session[];
  /** The project directory, absolute. */
  root: string;
  image: ImageFormat;
  quality: number;
  crf: number;
  threads?: number;
  /** The sound of the whole video, each src absolute, and whether it is wanted. */
  audio: readonly ResolvedAudio[];
  audioEnabled?: boolean;
  /** The file to write. */
  out: string;
  /** false: every chunk is drawn, in a folder of its own that goes when the render ends (no reuse, or caches off). */
  keep: boolean;
  onProgress?: (frame: number, total: number) => void;
}

/** The keys of frames from .. to-1, read from the pages side by side (each page's frames in order). */
const keysOf = async (rt: Runtime, c: KeyContext, sessions: Session[], from: number, to: number): Promise<string[]> => {
  const states = await Promise.all(Array.from({ length: to - from }, (_, k) => (sessions[k % sessions.length] as Session).state(from + k)));
  return Promise.all(states.map((s) => frameKey(rt, c, s)));
};

/** Draws frames from .. to-1 into file (picture only), through a partial file that is renamed once it is whole. */
const draw = async (rt: Runtime, job: ChunkedJob, from: number, to: number, file: string): Promise<void> => {
  const r = (job.sessions[0] as Session).resolved;
  const partial = file + '.partial.mp4';
  const box: { error?: unknown } = {};
  const progress = job.onProgress ? (done: number) => job.onProgress?.(from + done, r.frames) : undefined;
  const args = encodeArgs({ out: partial, fps: r.canvas.fps, from, to, image: job.image, crf: job.crf, audio: [], audioEnabled: false, ...(job.threads === undefined ? {} : { threads: job.threads }) });
  try {
    const result = await runFfmpeg(rt, args, screenshots(job.sessions, from, to, job.image, box, progress), undefined, { lowPriority: false });
    if (box.error) throw box.error;
    if (result.code !== 0) throw new FfmpegError('renderVideo: ffmpeg exited with ' + result.code + ': ' + result.stderr.trim().split('\n').slice(-3).join(' | '), result.stderr);
    await rt.fs.rename(partial, file);
  } finally {
    await rt.fs.rm(partial);
  }
};

/**
 * Removes the chunks of renders before (and parts left by a stopped one) that this render did not use. A file written
 * after this render started is another render's, running beside it, and stays.
 */
const prune = async (rt: Runtime, dir: string, used: readonly string[], started: number): Promise<void> => {
  const keep = new Set(used.map((f) => rt.path.basename(f)));
  for (const name of await rt.fs.readdir(dir).catch(() => [] as string[])) {
    const file = rt.path.join(dir, name);
    if (!keep.has(name) && ((await rt.fs.stat(file))?.mtimeMs ?? 0) < started) await rt.fs.rm(file);
  }
};

/** The chunk files: kept ones by key, or numbered in a folder of this render's own. */
const chunkFile = (rt: Runtime, c: KeyContext | undefined, keys: readonly string[] | undefined, dir: string, from: number): string =>
  rt.path.join(dir, (c && keys ? chunkKey(c, keys) : String(from).padStart(6, '0')) + '.mp4');

/** Puts the picture of the chunks together with the sound into job.out, copying the picture. */
const join = async (rt: Runtime, job: ChunkedJob, files: readonly string[]): Promise<void> => {
  const r = (job.sessions[0] as Session).resolved;
  const list = job.out + '.chunks.txt';
  await rt.fs.writeFile(list, files.map((f) => "file '" + f.replace(/'/g, "'\\''") + "'").join('\n') + '\n');
  try {
    const args = muxArgs({ out: job.out, fps: r.canvas.fps, from: 0, to: r.frames, image: job.image, crf: job.crf, audio: job.audio, ...(job.audioEnabled === undefined ? {} : { audioEnabled: job.audioEnabled }), ...(job.threads === undefined ? {} : { threads: job.threads }) }, list);
    const result = await runFfmpeg(rt, args);
    if (result.code !== 0) throw new FfmpegError('renderVideo: ffmpeg could not put the chunks together (' + result.code + '): ' + result.stderr.trim().split('\n').slice(-3).join(' | '), result.stderr);
  } finally {
    await rt.fs.rm(list);
  }
};

/**
 * The shots a set of drawn frame ranges shows, in timeline order: what a review after a fix needs to look at again (the
 * frames of the other shots are the copied chunks, the same pictures as before).
 */
export const shotsIn = (r: Resolved, ranges: readonly [number, number][]): string[] =>
  r.segments.filter((s) => ranges.some(([from, to]) => s.start < to && s.end > from)).map((s) => s.id);

export interface ChunkedResult {
  /** How many chunks there were, how many were kept ones, and, when some were kept, which shots the drawn ones show. */
  chunks: { total: number; reused: number; drawnShots?: string[] };
  /** The key of every frame (frameKey), when the chunks are kept by key: the state of each shot's picture (render/units.ts). */
  keys?: string[];
}

/** Renders the whole video of the pages into job.out in chunks. */
export const renderInChunks = async (rt: Runtime, job: ChunkedJob): Promise<ChunkedResult> => {
  const started = Date.now();
  const first = job.sessions[0] as Session, r = first.resolved;
  const c = job.keep ? await keyContext(rt, job.root, first, { image: job.image, quality: job.quality, crf: job.crf }) : undefined;
  const dir = c ? chunkDir(rt, c) : job.out + '.chunks';
  await rt.fs.mkdir(dir);
  try {
    const files: string[] = [];
    const drawn: [number, number][] = [];
    const keys: string[] = [];
    let reused = 0;
    for (const [from, to] of chunkRanges(r)) {
      const frameKeys = c ? await keysOf(rt, c, job.sessions, from, to) : undefined;
      if (frameKeys) keys.push(...frameKeys);
      const file = chunkFile(rt, c, frameKeys, dir, from);
      if (c && (await rt.fs.stat(file))?.isFile) { reused++; job.onProgress?.(to, r.frames); }
      else { await draw(rt, job, from, to, file); drawn.push([from, to]); }
      files.push(file);
    }
    await join(rt, job, files);
    if (c) {
      await prune(rt, dir, files, started);
      // When this set was last rendered with: a set no render used for a day is removed (cache/project.ts).
      await markSetUsed(rt, dir).catch(() => undefined);
    }
    return { chunks: { total: files.length, reused, ...(reused ? { drawnShots: shotsIn(r, drawn) } : {}) }, ...(c ? { keys } : {}) };
  } finally {
    if (!c) await rt.fs.rm(dir);
  }
};
