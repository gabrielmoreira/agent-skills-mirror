/**
 * What the sound check holds effects to (role "sfx"), against the speech they lie under or beside: an effect never
 * covers a spoken line (heard, after the mix's own duck, close to the speech's level or above it: an error; less than
 * CLEAR_DB under it: a warning; one that keeps its level over a line with "lead" when its level is not known: a warning
 * unless it is an impact); away from speech no effect jumps out above the voice; and more than about one effect a
 * second over ten seconds is heard as clutter (a warning). Levels: a sound of the catalogue by its loudness there, any
 * other by its loudest 0.4 s measured here; the voice-over by its integrated loudness. The rules are pure
 * (effectLevelProblems); effectLevels gathers what they need from the project and its files.
 */
import type { Runtime } from '../../runtime';
import { decodeMono, integratedLoudness } from '../sound/pcm';
import { rmsDb } from '../sound/measure';
import { SFX_DUCK_DB } from '../timeline/mix';
import { error, warning } from '../project/check-common';
import type { AudioTrack, Problem, Project, Resolved } from '../types';
import { readSfxCatalogue, soundById, type SfxCatalogue } from './catalogue';

/** Over a spoken line an effect is heard at least this far under the speech, or it competes with the words. */
export const CLEAR_DB = 10;
/** Closer than this to the speech's level (or above it), an effect covers the words. */
export const COVER_DB = 3;
/** Away from speech, an effect this far above the voice's level jumps out of the video. */
export const ABOVE_VOICE_DB = 3;
/** More than BUSY_COUNT effects starting within BUSY_SECONDS is heard as clutter. */
export const BUSY_SECONDS = 10;
export const BUSY_COUNT = 10;

/** An effect as the mix plays it: its frames, its level at its gain (dB, before the duck), whether it leads its moment. */
export interface HeardEffect { id: string; start: number; end: number; level?: number; gain: number; lead: boolean; cue?: string }
/** Spans of speech in frames, with the speech's level when it is known (the voice-over's; a clip's person is not measured). */
export interface HeardSpeech { spans: readonly (readonly [number, number])[]; level?: number }

const seconds = (frame: number, fps: number): string => (frame / fps).toFixed(2) + ' s';
const round = (db: number): number => Math.round(db * 10) / 10;

const onSpeech = (e: HeardEffect, speech: readonly HeardSpeech[]): HeardSpeech | undefined =>
  speech.find((s) => s.spans.some(([a, b]) => Math.min(b, e.end) > Math.max(a, e.start)));

/** One effect against the speech it lies under or beside. */
const levelProblem = (e: HeardEffect, speech: readonly HeardSpeech[], voiceLevel: number | undefined, fps: number): Problem | undefined => {
  const at = 'tracks.' + e.id, under = onSpeech(e, speech);
  if (under) {
    const heard = e.level === undefined ? undefined : e.level - (e.lead ? 0 : SFX_DUCK_DB);
    if (heard === undefined || under.level === undefined) {
      return e.lead && e.cue !== 'impact'
        ? warning(at + '.lead', 'The effect "' + e.id + '" (' + seconds(e.start, fps) + ') keeps its level ("lead") over a spoken line: an effect does not cover speech.', 'Remove "lead" so that it comes down under the words, or move it off the line; only an impact may lead over speech.')
        : undefined;
    }
    const gap = under.level - heard, gain = round(e.gain - Math.ceil(CLEAR_DB - gap));
    const said = 'The effect "' + e.id + '" (' + seconds(e.start, fps) + ') is heard at about ' + round(heard) + ' LUFS over a spoken line at about ' + round(under.level) + ' LUFS' + (e.lead ? ' (it keeps its level: "lead")' : ' (after its ' + SFX_DUCK_DB + ' dB duck)');
    const fix = 'Lower it to "gain": ' + gain + ' or less' + (e.lead ? ', or remove "lead"' : '') + ', or move it off the words.';
    if (gap < COVER_DB) return error(at + '.gain', said + ': it covers the words.', fix);
    if (gap < CLEAR_DB) return warning(at + '.gain', said + ': less than ' + CLEAR_DB + ' dB under the words, it competes with them.', fix);
    return undefined;
  }
  if (e.level === undefined || voiceLevel === undefined || e.level - voiceLevel <= ABOVE_VOICE_DB) return undefined;
  return warning('tracks.' + e.id + '.gain', 'The effect "' + e.id + '" (' + seconds(e.start, fps) + ') is about ' + round(e.level - voiceLevel) + ' dB louder than the voice-over (' + round(e.level) + ' against ' + round(voiceLevel) + ' LUFS): it jumps out of the video.', 'Lower it to "gain": ' + round(e.gain - Math.ceil(e.level - voiceLevel)) + ' or less: an effect marks what is seen and stays at or under the voice.');
};

/** The stretches where more than BUSY_COUNT effects start within BUSY_SECONDS: one warning each. */
const busyProblems = (effects: readonly HeardEffect[], fps: number): Problem[] => {
  const starts = effects.map((e) => e.start).sort((a, b) => a - b), window = BUSY_SECONDS * fps, out: Problem[] = [];
  for (let i = 0; i < starts.length; i++) {
    const from = starts[i] ?? 0;
    let j = i;
    while (j + 1 < starts.length && (starts[j + 1] ?? 0) < from + window) j++;
    if (j - i + 1 <= BUSY_COUNT) continue;
    out.push(warning('tracks', (j - i + 1) + ' effects start between ' + seconds(from, fps) + ' and ' + seconds(starts[j] ?? from, fps) + ': more than about one a second over ' + BUSY_SECONDS + ' s is heard as clutter, and the moments that matter no longer stand out.', 'Keep the effects of the main moments (the cuts, the hits, the reveals that carry the story) and drop the rest; a row of small moves takes one sound, not one each.'));
    while (i + 1 < starts.length && (starts[i + 1] ?? 0) < from + window) i++;
  }
  return out;
};

