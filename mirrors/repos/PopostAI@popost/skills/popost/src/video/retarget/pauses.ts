/**
 * Where a speaker really paused in a take: the quiet stretches of its sound. A take is cut by these and not by the
 * speaker's word times alone: word times say where a line begins to within a tenth of a second, and a cut that far
 * off lands inside the next word (its first sound heard, a gap, then the word again: a stutter).
 */
import type { Runtime } from '../../runtime';
import { ANALYSIS_RATE } from '../sound/measure';
import { decodeMono } from '../sound/pcm';
import type { Span } from './takes';

/** Sound is measured in frames of this length (seconds). */
const FRAME_SECONDS = 0.01;
/** A frame this far (dB) under the take's speech level is quiet. */
const QUIET_BELOW_DB = 25;
/** The shortest quiet stretch that counts as a pause (seconds). */
export const MIN_PAUSE_SECONDS = 0.05;

/** The quiet stretches of samples (-1..1) at `rate`, in seconds; the speech level is the 95th percentile of its frames. */
export const quietRuns = (pcm: Float32Array, rate: number): Span[] => {
  const size = Math.max(1, Math.round(rate * FRAME_SECONDS)), count = Math.floor(pcm.length / size);
  if (!count) return [];
  const db = Array.from({ length: count }, (_x, k) => {
    let sum = 0;
    for (let i = k * size; i < (k + 1) * size; i++) sum += (pcm[i] as number) * (pcm[i] as number);
    return 20 * Math.log10(Math.sqrt(sum / size) + 1e-6);
  });
  const level = [...db].sort((a, b) => a - b)[Math.min(count - 1, Math.floor(count * 0.95))] as number;
  // A frame is a whole number of samples, so not quite FRAME_SECONDS at every rate: times are counted in samples.
  const at = (frame: number): number => Math.round(((frame * size) / rate) * 1000) / 1000;
  const runs: Span[] = [];
  let from = -1;
  for (let k = 0; k <= count; k++) {
    const quiet = k < count && (db[k] as number) < level - QUIET_BELOW_DB;
    if (quiet && from < 0) from = k;
    if (!quiet && from >= 0) {
      if (at(k) - at(from) >= MIN_PAUSE_SECONDS - 1e-3) runs.push({ start: at(from), end: at(k) });
      from = -1;
    }
  }
  return runs;
};

/** The pauses of a clip's sound, in seconds from its start. */
export const pausesOf = async (rt: Runtime, file: string): Promise<Span[]> => quietRuns(await decodeMono(rt, file, ANALYSIS_RATE), ANALYSIS_RATE);
