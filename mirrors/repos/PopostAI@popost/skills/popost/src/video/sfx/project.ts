/**
 * Effects in a project. A material names a sound of the catalogue by its id ("effect"); its file is where the sound
 * lies in the project (assets/sfx/<id>.<ext> when "file" is left out). `sfx get` brings a sound in: from the shared
 * cache (cache.ts), into the project's assets, with the record of where it came from (music/provenance.ts,
 * <file>.sfx.json), and as a material of video.json. The build step fills in the files of such materials, and render,
 * preview and draft export fetch the ones that are missing, so a project whose effects are named by id alone renders
 * on any machine.
 */
import { sha256 } from '../../core/util';
import type { Runtime } from '../../runtime';
import { effectRecorded, writeEffectRecord } from '../music/provenance';
import { error } from '../project/check-common';
import type { Material, Problem, Project } from '../types';
import { effectPath, nearIds, readSfxCatalogue, soundById, type SfxCatalogue, type SfxSound } from './catalogue';
import { cachedSound, SfxUnavailable } from './cache';

/** The material id of a sound brought in by `sfx get`. */
export const effectMaterialId = (id: string): string => 'sfx-' + id;

/** Writes the sound's bytes at file (absolute) unless the file there is already the sound, and its record. */
const lay = async (rt: Runtime, file: string, s: SfxSound, bytes: Uint8Array): Promise<void> => {
  const there = await rt.fs.readFile(file).catch(() => undefined);
  if (!there || sha256(there) !== s.sha256) await rt.fs.writeFile(file, bytes);
  if (!(await effectRecorded(rt, file))) await writeEffectRecord(rt, file, { source: 'catalogue', id: s.id });
};

/** A material id that no other material of the project has. */
const freeId = (materials: readonly Material[], wanted: string): string => {
  let id = wanted;
  for (let n = 2; materials.some((m) => m.id === id); n++) id = wanted + '-' + n;
  return id;
};

export interface PutEffect {
  /** The file in the project, from the project directory. */
  file: string;
  /** The material of video.json that plays it; undefined when the directory has no video.json yet. */
  material?: string;
  /** Whether the material was added now (false: it was there). */
  added: boolean;
  from: 'cache' | 'download';
}

/** Lays a sound of the catalogue at file (from the project directory dir, absolute) with its record, through the cache. */
export const layEffect = async (rt: Runtime, dir: string, s: SfxSound, file = effectPath(s)): Promise<'cache' | 'download'> => {
  const { bytes, from } = await cachedSound(rt, s);
  await rt.fs.mkdir(rt.path.dirname(rt.path.join(dir, file)));
  await lay(rt, rt.path.join(dir, file), s, bytes);
  return from;
};

/** Brings a sound of the catalogue into the project in dir (absolute): its file, its record and its material. */
export const putEffect = async (rt: Runtime, dir: string, s: SfxSound): Promise<PutEffect> => {
  const jsonFile = rt.path.join(dir, 'video.json');
  const json = await rt.fs.readText(jsonFile).then((t) => JSON.parse(t) as { materials?: Material[] }, () => undefined);
  const materials = Array.isArray(json?.materials) ? json.materials : [];
  const had = materials.find((m) => m.kind === 'audio' && m.effect === s.id);
  const file = had?.file ?? effectPath(s);
  const from = await layEffect(rt, dir, s, file);
  if (!json) return { file, added: false, from };
  if (had) return { file, material: had.id, added: false, from };
  const material: Material = { id: freeId(materials, effectMaterialId(s.id)), kind: 'audio', file, effect: s.id };
  await rt.fs.writeFile(jsonFile, JSON.stringify({ ...json, materials: [...materials, material] }, null, 2) + '\n');
  return { file, material: material.id, added: true, from };
};

const UNKNOWN_FIX = 'popost video sfx list shows the ids (--cue <name> for the sounds of one cue).';

/**
 * The project with the file of every effect material filled in (assets/sfx/<id>.<ext> when it has none), and the
 * problems of the materials that name an effect: one of another kind than audio, an id the catalogue does not have.
 * The catalogue is read only when a material names an effect.
 */
export const withEffectFiles = async (rt: Runtime, project: Project): Promise<{ project: Project; problems: Problem[] }> => {
  if (!project.materials.some((m) => m.effect !== undefined)) return { project, problems: [] };
  const cat = await readSfxCatalogue(rt);
  const problems: Problem[] = [];
  const materials = project.materials.map((m, i): Material => {
    if (m.effect === undefined) return m;
    const at = 'materials[' + i + '].effect';
    if (m.kind !== 'audio') { problems.push(error(at, 'Material "' + m.id + '" names the effect "' + m.effect + '", and it is of kind "' + m.kind + '": an effect is a sound.', 'Write "kind": "audio", or remove "effect".')); return m; }
    const s = soundById(cat, m.effect);
    if (!s) { const near = nearIds(cat, m.effect); problems.push(error(at, 'The effects catalogue has no sound "' + m.effect + '" (material "' + m.id + '").', (near.length ? 'Sounds of that kind: ' + near.join(', ') + '. ' : '') + UNKNOWN_FIX)); return m; }
    return m.file ? m : { ...m, file: effectPath(s) };
  });
  return { project: { ...project, materials }, problems };
};

/**
 * Fetches the sounds of the effect materials whose file is not in the project (dir: absolute) from the cache or the
 * catalogue, with their records; a file that is there and is the catalogue's sound gets its record when it has none.
 * Run on a project withEffectFiles filled in. fetched: the ids fetched now.
 */
export const fetchEffects = async (rt: Runtime, dir: string, project: Project, cat?: SfxCatalogue): Promise<{ fetched: string[]; problems: Problem[] }> => {
  const named = project.materials.flatMap((m, i) => (m.kind === 'audio' && m.effect && m.file ? [{ m, i, file: m.file, effect: m.effect }] : []));
  if (!named.length) return { fetched: [], problems: [] };
  const catalogue = cat ?? await readSfxCatalogue(rt);
  const fetched: string[] = [], problems: Problem[] = [];
  for (const { m, i, file, effect } of named) {
    const s = soundById(catalogue, effect);
    const full = rt.path.resolve(dir, file);
    if (!s) continue;
    const there = await rt.fs.readFile(full).catch(() => undefined);
    if (there) {
      if (sha256(there) === s.sha256 && !(await effectRecorded(rt, full))) await writeEffectRecord(rt, full, { source: 'catalogue', id: s.id });
      continue;
    }
    try {
      const { bytes } = await cachedSound(rt, s);
      await rt.fs.mkdir(rt.path.dirname(full));
      await lay(rt, full, s, bytes);
      fetched.push(s.id);
    } catch (e) {
      if (!(e instanceof SfxUnavailable)) throw e;
      problems.push(error('materials[' + i + '].effect', e.message + ' Material "' + m.id + '" has no file at ' + file + '.', 'Run the render again once the network is back, or popost video sfx get ' + s.id + ' <project> on a connected machine: a sound fetched once is kept for every project.'));
    }
  }
  return { fetched, problems };
};
