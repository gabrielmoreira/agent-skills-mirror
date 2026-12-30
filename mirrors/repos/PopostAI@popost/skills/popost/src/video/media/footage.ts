/**
 * Video footage on disk: what a video file is (probe() plus its colour tags), and its frames extracted as lossless PNG
 * pictures, colour-true, into a cache directory. The page shows footage as these pictures, one per source frame.
 */
import { sha256File } from '../../core/util';
import type { Runtime } from '../../runtime';
import type { FootageFacts, SpeechBasis } from '../types';
import { FRAME_DIGITS, framePath } from '../timeline/footage';
import { probe, runFfmpeg, runFfmpegOk } from './ffmpeg';
import { readObservedSpeech } from '../replication/speech-observed';
import { readModeReceipt } from '../sound/modes';

/** How the source's YUV values are to be read: the matrix and the range of its colour tags. */
export interface FootageColour { matrix: 'bt709' | 'bt601' | 'bt2020'; range: 'tv' | 'pc' }

const MATRICES: Readonly<Record<string, FootageColour['matrix']>> = {
  bt709: 'bt709', bt470bg: 'bt601', smpte170m: 'bt601', bt601: 'bt601', bt2020nc: 'bt2020', bt2020c: 'bt2020',
};

/**
 * The colour matrix and range of the first video stream, from ffmpeg's description of it, e.g.
 * "yuv420p(tv, bt709, progressive)" or "yuvj420p(pc, bt470bg/unknown/unknown)". An untagged source is read as BT.709
 * when it is HD (either side at least 720 pixels) and as BT.601 below, as players do; ffmpeg alone would read every
 * untagged source as BT.601, which moves saturated colours of HD footage by up to about 20 levels.
 */
