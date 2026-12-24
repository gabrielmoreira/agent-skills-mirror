import type { Runtime } from '../../runtime';
import { runFfmpegOk } from '../media/ffmpeg';
import { clamp, quantile } from '../measure/pixels';

const RATE = 48_000;
const WINDOW_SECONDS = 0.05;
const SAMPLES_PER_WINDOW = RATE * WINDOW_SECONDS * 2;
const MIN_ACTIVE_DB = -46;
/** The stretch a passage's level is read over: a change that lasts longer than half of it is evened out, a shorter one stays. */
const PASSAGE_SECONDS = 3;
const MAX_CUT_DB = 5.5, MAX_LIFT_DB = 9;

const readPcm = async (rt: Runtime, file: string, seconds: number | undefined, bandLimited = false): Promise<Float32Array> => {
  const { stdout } = await runFfmpegOk(rt, ['-v', 'error', '-i', file, '-map', '0:a:0',
    ...(seconds === undefined ? [] : ['-t', String(seconds)]),
    ...(bandLimited ? ['-af', 'highpass=f=100,lowpass=f=8000'] : []),
    '-ar', String(RATE), '-ac', '2', '-f', 'f32le', '-']);
  return new Float32Array(stdout.slice().buffer);
};

const smooth = (values: number[], radius: number): number[] => values.map((_, i) => {
  let sum = 0;
  for (let offset = -radius; offset <= radius; offset++) sum += values[clamp(i + offset, 0, values.length - 1)]!;
  return sum / (radius * 2 + 1);
});

const windowPowers = (samples: Float32Array): number[] => {
  const powers: number[] = [];
  for (let start = 0; start < samples.length; start += SAMPLES_PER_WINDOW) {
    const end = Math.min(start + SAMPLES_PER_WINDOW, samples.length);
    let power = 0;
    for (let i = start; i < end; i++) power += samples[i]! ** 2;
    powers.push(power / (end - start));
  }
  return powers;
};
const decibels = (power: number): number => 10 * Math.log10(Math.max(power, 1e-12));
const shortTermLevels = (samples: Float32Array): number[] => smooth(smooth(windowPowers(samples), 7), 5).map(decibels);

/**
 * The level a passage keeps up: the median of the windows around each one. A hit or an effect shorter than half of
 * PASSAGE_SECONDS does not move it, so the bed is not pulled down around it and the effect keeps its height over the bed.
 */
const passageLevels = (samples: Float32Array): number[] => {
  const levels = windowPowers(samples).map(decibels), radius = Math.round(PASSAGE_SECONDS / WINDOW_SECONDS / 2);
  return levels.map((_, i) => quantile(levels.slice(Math.max(0, i - radius), i + radius + 1), 0.5));
};

/** 0..1: a quiet lead-in or break must stay quiet, so only passages with audible material are changed. */
const activity = (db: number): number => clamp((db - MIN_ACTIVE_DB) / 7, 0, 1);

/** passages: the level each window's passage keeps up; heard: the level around the window itself, breaks and hits included. */
const correction = (passages: number[], heard: number[], target: number): number[] => smooth(smooth(passages.map((db, i) => {
  const difference = target - db;
  const desired = Math.sign(difference) * Math.max(Math.abs(difference) - 0.5, 0);
  return clamp(desired, -MAX_CUT_DB, MAX_LIFT_DB) * Math.min(activity(db), activity(heard[i]!));
}), 5), 5);

/**
 * The level the passages are brought to: their median, or higher where the loud passages could not come down to it
 * within MAX_CUT_DB. In a bed that is half loud and half quiet the median alone falls on either of the two.
 */
const targetLevel = (passages: number[]): number => {
  const active = passages.filter(db => db > MIN_ACTIVE_DB);
  return Math.max(quantile(active, 0.5), quantile(active, 0.9) - MAX_CUT_DB);
};

const apply = (samples: Float32Array, gains: number[]): number => {
  const linear = gains.map(db => 10 ** (db / 20));
  let peak = 0;
  for (let i = 0; i + 1 < samples.length; i += 2) {
    const window = clamp(i / SAMPLES_PER_WINDOW - 0.5, 0, linear.length - 1);
    const a = Math.floor(window), b = Math.min(a + 1, linear.length - 1);
    const gain = linear[a]! + (linear[b]! - linear[a]!) * (window - a);
    samples[i] = samples[i]! * gain;
    samples[i + 1] = samples[i + 1]! * gain;
    peak = Math.max(peak, Math.abs(samples[i]!), Math.abs(samples[i + 1]!));
  }
  const headroom = peak > 0.98 ? 0.98 / peak : 1;
  if (headroom < 1) for (let i = 0; i < samples.length; i++) samples[i] = samples[i]! * headroom;
  return 20 * Math.log10(headroom);
};

const rounded = (n: number): number => Math.round(n * 100) / 100;
const summary = (levels: number[]) => {
  const active = levels.filter(db => db > MIN_ACTIVE_DB);
  return { activeWindows: active.length, p05: rounded(quantile(active, 0.05)),
    median: rounded(quantile(active, 0.5)), p95: rounded(quantile(active, 0.95)) };
};

/** Prepare the already isolated music/effects file. Foreground speech is never a sidechain input. */
export const levelReferenceStem = async (rt: Runtime, file: string, out: string, seconds?: number) => {
  if ([file, out].some(path => rt.path.extname(path).toLowerCase() !== '.wav'))
    throw new Error('Use WAV files for the already separated reference bed and its leveled copy.');
  if (await rt.fs.stat(out)) throw new Error('Choose a new WAV path for the leveled copy.');
  if (seconds !== undefined && (!Number.isFinite(seconds) || seconds <= 0))
    throw new Error('The retained duration must be a finite positive number of seconds.');
  const [samples, playbackBand] = await Promise.all([readPcm(rt, file, seconds), readPcm(rt, file, seconds, true)]);
  const duration = samples.length / (RATE * 2);
  if (seconds !== undefined && duration + 0.001 < seconds)
    throw new Error('The isolated stem does not cover the requested duration.');
  const before = shortTermLevels(playbackBand);
  const stats = summary(before);
  if (!stats.activeWindows) throw new Error('The isolated stem has no audible music/effects to level.');
  const passages = passageLevels(playbackBand);
  const gains = correction(passages, before, targetLevel(passages));
  const headroom = apply(samples, gains);
  await rt.fs.mkdir(rt.path.dirname(out));
  await runFfmpegOk(rt, ['-v', 'error', '-n', '-f', 'f32le', '-ar', String(RATE), '-ac', '2', '-i', 'pipe:0',
    '-c:a', 'pcm_s24le', out], new Uint8Array(samples.buffer));
  const after = shortTermLevels(await readPcm(rt, out, undefined, true));
  const windows = before.map((db, i) => ({ centerSeconds: rounded((i + 0.5) * WINDOW_SECONDS),
    beforeDb: rounded(db), afterDb: rounded(after[i]!), gainDb: rounded(gains[i]! + headroom) }));
  // headroomDb: the whole bed lowered by this much where a lifted passage would have clipped; its gain in the video makes up for it.
  return { duration, before: stats, after: summary(after), headroomDb: rounded(headroom), windows };
};
