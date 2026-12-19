/**
 * The user's own sounds on this machine (~/.local/share/popost/sfx, or POPOST_SFX_LIBRARY): a sound cut from a
 * reference that the user wants again for similar pictures, kept with its receipt (popost video sfx keep). It is
 * listed beside the catalogue (sfx list) and brought into another project by its id, "mine-<name>" (sfx get). It keeps
 * the receipt of where it came from, and like every sound taken from a reference it never leaves the machine.
 */
import { sha256 } from '../../core/util';
import { homeDir } from '../../providers/paths';
import type { Runtime } from '../../runtime';
import { EFFECT_RECEIPT } from '../music/provenance';
import type { Material } from '../types';
import type { ReferenceSound } from './extract';

export const MINE = 'mine-';
export const sfxLibraryDir = (rt: Runtime): string => rt.env.POPOST_SFX_LIBRARY || rt.path.join(homeDir(rt), '.local', 'share', 'popost', 'sfx');

/** A kept sound: the receipt it had, its id in the library, and when and under which name and cue it was kept. */
export interface KeptSound extends ReferenceSound { kept: { at: string; name: string; from: string; cue?: string } }

const slug = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

/** Copies a candidate (file: absolute, with its receipt) into the library under a name (default: its cue and id). */
export const keepSound = async (rt: Runtime, file: string, o: { name?: string; cue?: string } = {}): Promise<KeptSound> => {
  const receipt = await rt.fs.readText(file + EFFECT_RECEIPT).then((t) => JSON.parse(t) as ReferenceSound, () => undefined);
  if (receipt?.source !== 'reference') throw new Error(rt.path.basename(file) + ' has no receipt of a sound taken from a reference (' + rt.path.basename(file) + EFFECT_RECEIPT + '): only what popost video sfx extract cut is kept here.');
  const bytes = await rt.fs.readFile(file);
  if (sha256(bytes) !== receipt.audioSha256) throw new Error(rt.path.basename(file) + ' changed after it was cut (its sha256 is not the receipt\'s): extract it again.');
  const cue = o.cue ?? receipt.cue;
  const name = slug(o.name ?? [cue, receipt.id].filter(Boolean).join('-')) || slug(receipt.id);
  const lib = sfxLibraryDir(rt), out = rt.path.join(lib, name + '.wav');
  if (await rt.fs.stat(out)) throw new Error('The library already has a sound named "' + name + '": give another --name.');
  const kept: KeptSound = { ...receipt, id: MINE + name, file: name + '.wav', ...(cue ? { cue } : {}), kept: { at: rt.now().toISOString(), name, from: receipt.id, ...(cue ? { cue } : {}) } };
  await rt.fs.mkdir(lib);
  await rt.fs.writeFile(out, bytes);
  await rt.fs.writeFile(out + EFFECT_RECEIPT, JSON.stringify(kept, null, 2) + '\n');
  return kept;
};

/** The sounds of the library, by name; [] without one. */
export const keptSounds = async (rt: Runtime): Promise<KeptSound[]> => {
  const lib = sfxLibraryDir(rt);
  const names = (await rt.fs.stat(lib))?.isDirectory ? await rt.fs.readdir(lib) : [];
  const out: KeptSound[] = [];
  for (const n of names.filter((x) => x.endsWith('.wav' + EFFECT_RECEIPT))) {
    const r = await rt.fs.readText(rt.path.join(lib, n)).then((t) => JSON.parse(t) as KeptSound, () => undefined);
    if (r?.id?.startsWith(MINE) && r.kept) out.push(r);
  }
  return out;
};

/** Brings a kept sound into the project in dir (absolute): assets/sfx/mine/<name>.wav, its receipt, and a material. */
export const getKept = async (rt: Runtime, dir: string, id: string): Promise<{ file: string; material?: string; added: boolean }> => {
  const k = (await keptSounds(rt)).find((x) => x.id === id);
  if (!k) throw new Error('The library has no sound "' + id + '" (popost video sfx list shows yours under "mine").');
  const bytes = await rt.fs.readFile(rt.path.join(sfxLibraryDir(rt), k.file));
  const file = 'assets/sfx/mine/' + k.kept.name + '.wav', full = rt.path.join(dir, file);
  await rt.fs.mkdir(rt.path.dirname(full));
  await rt.fs.writeFile(full, bytes);
  await rt.fs.writeFile(full + EFFECT_RECEIPT, JSON.stringify({ ...k, file }, null, 2) + '\n');
  const jsonFile = rt.path.join(dir, 'video.json');
  const json = await rt.fs.readText(jsonFile).then((t) => JSON.parse(t) as { materials?: Material[] }, () => undefined);
  if (!json) return { file, added: false };
  const materials = Array.isArray(json.materials) ? json.materials : [];
  const had = materials.find((m) => m.file === file);
  if (had) return { file, material: had.id, added: false };
  let mid = 'sfx-' + id;
  for (let n = 2; materials.some((m) => m.id === mid); n++) mid = 'sfx-' + id + '-' + n;
  await rt.fs.writeFile(jsonFile, JSON.stringify({ ...json, materials: [...materials, { id: mid, kind: 'audio', file }] }, null, 2) + '\n');
  return { file, material: mid, added: true };
};