export const colourOf = (stderr: string, width: number, height: number): FootageColour => {
  const m = stderr.match(/Stream #0:\d+[^\n]*: Video: [^\n]*?, (\w+)\(([^)]*)\)/);
  const pixFmt = m?.[1] ?? '';
  const tags = (m?.[2] ?? '').split(',').map((s) => s.trim());
  const space = tags.map((t) => t.split('/')[0] ?? '').find((t) => MATRICES[t] !== undefined);
  const range = tags.includes('pc') || pixFmt.startsWith('yuvj') ? 'pc' : 'tv';
  return { matrix: space ? (MATRICES[space] ?? 'bt709') : Math.max(width, height) >= 720 ? 'bt709' : 'bt601', range };
};

/** Size, rate, exact frame count, sound and colour of a video file. Throws an FfmpegError when it is not a video ffmpeg reads. */
export const readFootage = async (rt: Runtime, file: string, options: { strictSpeechRoot?: string } = {}): Promise<{ facts: FootageFacts; colour: FootageColour; native: boolean }> => {
  const [p, header] = await Promise.all([probe(rt, file), runFfmpeg(rt, ['-i', file])]);
  if (!(p.frames > 0) || !(p.fps > 0)) throw new Error('no video frames were found in ' + rt.path.basename(file));
  const read = p.hasAudio ? await speechReading(rt, file, p.frames / p.fps) : undefined;
  let speech = read?.spans, basis = read?.basis;
  let speechObserved: true | undefined;
  if (p.hasAudio && options.strictSpeechRoot) {
    const observed = await readObservedSpeech(rt, options.strictSpeechRoot, rt.path.relative(options.strictSpeechRoot, file), { clock: p });
    if (observed.problems.length) throw new Error(observed.problems.map(x => x.message).join(' '));
    // A first strict draft protects the entire unobserved speaking clip. Requested slots are never an actual timing observation.
    speech = observed.spans ?? (speech ? [[0, p.frames / p.fps]] : undefined);
    basis = observed.spans ? 'measured' : speech ? 'whole' : undefined;
    if (observed.spans) speechObserved = true;
  }
  // The role the clip's sound was made for, and the recorded basis of music inside it (sound/modes.ts).
  const mode = await readModeReceipt(rt, file);
  return { native: /Video: (?:h264|vp8|vp9|av1)\b/.test(header.stderr) && /\byuv420p(?:[,( ]|$)/.test(header.stderr), facts: { width: p.width, height: p.height, fps: p.fps, frames: p.frames, hasAudio: p.hasAudio, ...(speech ? { speech } : {}), ...(speech && basis ? { speechBasis: basis } : {}), ...(speechObserved ? { speechObserved } : {}), ...(mode ? { sound: mode.sound } : {}), ...(mode?.clipMusic ? { clipMusic: mode.clipMusic } : {}) }, colour: colourOf(header.stderr, p.width, p.height) };
};

type SpeechReceipt = { lines?: { at?: unknown; to?: unknown; speaker?: unknown }[]; videoSha256?: unknown; measured?: { spans?: unknown; videoSha256?: unknown; lines?: unknown } } | null;

/**
 * When a person speaks in a clip made with speech, from its receipt beside it (<file>.speech.json, generate/speech.ts),
 * and on what basis: the measured stretches of speech when the clip as it is now was transcribed (sound/speech-check.ts;
 * a measurement of other bytes, made before the clip was made again, does not count), else the slot of every line, or
 * the whole clip for a receipt without lines. undefined for a clip without a receipt.
 */
export const speechReading = async (rt: Runtime, file: string, seconds: number): Promise<{ spans: [number, number][]; basis: SpeechBasis } | undefined> => {
  const receipt = await rt.fs.readText(file + '.speech.json').then((t) => JSON.parse(t) as SpeechReceipt, () => undefined);
  if (!receipt || typeof receipt !== 'object') return undefined;
  // Measured times go before the slots the lines were asked for.
  const measured = (Array.isArray(receipt.measured?.spans) ? receipt.measured.spans : []).flatMap((x): [number, number][] => (Array.isArray(x) && typeof x[0] === 'number' && typeof x[1] === 'number' && x[1] > x[0] ? [[x[0], x[1]]] : []));
  if (measured.length && await measuredHere(rt, file, receipt)) return { spans: measured, basis: 'measured' };
  const lines = (Array.isArray(receipt.lines) ? receipt.lines : []).flatMap((l): [number, number][] => (typeof l?.at === 'number' && typeof l.to === 'number' && l.to > l.at ? [[l.at, l.to]] : []));
  return lines.length ? { spans: lines, basis: 'asked' } : { spans: [[0, seconds]], basis: 'whole' };
};

/**
 * The receipt's measurement was made of this very file: its hash is the receipt's own (the build refuses a clip whose
 * bytes left its receipt: generate/speech-lock.ts), else the file's.
 */
const measuredHere = async (rt: Runtime, file: string, receipt: NonNullable<SpeechReceipt>): Promise<boolean> => {
  const hash = receipt.measured?.videoSha256;
  if (typeof hash !== 'string') return false;
  return hash === receipt.videoSha256 || hash === await sha256File(rt, file);
};

/**
 * When each speaker's lines were really said in a clip of timed lines: the measured time of every line of the receipt
 * (sound/speech-check.ts), with who says it. undefined when the clip as it is now was not measured or its lines name
 * no speakers; a line nobody heard is left out. This is what tells the voices of a dialogue apart in one sound track.
 */
export const measuredLines = async (rt: Runtime, file: string): Promise<{ speaker: string; at: number; to: number }[] | undefined> => {
  const receipt = await rt.fs.readText(file + '.speech.json').then((t) => JSON.parse(t) as SpeechReceipt, () => undefined);
  if (!receipt || typeof receipt !== 'object' || !Array.isArray(receipt.lines) || !Array.isArray(receipt.measured?.lines)) return undefined;
  if (receipt.measured.lines.length !== receipt.lines.length || !(await measuredHere(rt, file, receipt))) return undefined;
  const times = receipt.measured.lines as ({ at?: unknown; to?: unknown } | null)[];
  return receipt.lines.flatMap((l, k) => {
    const t = times[k];
    return typeof l?.speaker === 'string' && l.speaker && typeof t?.at === 'number' && typeof t.to === 'number' && t.to > t.at ? [{ speaker: l.speaker, at: t.at, to: t.to }] : [];
  });
};

/** The spans of speechReading: what the mix and the narration read. */
export const speechSpans = async (rt: Runtime, file: string, seconds: number): Promise<[number, number][] | undefined> =>
  (await speechReading(rt, file, seconds))?.spans;

/**
 * The end of a filter chain that writes a PNG for Chrome: RGB without colour tags. A frame of a BT.709 video would
 * otherwise carry cICP / cHRM / gAMA chunks, and Chrome converts a tagged picture when it draws it: dark and middle
 * tones came out clearly darker (measured: 36 became 23). The pixel values are the same with or without the tags.
 */
export const UNTAGGED = 'format=rgb24,setparams=color_primaries=unknown:color_trc=unknown:colorspace=unknown';

/** Bumped whenever the pictures an extraction writes would change, so that old caches are not reused. */
export const EXTRACT_VERSION = 3;

export interface ExtractJob {
  /** Absolute path of the video. */
  file: string;
  /** Absolute cache directory of this file at this size. */
  dir: string;
  /** Source frames needed, ascending. */
  frames: readonly number[];
  width: number;
  height: number;
  colour: FootageColour;
}

/**
 * Read the source YUV with its own matrix and range into RGB, then keep those RGB values losslessly. A second
 * RGB-to-JPEG conversion introduced cumulative colour drift before the final video encode, even at maximum quality.
 */
const filterChain = (job: ExtractJob, lo: number, hi: number): string => [
  'trim=start_frame=' + lo + ':end_frame=' + (hi + 1),
  'setpts=PTS-STARTPTS',
  'scale=' + job.width + ':' + job.height + ':in_color_matrix=' + job.colour.matrix + ':in_range=' + job.colour.range + ':flags=lanczos+accurate_rnd+full_chroma_int',
  UNTAGGED,
].join(',');

/** The file name of a source frame's picture inside a cache directory. */
const frameName = (frame: number): string => framePath('', frame).slice(1);

/**
 * Writes the pictures of the needed frames that the cache directory does not have yet: one ffmpeg pass over the range
 * of the missing frames, decoded in order (frame numbers are the source's own, 0-based). Pictures are written to a
 * temporary directory and moved into place, so a picture in the cache is always complete.
 */
export const extractFrames = async (rt: Runtime, job: ExtractJob): Promise<{ extracted: number; reused: number }> => {
  const { fs, path } = rt;
  await fs.mkdir(job.dir);
  const have = new Set(await fs.readdir(job.dir));
  const missing = job.frames.filter((f) => !have.has(frameName(f)));
  if (missing.length === 0) return { extracted: 0, reused: job.frames.length };
  const lo = missing[0] ?? 0;
  const hi = missing[missing.length - 1] ?? 0;
  // Inside the cache directory, so that moving a picture into place is a rename on one disk.
  const tmp = path.join(job.dir, '.extract-' + rt.randomUUID());
  await fs.mkdir(tmp);
  try {
    await runFfmpegOk(rt, ['-loglevel', 'error', '-i', job.file, '-map', '0:v:0', '-an', '-sn', '-dn', '-vf', filterChain(job, lo, hi), '-fps_mode', 'passthrough',
      '-c:v', 'png', '-compression_level', '1', '-start_number', '0', path.join(tmp, '%0' + FRAME_DIGITS + 'd.png')]);
    const written = new Set(await fs.readdir(tmp));
    const absent = missing.filter((f) => !written.has(frameName(f - lo)));
    if (absent.length > 0)
      throw new Error('Extracting frames ' + lo + '..' + hi + ' of ' + job.file + ' gave ' + written.size + ' pictures; frame ' + absent[0] + ' is missing. The file may be damaged or shorter than its header says; re-encode it with ffmpeg.');
    for (const f of missing) await fs.rename(path.join(tmp, frameName(f - lo)), path.join(job.dir, frameName(f)));
    return { extracted: missing.length, reused: job.frames.length - missing.length };
  } finally {
    await fs.rm(tmp);
  }
};

/** Bumped whenever the pictures an interpolation writes would change (its filter or settings), so that old caches are not reused. */
export const INTERPOLATE_VERSION = 2;

/**
 * ffmpeg's motion-compensated interpolation with its default motion search (bilateral, overlapped blocks), which was
 * the faster of the two tried on generated clips (11 s against 18 s for a 7 s clip at 864x496) and looked the same.
 * Scene change detection stays on, so a cut inside a clip is not morphed: the frame before or after it is shown.
 */
const MINTERPOLATE = 'mi_mode=mci:mc_mode=obmc:me_mode=bilat:scd=fdiff';

/** The interpolated pictures of one use (resample 'interpolate', header of types.ts): picture j at source position in + j * fps * speed / canvasFps. */
export interface InterpolateJob {
  file: string;
  dir: string;
  in: number;
  speed: number;
  canvasFps: number;
  /** How many of the first pictures are made: 0 .. count-1. */
  count: number;
  width: number;
  height: number;
  colour: FootageColour;
  /** The source's own size, rate and frame count. */
  source: { width: number; height: number; fps: number; frames: number };
}

/**
 * From source frame "in", time divided by the speed, so that the interpolator's pictures at the canvas rate fall on
 * the positions of the header (picture 0 is frame "in" itself); smaller first when the pictures are smaller than the
 * source; a copy of the last frame after the end, because a picture needs the frame after its time; then the colour
 * of the source read as for the other frame pictures (filterChain).
 */
const interpolateChain = (job: InterpolateJob): string => {
  const end = Math.min(job.source.frames, Math.ceil(job.in + ((job.count - 1) * job.source.fps * job.speed) / job.canvasFps) + 3);
  const smaller = job.width !== job.source.width || job.height !== job.source.height;
  return [
    'trim=start_frame=' + job.in + ':end_frame=' + end,
    'setpts=(PTS-STARTPTS)/' + job.speed,
    ...(smaller ? ['scale=' + job.width + ':' + job.height + ':flags=lanczos'] : []),
    'tpad=stop=2:stop_mode=clone',
    'minterpolate=fps=' + job.canvasFps + ':' + MINTERPOLATE,
    'scale=' + job.width + ':' + job.height + ':in_color_matrix=' + job.colour.matrix + ':in_range=' + job.colour.range + ':flags=lanczos+accurate_rnd+full_chroma_int',
    UNTAGGED,
  ].join(',');
};

/**
 * Writes the pictures 0 .. count-1 of an interpolated use into its cache directory, unless all are there already: one
 * ffmpeg pass from "in", into a temporary directory, moved into place. When the interpolator gives fewer pictures than
 * asked (it stops a little early at the very end of some files), the last one it gave stands for the rest: they lie
 * on the source's last frames.
 */
export const interpolateFrames = async (rt: Runtime, job: InterpolateJob): Promise<{ extracted: number; reused: number }> => {
  const { fs, path } = rt;
  await fs.mkdir(job.dir);
  const have = new Set(await fs.readdir(job.dir));
  const names = Array.from({ length: job.count }, (_, j) => frameName(j));
  if (names.every((n) => have.has(n))) return { extracted: 0, reused: job.count };
  const tmp = path.join(job.dir, '.extract-' + rt.randomUUID());
  await fs.mkdir(tmp);
  try {
    await runFfmpegOk(rt, ['-loglevel', 'error', '-i', job.file, '-map', '0:v:0', '-an', '-sn', '-dn', '-vf', interpolateChain(job), '-fps_mode', 'passthrough',
      '-frames:v', String(job.count), '-c:v', 'png', '-compression_level', '1', '-start_number', '0', path.join(tmp, '%0' + FRAME_DIGITS + 'd.png')]);
    const written = (await fs.readdir(tmp)).filter((n) => names.includes(n)).sort();
    const last = written[written.length - 1];
    if (last === undefined) throw new Error('Interpolating ' + job.file + ' from frame ' + job.in + ' gave no picture. The file may be damaged; re-encode it with ffmpeg, or remove "resample".');
    const made = new Set(written);
    for (const n of names) {
      if (made.has(n)) await fs.rename(path.join(tmp, n), path.join(job.dir, n));
      else await fs.writeFile(path.join(job.dir, n), await fs.readFile(path.join(job.dir, last)));
    }
    return { extracted: job.count, reused: 0 };
  } finally {
    await fs.rm(tmp);
  }
};
