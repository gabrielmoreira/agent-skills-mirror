/**
 * The waveform the Studio draws in a sound's bar, made here rather than in the page: a page that decodes a sound itself
 * downloads the whole file first, and the sound of a clip is the clip's video file. ffmpeg reads the sound alone and
 * streams it through a running maximum, so neither the file nor its samples are ever held whole; the answer is a few
 * hundred numbers, kept in the project's .cache/peaks/ under the hash of the file's content, so a file is read once
 * whatever it is called and wherever it was copied from.
 *   GET /api/peaks?file=<path in the project>   { peaks: number[] } (none for a file without sound)
 */
import { sha256 } from '../../core/util';
import type { Runtime } from '../../runtime';
import { FfmpegError, runFfmpeg } from '../media/ffmpeg';
import { NO_AUDIO_STREAM } from '../sound/pcm';
import { isPlainInside } from '../cache/holds';

/** How many peaks a waveform has, across the whole file: as many as the page drew when it decoded the file itself. */
export const PEAK_COUNT = 500;
export const PEAKS_DIR = '.cache/peaks';
/** Raised when the way peaks are measured changes, so that older files are measured again. */
const PEAKS_VERSION = 1;
/** Blocks of the running maximum before two neighbours are merged: bounds the memory of a sound of any length. */
const MAX_BLOCKS = 1 << 16;

/**
 * The running maximum of |sample| in blocks that double in length whenever MAX_BLOCKS are full, so a 0.25 s effect
 * still has a block for every peak and a long piece of music never more than MAX_BLOCKS numbers.
 */
const blockMaxima = () => {
  let blocks = new Float32Array(MAX_BLOCKS), count = 0, size = 16, peak = 0, filled = 0;
  const push = (value: number): void => {
    if (count === MAX_BLOCKS) {
      const merged = new Float32Array(MAX_BLOCKS);
      for (let i = 0; i < count / 2; i++) merged[i] = Math.max(blocks[2 * i] ?? 0, blocks[2 * i + 1] ?? 0);
      blocks = merged; count /= 2; size *= 2;
    }
    blocks[count++] = value;
  };
  return {
    sample: (v: number): void => { if (v > peak) peak = v; if (++filled >= size) { push(peak); peak = 0; filled = 0; } },
    done: (): Float32Array => { if (filled) push(peak); return blocks.subarray(0, count); },
  };
};

/** `count` peaks of the blocks, each the largest block of its share of the file, in 0..1 to three places. */
export const binPeaks = (blocks: Float32Array, count = PEAK_COUNT): number[] =>
  blocks.length === 0 ? [] : Array.from({ length: count }, (_, i) => {
    const a = Math.floor((i * blocks.length) / count), b = Math.max(a + 1, Math.floor(((i + 1) * blocks.length) / count));
    let peak = 0;
    for (let j = a; j < b && j < blocks.length; j++) peak = Math.max(peak, blocks[j] ?? 0);
    return Math.round(Math.min(1, peak) * 1000) / 1000;
  });

/** The peaks of a file's first sound (the first channel, as the page read it), or none when it has no sound. */
export const soundPeaks = async (rt: Runtime, file: string, count = PEAK_COUNT): Promise<number[]> => {
  const maxima = blockMaxima();
  // Samples arrive in chunks that need not end on a sample: the bytes of a split one wait for the next chunk.
  let carry = new Uint8Array(0);
  const take = (chunk: Uint8Array): void => {
    let bytes = chunk;
    if (carry.length) { bytes = new Uint8Array(carry.length + chunk.length); bytes.set(carry); bytes.set(chunk, carry.length); }
    const whole = bytes.length - (bytes.length % 4), view = new DataView(bytes.buffer, bytes.byteOffset, whole);
    for (let at = 0; at < whole; at += 4) maxima.sample(Math.abs(view.getFloat32(at, true)));
    carry = bytes.slice(whole);
  };
  const r = await runFfmpeg(rt, ['-loglevel', 'error', '-i', file, '-vn', '-map', '0:a:0', '-af', 'pan=mono|c0=c0', '-f', 'f32le', '-'], undefined, take);
  if (r.code !== 0 && NO_AUDIO_STREAM.test(r.stderr)) return [];
  if (r.code !== 0) throw new FfmpegError('ffmpeg exited with ' + r.code + ': ' + r.stderr.trim().split('\n').slice(-3).join(' | '), r.stderr);
  return binPeaks(maxima.done(), count);
};

interface Saved { version: number; count: number; peaks: number[] }

/**
 * The peaks of the project's files, one file at a time (a timeline asks for several at once), each measured once:
 * remembered here by path, size and date for the session, and on disk by content hash for the next one.
 */
export const createPeaks = (rt: Runtime, projectDir: string) => {
  const root = rt.path.resolve(rt.cwd, projectDir);
  const known = new Map<string, Promise<number[]>>();
  let queue: Promise<unknown> = Promise.resolve();
  const measure = async (file: string): Promise<number[]> => {
    const hash = sha256(await rt.fs.readFile(file));
    const dir = rt.path.join(root, PEAKS_DIR), saved = rt.path.join(dir, hash + '.json');
    const kept = await rt.fs.readText(saved).then((t) => JSON.parse(t) as Saved, () => undefined);
    if (kept?.version === PEAKS_VERSION && kept.count === PEAK_COUNT && Array.isArray(kept.peaks)) return kept.peaks;
    const peaks = await soundPeaks(rt, file);
    // A cache is an optimisation: one that cannot be written, or that a link leads out of the project, is not kept.
    await rt.fs.mkdir(dir).then(async () => {
      if (await isPlainInside(rt, root, dir)) await rt.fs.writeFile(saved, JSON.stringify({ version: PEAKS_VERSION, count: PEAK_COUNT, peaks } satisfies Saved));
    }).catch(() => undefined);
    return peaks;
  };
  /** file: an absolute path inside the project that is a file (the route checks both). */
  const get = async (file: string): Promise<number[]> => {
    const info = await rt.fs.stat(file);
    const key = [file, info?.size, info?.mtimeMs].join('\n');
    const ready = known.get(key);
    if (ready) return ready;
    const next = queue.then(() => measure(file));
    known.set(key, next);
    next.catch(() => known.delete(key));
    queue = next.catch(() => undefined);
    return next;
  };
  return { get };
};

export type Peaks = ReturnType<typeof createPeaks>;
