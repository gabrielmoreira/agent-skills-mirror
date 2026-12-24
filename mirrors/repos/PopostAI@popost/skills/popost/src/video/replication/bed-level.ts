/**
 * How loud a separated reference bed (music and effects under new speech) is against that speech. The bed keeps one
 * gain for the whole video, so that gain has to fit: the loudness of a separated file depends on how its reference was
 * mixed and says nothing about the new voice. Both are rendered with the export's own filters and measured over the
 * same spoken frames (LUFS). The fill sets the gain from it; the build holds a gain set by hand to the same figures.
 */
import type { Runtime } from '../../runtime';
import { runFfmpeg, runFfmpegOk } from '../media/ffmpeg';
import { error, warning } from '../project/check-common';
import { audioAnalysisArgs } from '../render/encode';
import { CLEAR_DB, COVER_DB } from '../sfx/levels';
import { integratedLoudnessOf } from '../sound/pcm';
import { joinSpans } from '../timeline/mix';
import type { AudioTrack, Problem, Project, Resolved } from '../types';

/** Where the fill puts the bed: this far under the speech, over the spoken frames. */
export const BED_UNDER_SPEECH_DB = 15;
/** Further under the speech than this the bed is hardly heard while someone speaks. */
export const BED_FAINT_DB = 24;
/** A quiet line that sets the gain gets this much more than CLEAR_DB, so that rounding does not put it back under the check. */
const LINE_ROOM_DB = 1;
/** The gains the fill chooses between: beyond them the file itself is wrong for a bed. */
export const BED_GAIN_RANGE: readonly [number, number] = [-40, 12];

const RATE = 16_000, CHANNELS = 2;
/** Pauses shorter than this stay inside one line; a line shorter than MIN_LINE_SECONDS is not judged by itself. */
const PAUSE_SECONDS = 0.4, MIN_LINE_SECONDS = 1;

/** The loudness (LUFS) of the speech and of the bed over the same frames. */
export interface BedReading { speech: number; bed: number }
export interface BedLine extends BedReading { span: readonly [number, number] }
export interface BedLevels { overall: BedReading; lines: readonly BedLine[] }

const under = (x: BedReading): number => x.speech - x.bed;
const round = (db: number): number => Math.round(db * 10) / 10;
/** The line in which the bed comes closest to the words; undefined when no line is long enough to be judged. */
const closest = (levels: BedLevels): BedLine | undefined =>
  levels.lines.reduce<BedLine | undefined>((low, line) => (low && under(low) <= under(line) ? low : line), undefined);

/** The gain at which the bed lies BED_UNDER_SPEECH_DB under the speech, and lower when a quiet line needs it to stay clear. */
export const matchedBedGain = (gain: number, levels: BedLevels): number => {
  const low = closest(levels);
  const wanted = gain + Math.min(under(levels.overall) - BED_UNDER_SPEECH_DB, low ? under(low) - CLEAR_DB - LINE_ROOM_DB : Infinity);
  return round(Math.min(BED_GAIN_RANGE[1], Math.max(BED_GAIN_RANGE[0], wanted)));
};

/** The bed held to the speech it lies under (pure). gain: the track's. */
export const bedLevelProblems = (id: string, gain: number, levels: BedLevels, fps: number): Problem[] => {
  const at = 'tracks.' + id + '.gain', low = closest(levels), gap = under(levels.overall);
  const worst = low && under(low) < gap ? low : undefined, least = worst ? under(worst) : gap;
  const matched = matchedBedGain(gain, levels);
  const fix = 'Set "gain": ' + matched + ' on this track. If single lines still differ, correct the level of that line\'s clip or voice, or even out the bed first (popost video replication level-stem).';
  if (least < CLEAR_DB) {
    const where = worst ? ' from ' + (worst.span[0] / fps).toFixed(2) + ' to ' + (worst.span[1] / fps).toFixed(2) + ' s' : '';
    const read = worst ?? levels.overall;
    const said = 'The reference music and effects are at about ' + round(read.bed) + ' LUFS under speech at about ' + round(read.speech) + ' LUFS' + where;
    return [least < COVER_DB ? error(at, said + ': they cover the words.', fix) : warning(at, said + ': less than ' + CLEAR_DB + ' dB under the words, they compete with them.', fix)];
  }
  // A bed that lies low because one quiet line asks for it is where it belongs.
  if (gap > BED_FAINT_DB && matched >= gain + LINE_ROOM_DB) return [warning(at, 'The reference music and effects are about ' + round(gap) + ' dB under the speech: they are hardly heard while someone speaks.', fix)];
  return [];
};

const spokenSpans = (r: Resolved): [number, number][] =>
  joinSpans([...(r.speech?.voice ?? []), ...(r.speech?.dialogue ?? []).flatMap((d) => d.spans)], Math.round(PAUSE_SECONDS * r.canvas.fps))
    .map(([a, b]): [number, number] => [Math.max(0, a), Math.min(r.frames, b)]).filter(([a, b]) => b > a);

