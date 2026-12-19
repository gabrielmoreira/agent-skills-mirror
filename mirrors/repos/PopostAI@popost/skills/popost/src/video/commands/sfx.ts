/**
 * `popost video sfx list` and `get`: the effects catalogue (sfx/catalogue.ts), free sound effects (CC0) served from
 * popost.ai's public storage. `list` filters it by cue name or category; `get` brings one sound into a project (its
 * file under assets/sfx/, the record of where it came from, a material of video.json) through a cache every project
 * shares, held to the catalogue's sha256. A project that names an effect by id alone gets it at render.
 */
import { printJson } from '../../core/util';
import type { Runtime } from '../../runtime';
import { findSounds, nearIds, readSfxCatalogue, soundById, type SfxCatalogue, type SfxSound } from '../sfx/catalogue';
import { cachedSound, sfxCacheDir, SfxUnavailable } from '../sfx/cache';
import { putEffect } from '../sfx/project';
import { getKept, keptSounds, MINE } from '../sfx/library';
import { command, userPath, VideoCommandError, type Commands } from './shared';
import { place } from './sfx-place';
import { extract, keep } from './sfx-extract';

/** What list shows of a sound: enough to choose one. */
const brief = (s: SfxSound): Record<string, unknown> => ({ id: s.id, cues: s.cues, category: s.category, seconds: s.seconds, sync: s.sync, tier: s.loudness.tier, description: s.description });

const catalogue = async (rt: Runtime): Promise<SfxCatalogue> => readSfxCatalogue(rt).catch((e: unknown) => { throw new VideoCommandError(e instanceof Error ? e.message : String(e)); });

const list = command(
  'the sound effects of the catalogue (free, CC0, served from popost.ai): id, the cue names each serves, category, length, the second in it that meets the event ("sync") and how loud it is; filtered by cue name or category. Lists; fetches nothing',
  {
    options: [
      { flag: '--cue', metavar: 'NAME', help: 'only the sounds that serve this cue name (a scene\'s cues: popost video scene cues <project>), e.g. whoosh, pop, click, type, impact, riser, ding' },
      { flag: '--category', metavar: 'NAME', help: 'only this category: whoosh, pop, click, typing, impact, riser, ding, shimmer, glitch, shutter, paper, tick, sting' },
      { flag: '--full', kind: 'flag', help: 'every field of each sound: its address, sha256, peak, loudness, the gain it suits under a voice and the lengths of event it fits' },
    ],
  },
  async (args, rt) => {
    const cat = await catalogue(rt);
    const cue = args.string('cue'), category = args.string('category');
    const found = findSounds(cat, { ...(cue ? { cue } : {}), ...(category ? { category } : {}) });
    // The user's own sounds (kept from references) beside the pack, by the same cue.
    const mine = (await keptSounds(rt)).filter((k) => !category && (!cue || k.cue === cue)).map((k) => ({ id: k.id, ...(k.cue ? { cue: k.cue } : {}), seconds: Math.round((k.end - k.start) * 1000) / 1000, kept: k.kept.at, from: 'a reference (for your own re-makes)' }));
    const cues = [...new Set(cat.sounds.flatMap((s) => s.cues))].sort();
    const categories = [...new Set(cat.sounds.map((s) => s.category))].sort();
    printJson(rt, {
      ok: true, total: found.length, of: cat.sounds.length, licence: cat.source.licence, source: cat.source.name + ' ' + cat.source.version,
      sounds: args.flag('full') ? found : found.map(brief), ...(mine.length ? { mine } : {}),
      ...(found.length ? { next: 'popost video sfx get <id> <project> brings one into the project (file, record, material); "at" of its track is the frame of the event minus its "sync" in frames' } : { cues, categories, next: 'no sound has that ' + (cue ? 'cue name' : 'category') + ': choose one of these' }),
    });
  },
);

/** The frame rate of the project in dir, for the example track; 30 when it has none yet. */
const fpsOf = async (rt: Runtime, dir: string): Promise<number> => {
  const json = await rt.fs.readText(rt.path.join(dir, 'video.json')).then((t) => JSON.parse(t) as { canvas?: { fps?: unknown } }, () => undefined);
  return typeof json?.canvas?.fps === 'number' && json.canvas.fps > 0 ? json.canvas.fps : 30;
};

const get = command(
  'bring a sound effect of the catalogue into a video project: downloaded once into a cache every project shares (then served from it, also offline), checked against the catalogue\'s sha256, written to <project>/assets/sfx/ with the record of where it came from, and added to video.json as a material. Without a project it only fills the cache. A sound of your own library (mine-<name>, kept by sfx keep) is copied from there',
  {
    positionals: [
      { name: 'id', help: 'the id of the sound (popost video sfx list), or mine-<name> for one you kept' },
      { name: 'project-dir', required: false, help: 'the directory that holds video.json; left out: the sound only goes into the cache' },
    ],
  },
  async (args, rt) => {
    const id = args.req('id');
    if (id.startsWith(MINE)) {
      const project = args.string('project-dir');
      if (!project) throw new VideoCommandError('A kept sound goes into a project: popost video sfx get ' + id + ' <project>.');
      const got = await getKept(rt, userPath(rt, project), id).catch((e: unknown) => { throw new VideoCommandError(e instanceof Error ? e.message : String(e)); });
      printJson(rt, { ok: true, id, ...got, next: 'Add the track to "tracks" with "at" on the frame of the event; it is a sound taken from a reference, for the user\'s own re-make only.' });
      return;
    }
    const cat = await catalogue(rt);
    const s = soundById(cat, id);
    if (!s) { const near = nearIds(cat, id); throw new VideoCommandError('The effects catalogue has no sound "' + id + '".' + (near.length ? ' Sounds of that kind: ' + near.join(', ') + '.' : '') + ' popost video sfx list shows them all.'); }
    const project = args.string('project-dir');
    try {
      if (!project) {
        const c = await cachedSound(rt, s);
        printJson(rt, { ok: true, id: s.id, from: c.from, cache: c.file, licence: s.licence, next: 'popost video sfx get ' + s.id + ' <project> puts it into a project' });
        return;
      }
      const dir = userPath(rt, project);
      const put = await putEffect(rt, dir, s);
      const sync = Math.round(s.sync * (await fpsOf(rt, dir)));
      const track = put.material ? { id: 'sfx-<n>', type: 'audio', material: put.material, role: 'sfx', at: '<frame of the event' + (sync ? ' - ' + sync : '') + '>', cue: s.cues[0] } : undefined;
      printJson(rt, {
        ok: true, id: s.id, file: put.file, from: put.from, cache: sfxCacheDir(rt), licence: s.licence, seconds: s.seconds, syncFrames: sync,
        ...(put.material ? { material: put.material, added: put.added, track } : { note: 'no video.json in ' + project + ' yet: add the material { "id": "sfx-' + s.id + '", "kind": "audio", "file": "' + put.file + '", "effect": "' + s.id + '" } when you write it' }),
        next: 'Add the track to "tracks" with "at" on the frame the sound meets its event, less its sync (' + sync + ' frames); popost video check holds it to the speech.',
      });
    } catch (e) {
      if (e instanceof SfxUnavailable) throw new VideoCommandError(e.message + (e.message.includes('sha256') ? '' : ' Run it again once the network is back: a sound fetched once is kept for every project.'));
      throw e;
    }
  },
);

export const sfxCommands: Commands = { list, get, place, extract, keep };