/** The rules on effects already gathered (pure). voiceLevel: the voice-over's level, for effects away from speech. */
export const effectLevelProblems = (effects: readonly HeardEffect[], speech: readonly HeardSpeech[], fps: number, voiceLevel?: number): Problem[] => [
  ...effects.flatMap((e) => levelProblem(e, speech, voiceLevel, fps) ?? []),
  ...busyProblems(effects, fps),
];

/** Measurements of files, kept for the run of the program (preview builds again on every edit). */
const measured = new Map<string, { seconds?: number; level?: number }>();

const key = async (rt: Runtime, file: string, what: string): Promise<string | undefined> => {
  const st = await rt.fs.stat(file);
  return st?.isFile ? what + ':' + file + ':' + st.size + ':' + st.mtimeMs : undefined;
};

/** The length of a sound file and the level of its loudest 0.4 s (dBFS, close to LUFS for a short hit); needs ffmpeg. */
const effectFacts = async (rt: Runtime, file: string): Promise<{ seconds?: number; level?: number }> => {
  const k = await key(rt, file, 'effect');
  if (!k || !rt.programs) return {};
  const known = measured.get(k);
  if (known) return known;
  const rate = 8000, pcm = await decodeMono(rt, file, rate).catch(() => undefined);
  if (!pcm?.length) return {};
  const win = Math.min(pcm.length, Math.round(0.4 * rate));
  let level = -Infinity;
  for (let i = 0; i + win <= pcm.length; i += Math.max(1, Math.round(win / 4))) level = Math.max(level, rmsDb(pcm, i, i + win));
  const facts = { seconds: pcm.length / rate, ...(Number.isFinite(level) ? { level } : {}) };
  measured.set(k, facts);
  return facts;
};

const voiceLevelOf = async (rt: Runtime, file: string): Promise<number | undefined> => {
  const k = await key(rt, file, 'voice');
  if (!k || !rt.programs) return undefined;
  if (measured.has(k)) return measured.get(k)?.level;
  const level = await integratedLoudness(rt, file).catch(() => undefined);
  measured.set(k, level === undefined ? {} : { level });
  return level;
};

/** The catalogue id of an effect's file: its material's "effect", else the record `sfx get` wrote beside it. */
const catalogueId = async (rt: Runtime, file: string, effect: string | undefined): Promise<string | undefined> => {
  if (effect) return effect;
  const record = await rt.fs.readText(file + '.sfx.json').then((t) => JSON.parse(t) as { source?: unknown; id?: unknown }, () => undefined);
  return record?.source === 'catalogue' && typeof record.id === 'string' ? record.id : undefined;
};

/** The effects of a resolved project as the mix plays them. dir: the project directory, absolute. */
const heardEffects = async (rt: Runtime, dir: string, project: Project, r: Resolved, cat: SfxCatalogue | undefined): Promise<HeardEffect[]> => {
  const tracks = project.tracks.filter((t): t is AudioTrack => t.type === 'audio' && t.role === 'sfx');
  const out: HeardEffect[] = [];
  for (const t of tracks) {
    const item = r.audio.find((a) => a.id === t.id);
    const m = project.materials.find((x) => x.id === t.material);
    if (!item || !m?.file) continue;
    const file = rt.path.resolve(dir, m.file);
    const id = await catalogueId(rt, file, m.effect);
    const s = id && cat ? soundById(cat, id) : undefined;
    const facts = s ? { seconds: s.seconds, level: s.loudness.lufs } : await effectFacts(rt, file);
    const end = item.end ?? item.start + Math.max(1, Math.round((facts.seconds ?? 0.5) * r.canvas.fps));
    out.push({ id: t.id, start: item.start, end, gain: t.gain ?? 0, lead: t.lead === true, ...(facts.level !== undefined ? { level: facts.level + (t.gain ?? 0) } : {}), ...(t.cue ? { cue: t.cue } : {}) });
  }
  return out;
};

/** The sound check of a project's effects (role "sfx"); nothing without effects. dir: the project directory, absolute. */
export const effectLevels = async (rt: Runtime, dir: string, project: Project, r: Resolved): Promise<Problem[]> => {
  if (!project.tracks.some((t) => t.type === 'audio' && t.role === 'sfx')) return [];
  const cat = await readSfxCatalogue(rt).catch(() => undefined);
  const effects = await heardEffects(rt, dir, project, r, cat);
  const voices = project.tracks.filter((t): t is AudioTrack => t.type === 'audio' && t.role === 'voice');
  const levels: number[] = [];
  for (const v of voices) {
    const file = project.materials.find((m) => m.id === v.material)?.file;
    const level = file ? await voiceLevelOf(rt, rt.path.resolve(dir, file)) : undefined;
    if (level !== undefined) levels.push(level + (v.gain ?? 0));
  }
  // The quietest voice is the one an effect covers first.
  const voiceLevel = levels.length ? Math.min(...levels) : undefined;
  const speech: HeardSpeech[] = [
    { spans: r.speech?.voice ?? [], ...(voiceLevel !== undefined ? { level: voiceLevel } : {}) },
    { spans: (r.speech?.dialogue ?? []).flatMap((d) => d.spans) },
  ];
  return effectLevelProblems(effects, speech, r.canvas.fps, voiceLevel);
};