/** The samples of these frames, one after another. */
const cut = (pcm: Uint8Array, spans: readonly (readonly [number, number])[], fps: number): Uint8Array => {
  const frameBytes = CHANNELS * 4, at = (frame: number): number => Math.min(pcm.length, Math.round((frame / fps) * RATE) * frameBytes);
  const parts = spans.map(([a, b]) => pcm.subarray(at(a), at(b)));
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  parts.reduce((n, p) => { out.set(p, n); return n + p.length; }, 0);
  return out;
};

const loudness = (rt: Runtime, pcm: Uint8Array): Promise<number | undefined> =>
  integratedLoudnessOf((args, stdin) => runFfmpeg(rt, args, stdin), ['-f', 'f32le', '-ar', String(RATE), '-ac', String(CHANNELS), '-i', 'pipe:0'], pcm);

/** Readings kept for the run of the program: the preview builds again on every edit. */
const known = new WeakMap<Runtime, Map<string, BedLevels | undefined>>();

/**
 * The speech and one bed of a resolved project over the spoken frames. undefined when nobody speaks, the speech or the
 * bed is silent there, or there is no ffmpeg. dir: the project directory, absolute.
 */
export const readBedLevels = async (rt: Runtime, dir: string, project: Project, r: Resolved, bed: string): Promise<BedLevels | undefined> => {
  const spans = spokenSpans(r);
  if (!rt.programs || !spans.length) return undefined;
  const notSpeech = new Set(project.tracks.filter((t): t is AudioTrack => t.type === 'audio' && (t.role === 'music' || t.role === 'sfx')).map((t) => t.id));
  const layers = r.audio.map((a) => ({ ...a, src: rt.path.resolve(dir, a.src) }));
  const voices = layers.filter((a) => !notSpeech.has(a.id)), music = layers.filter((a) => a.id === bed);
  if (!voices.length || !music.length) return undefined;
  const stats = await Promise.all([...voices, ...music].map((a) => rt.fs.stat(a.src)));
  const cache = known.get(rt) ?? new Map<string, BedLevels | undefined>(), fps = r.canvas.fps;
  known.set(rt, cache);
  const key = JSON.stringify([spans, r.frames, fps, voices, music, stats.map((s) => s && [s.size, s.mtimeMs])]);
  if (cache.has(key)) return cache.get(key);
  const [speechPcm, bedPcm] = await Promise.all([voices, music].map(async (x) => (await runFfmpegOk(rt, audioAnalysisArgs(x, r.frames, fps, RATE))).stdout)) as [Uint8Array, Uint8Array];
  const read = async (of: readonly (readonly [number, number])[]): Promise<BedReading | undefined> => {
    const [speech, level] = await Promise.all([loudness(rt, cut(speechPcm, of, fps)), loudness(rt, cut(bedPcm, of, fps))]);
    return speech === undefined || level === undefined ? undefined : { speech, bed: level };
  };
  const overall = await read(spans), lines: BedLine[] = [];
  if (overall && spans.length > 1) for (const span of spans.filter(([a, b]) => (b - a) / fps >= MIN_LINE_SECONDS)) {
    const line = await read([span]);
    if (line) lines.push({ span, ...line });
  }
  const levels = overall && { overall, lines };
  cache.set(key, levels);
  return levels;
};

/** The sound check of the reference beds of a project (the tracks referenceBedRecords accepted). */
export const bedLevels = async (rt: Runtime, dir: string, project: Project, r: Resolved, beds: ReadonlySet<string>): Promise<Problem[]> => {
  const out: Problem[] = [];
  for (const id of beds) {
    const levels = await readBedLevels(rt, dir, project, r, id).catch(() => undefined);
    const gain = project.tracks.find((t): t is AudioTrack => t.type === 'audio' && t.id === id)?.gain ?? 0;
    if (levels) out.push(...bedLevelProblems(id, gain, levels, r.canvas.fps));
  }
  return out;
};

/**
 * The project with its reference bed (the music track of this file) at the gain its speech asks for, and what to say
 * about it. Where the speech cannot be measured yet the gain stays, and the build's check judges it later.
 * timeline: the project resolved as its files stand.
 */
export const matchReferenceBed = async (rt: Runtime, dir: string, project: Project, file: string, timeline: (project: Project) => Promise<Resolved>): Promise<{ project: Project; note?: string }> => {
  const material = project.materials.find((m) => m.file === file)?.id;
  const bed = project.tracks.find((t): t is AudioTrack => t.type === 'audio' && t.role === 'music' && t.material === material);
  if (!bed) return { project };
  const levels = await timeline(project).then((r) => readBedLevels(rt, dir, project, r, bed.id)).catch(() => undefined);
  if (!levels) return { project, note: 'The level of the reference music and effects could not be held against speech yet: they stay at ' + (bed.gain ?? 0) + ' dB. The check of the project measures them once the speech is there.' };
  const gain = matchedBedGain(bed.gain ?? 0, levels), moved = gain - (bed.gain ?? 0);
  return {
    project: { ...project, tracks: project.tracks.map((t) => (t === bed ? { ...bed, gain } : t)) },
    note: 'The reference music and effects are set to ' + gain + ' dB for the whole video: about ' + round(under(levels.overall) - moved) + ' dB under the speech.',
  };
};
