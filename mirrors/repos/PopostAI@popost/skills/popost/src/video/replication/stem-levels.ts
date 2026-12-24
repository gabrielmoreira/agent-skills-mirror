import type { Runtime } from '../../runtime';
import { audioAnalysisArgs } from '../render/encode';
import type { Problem, Resolved } from '../types';
import { error } from '../project/check-common';
import { runFfmpegOk } from '../media/ffmpeg';

const SAMPLE_RATE = 8000;
const WINDOW_SECONDS = 0.25;
const WINDOW_BYTES = SAMPLE_RATE * WINDOW_SECONDS * 2 * 4;
const AUDIBLE_DB = -50, DIFFERENT_WINDOWS = 2;

const pcm = async (rt: Runtime, args: string[]): Promise<DataView> => {
  const { stdout } = await runFfmpegOk(rt, args);
  return new DataView(stdout.buffer, stdout.byteOffset, stdout.byteLength);
};
const decoded = (rt: Runtime, file: string, seconds: number): Promise<DataView> =>
  pcm(rt, ['-v', 'error', '-i', file, '-map', '0:a:0', '-t', String(seconds), '-ac', '2', '-ar', String(SAMPLE_RATE), '-f', 'f32le', '-']);

const levels = async (rt: Runtime, file: string, seconds: number): Promise<number[]> => {
  const data = await decoded(rt, file, seconds);
  const result: number[] = [];
  for (let start = 0; start + WINDOW_BYTES <= data.byteLength; start += WINDOW_BYTES) {
    let power = 0;
    for (let i = start; i < start + WINDOW_BYTES; i += 4) power += data.getFloat32(i, true) ** 2;
    result.push(10 * Math.log10(Math.max(1e-12, power / (WINDOW_BYTES / 4))));
  }
  return result;
};

/** Compare a repair to the same full-level stem, so source breaks and a uniform gain change are preserved. */
export const checkStemCleanup = async (rt: Runtime, stem: string, before: string, seconds: number): Promise<void> => {
  const [after, baseline] = await Promise.all([levels(rt, stem, seconds), levels(rt, before, seconds)]);
  if (after.length !== baseline.length) throw new Error('The stem and its pre-cleanup copy must cover the same reference clock.');
  const differences = baseline.map((level, i) => after[i]! - level);
  const audible = differences.filter((_, i) => baseline[i]! > -55).sort((a, b) => a - b);
  const typicalGain = audible[Math.floor(audible.length * 0.75)] ?? 0;
  const drop = differences.findIndex((db, i) => baseline[i]! > -55 && db < typicalGain - 18);
  if (drop >= 0) throw new Error('Stem cleanup introduced a deep broadband level drop at ' + (drop * WINDOW_SECONDS).toFixed(2)
    + ' s. Re-separate the leaked speech while keeping the music and effects in that interval.');
};

/**
 * Match a direct source mix even if it was trimmed to the retained interval or given a constant gain. Judged window by
 * window: where nobody speaks a separated stem is the source, so one short line in a long reference must be enough to
 * tell them apart. DIFFERENT_WINDOWS audible windows that differ in a row (half a second) are such a line.
 */
export const matchesSourceMix = async (rt: Runtime, source: string, stem: string, seconds: number): Promise<boolean> => {
  const [original, candidate] = await Promise.all([decoded(rt, source, seconds), decoded(rt, stem, seconds)]);
  let audible = 0, differing = 0;
  for (let start = 0, end = Math.min(original.byteLength, candidate.byteLength); start + WINDOW_BYTES <= end; start += WINDOW_BYTES) {
    let sourcePower = 0, candidatePower = 0, cross = 0;
    for (let i = start; i < start + WINDOW_BYTES; i += 4) {
      const a = original.getFloat32(i, true), b = candidate.getFloat32(i, true);
      sourcePower += a * a;
      candidatePower += b * b;
      cross += a * b;
    }
    if (sourcePower / (WINDOW_BYTES / 4) <= 10 ** (AUDIBLE_DB / 10)) continue;
    audible++;
    differing = Math.abs(cross) > 0.98 * Math.sqrt(sourcePower * candidatePower) ? 0 : differing + 1;
    if (differing === DIFFERENT_WINDOWS) return false;
  }
  return audible > 0;
};

/** Compare the delivered PCM against the music stem after subtracting the timeline's other audio layers. */
export const artifactStemProblems = async (rt: Runtime, dir: string, artifact: string, r: Resolved, beds: ReadonlySet<string>): Promise<Problem[]> => {
  if (!beds.size) return [];
  const { frames, canvas: { fps } } = r;
  const layers = r.audio.map(a => ({ ...a, src: rt.path.resolve(dir, a.src) }));
  const fail = (message: string): Problem => error('replication.audio.continuity', message,
    'Render the current project and inspect the reference music under the voice at this interval.');
  try {
    const [output, foreground, expected] = await Promise.all([
      decoded(rt, artifact, frames / fps),
      pcm(rt, audioAnalysisArgs(layers.filter(a => !beds.has(a.id)), frames, fps, SAMPLE_RATE)),
      pcm(rt, audioAnalysisArgs(layers.filter(a => beds.has(a.id)), frames, fps, SAMPLE_RATE)),
    ]);
    if (output.byteLength + WINDOW_BYTES / 4 < expected.byteLength || foreground.byteLength + WINDOW_BYTES / 4 < expected.byteLength)
      return [fail('The exported audio ends before the reference bed.')];
    const end = Math.min(output.byteLength, foreground.byteLength, expected.byteLength);
    let consecutive = 0;
    for (let start = 0; start + WINDOW_BYTES <= end; start += WINDOW_BYTES) {
      let power = 0, matched = 0;
      for (let i = start; i < start + WINDOW_BYTES; i += 4) {
        const bed = expected.getFloat32(i, true);
        power += bed * bed;
        matched += bed * (output.getFloat32(i, true) - foreground.getFloat32(i, true));
      }
      const audible = power / (WINDOW_BYTES / 4) > 10 ** (-50 / 10);
      const level = power > 0 ? matched / power : 0;
      consecutive = audible && (level < 0.4 || level > 2.5) ? consecutive + 1 : 0;
      if (consecutive === 2) {
        const from = (start / WINDOW_BYTES - 1) * WINDOW_SECONDS;
        return [fail('The exported reference bed is missing or differs in level around ' + from.toFixed(2) + ' s.')];
      }
    }
    return [];
  } catch (e) {
    return [fail('Could not verify the actual exported reference bed: ' + (e instanceof Error ? e.message : String(e)))];
  }
};
