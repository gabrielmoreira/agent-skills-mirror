/**
 * `popost video sfx place <project>`: an effects track from the project's own events (sfx/place.ts): the cues its
 * scenes declare, the transitions no cue marks, and caption reveals when the reading says the reference sounds them.
 * It follows the reading of the reference (video-sound.md, R5): where the reading says the reference has no effects,
 * it places none unless the user asked (--asked "<their words>"); where nobody listened, it sounds the cues and the
 * transitions and leaves the caption reveals silent. Running it again replaces the
 * items it placed before and keeps every item placed by hand. --dry-run writes nothing.
 */
import { printJson } from '../../core/util';
import type { Runtime } from '../../runtime';
import { buildPage } from '../compile/index';
import { readingFor, type Reading } from '../music/plan';
import { formatProblems } from '../project/check';
import { readCues } from '../scene/cues';
import type { Material, Track } from '../types';
import { readSfxCatalogue, soundById, effectPath, type SfxSound } from '../sfx/catalogue';
import { readCandidates, type ReferenceSound } from '../sfx/extract';
import { SfxUnavailable } from '../sfx/cache';
import { candidatesOf, DENSITIES, DENSITY, LAG_FRAMES, planEffects, type Density, type Placed, type Skipped } from '../sfx/place';
import { effectMaterialId, layEffect } from '../sfx/project';
import { command, userPath, VideoCommandError } from './shared';

/** The note that marks the items this command placed: the ones a run replaces. */
export const PLACED_NOTE = 'placed by popost video sfx place';
const FROM_REFERENCE = ['reference.facts.json', 'reference.measure.json'];

/** The caption cues the reference's effects name: typing (keys, clicks of a keyboard) and pops. */
const soundedBy = (reading: Reading | undefined): Set<string> => {
  if (reading?.facts.sfx !== 'yes') return new Set();
  const said = reading.facts.effects.map((e) => e.kind + ' ' + e.what).join(' ');
  return new Set([...(/typ|keyboard|key ?stroke|keys/i.test(said) ? ['type'] : []), ...(/\bpops?\b|bubble/i.test(said) ? ['pop'] : [])]);
};

/** Why nothing is placed without the user's words, from the reading; undefined when the reading has effects or there is none to follow. */
const heldBack = async (rt: Runtime, dir: string, reading: Reading | undefined): Promise<string | undefined> => {
  if (reading?.facts.sfx === 'yes') return undefined;
  if (reading?.facts.sfx === 'no') return 'the reading of the reference says it has no sound effects (' + reading.from + ')';
  // Nobody listened: the project's own events are sounded all the same (its cues and transitions); only what a
  // listener would add (which caption reveals sound) is left out.
  if (reading) return undefined;
  const made = await Promise.all(FROM_REFERENCE.map((f) => rt.fs.stat(rt.path.join(dir, f))));
  return made.some(Boolean) ? 'the project was made from a reference and no reading of its sound was found (give --reading <what describe wrote, or the template>)' : undefined;
};

const r2 = (v: number): number => Math.round(v * 100) / 100;
const meetsAt = (p: Placed, fps: number): number => r2((p.frame + LAG_FRAMES) / fps);
/** seconds: where its file starts; meets: where the sound meets its picture (the frame to look at). */
const shown = (p: Placed, fps: number): Record<string, unknown> => ({ at: p.at, seconds: r2(p.at / fps), meets: meetsAt(p, fps), cue: p.cue, sound: p.sound, gain: p.db, from: p.from, what: p.what });
const count = (skipped: readonly Skipped[]): Record<string, number> => skipped.reduce<Record<string, number>>((n, s) => ({ ...n, [s.why]: (n[s.why] ?? 0) + 1 }), {});

/** A sound cut from the reference, as the planner takes a sound: its kind as its cue, its onset as the moment it meets the event. */
const asSound = (c: ReferenceSound & { cue: string }): SfxSound => ({
  id: c.id, cues: [c.cue], category: c.cue, name: c.id, description: c.what ?? '', url: 'https://localhost/' + c.file, sha256: c.audioSha256, bytes: 0,
  seconds: c.end - c.start, channels: 2, sync: c.at - c.start, meets: 'onset', peak: c.at - c.start, loudness: { lufs: c.levelDb, truePeakDb: 0, tier: 'reference' }, underVoiceDb: -3, licence: 'reference',
});

/** The tracks and materials of video.json with the placed effects instead of the ones placed before. files: the file of each sound; catalogue: whether it is the catalogue's. */
const withPlaced = (json: { materials?: Material[]; tracks?: Track[] }, placed: readonly Placed[], files: ReadonlyMap<string, { file: string; catalogue: boolean }>): { materials: Material[]; tracks: Track[]; removed: number } => {
  const tracks = (json.tracks ?? []).filter((t) => !(t.type === 'audio' && t.role === 'sfx' && t.note === PLACED_NOTE));
  const removed = (json.tracks ?? []).length - tracks.length;
  const materials = [...(json.materials ?? [])];
  const ids = new Set(tracks.map((t) => t.id));
  const materialOf = (sound: string): string => {
    const f = files.get(sound) as { file: string; catalogue: boolean };
    const had = materials.find((m) => m.kind === 'audio' && (m.effect === sound || (!m.effect && m.file === f.file)));
    if (had) return had.id;
    let id = effectMaterialId(sound);
    for (let n = 2; materials.some((m) => m.id === id); n++) id = effectMaterialId(sound) + '-' + n;
    materials.push({ id, kind: 'audio', file: f.file, ...(f.catalogue ? { effect: sound } : {}), note: PLACED_NOTE });
    return id;
  };
  let n = 0;
  const fresh = placed.map((p): Track => {
    let id = 'sfx-placed-' + ++n;
    while (ids.has(id)) id = 'sfx-placed-' + ++n;
    return { id, type: 'audio', material: materialOf(p.sound), role: 'sfx', at: p.at, gain: p.db, cue: p.cue, note: PLACED_NOTE };
  });
  const all = [...tracks, ...fresh];
  // The materials it added that no track plays any more go with the items that played them.
  const used = new Set(all.flatMap((t) => (t.type === 'audio' ? [t.material] : [])));
  return { materials: materials.filter((m) => m.note !== PLACED_NOTE || used.has(m.id)), tracks: all, removed };
};


export const PLACED_FILE = 'sfx-placed.json';
export type PlaceOptions = { density: Density; reading?: string; asked?: string; captions?: boolean; prefer?: 'catalogue' | 'reference'; dryRun?: boolean };

/** The options of the last sfx place of a project, when it placed effects: template fill places them again with these. */
export const placedOptions = async (rt: Runtime, dir: string): Promise<PlaceOptions | undefined> => {
  const v = await rt.fs.readText(rt.path.join(dir, PLACED_FILE)).then((t) => JSON.parse(t) as Partial<PlaceOptions>, () => undefined);
  if (!v || !DENSITIES.includes(v.density as Density)) return undefined;
  return { density: v.density as Density, ...(typeof v.reading === 'string' ? { reading: v.reading } : {}), ...(typeof v.asked === 'string' ? { asked: v.asked } : {}), ...(v.captions ? { captions: true } : {}), ...(v.prefer === 'reference' ? { prefer: 'reference' as const } : {}) };
};

export const placeEffects = async (rt: Runtime, dir: string, o: PlaceOptions, label: string = dir): Promise<Record<string, unknown>> => {
    const density = o.density;
    const given = o.reading;
    const reading = await readingFor(rt, dir, given);
    if (given !== undefined && !reading) throw new VideoCommandError('No reading of the sound is in ' + given + ': give what describe wrote (with its sound.json) or a template saved after describe read the sound.');
    const asked = o.asked?.trim();
    const held = asked ? undefined : await heldBack(rt, dir, reading);
    if (held) {
      // The decision is on record all the same: the project check does not ask for a placement that was held back.
      if (!o.dryRun) await rt.fs.writeFile(rt.path.join(dir, PLACED_FILE), JSON.stringify({ version: 1, density, ...(given ? { reading: given } : {}) }, null, 2) + '\n');
      return { ok: true, placed: 0, why: 'Nothing placed: ' + held + '. Effects follow the reading of the reference (video-sound.md, R5).', next: 'Only when the user asks for effects: popost video sfx place ' + label + ' --asked "<their words>"' };
    }
    const cues = await readCues(rt, dir);
    const built = await buildPage(rt, dir);
    const r = built.resolved;
    if (!r || built.problems.some((p) => p.level === 'error')) throw new VideoCommandError('The project has errors; correct them first (popost video check):\n' + formatProblems(built.problems.filter((p) => p.level === 'error')));
    const cat = await readSfxCatalogue(rt);
    const sounded = o.captions ? new Set(['type', 'pop']) : soundedBy(reading);
    const found = candidatesOf(r, cues.cues, sounded, DENSITY[density].least);
    const speech = [...(r.speech?.voice ?? []), ...(r.speech?.dialogue ?? []).flatMap((d) => d.spans)];
    const seed = JSON.stringify([r.canvas, r.segments.map((s) => s.id)]);
    const fromRef = o.prefer === 'reference' ? (await readCandidates(rt, dir)).filter((c): c is ReferenceSound & { cue: string } => typeof c.cue === 'string') : [];
    if (o.prefer === 'reference' && !fromRef.length) throw new VideoCommandError('The project has no sound taken from the reference with a kind: run popost video sfx extract ' + label + ' --reference <video> --reading <what describe wrote> first (a kind comes from the sound analysis), or place from the catalogue.');
    const preferred = fromRef.map(asSound);
    const plan = planEffects({ fps: r.canvas.fps, total: r.frames, candidates: found.candidates, speech, catalogue: cat, seed, density, preferred });
    const skipped = [...found.skipped, ...plan.skipped].sort((a, b) => a.frame - b.frame);
    const summary = {
      density, ...(preferred.length ? { preferred: preferred.length, fromReference: plan.placed.filter((p) => fromRef.some((c) => c.id === p.sound)).length } : {}), cuesRead: cues.from, sceneCues: cues.cues.length, transitions: found.candidates.filter((c) => c.from === 'transition').length + found.skipped.length, captions: found.candidates.filter((c) => c.from === 'caption').length,
      placed: plan.placed.length, skipped: skipped.length, skippedBy: count(skipped), ...(asked ? { asked } : {}), ...(reading ? { reading: reading.from } : {}),
      effects: plan.placed.map((p) => shown(p, r.canvas.fps)),
      skips: skipped.slice(0, 40).map((s) => ({ seconds: r2(s.frame / r.canvas.fps), cue: s.cue, from: s.from, why: s.why, ...(s.note ? { note: s.note } : {}) })),
    };
    if (o.dryRun) return { ok: true, dryRun: true, ...summary, next: 'Run it without --dry-run to write the items; --density low or high thins or fills them.' };
    const jsonFile = rt.path.join(dir, 'video.json');
    const json = JSON.parse(await rt.fs.readText(jsonFile)) as { materials?: Material[]; tracks?: Track[] };
    const files = new Map<string, { file: string; catalogue: boolean }>(), offline: string[] = [];
    for (const id of new Set(plan.placed.map((p) => p.sound))) {
      const ref = fromRef.find((c) => c.id === id);
      if (ref) { files.set(id, { file: ref.file, catalogue: false }); continue; }
      const s = soundById(cat, id);
      if (!s) continue;
      const file = (json.materials ?? []).find((m) => m.kind === 'audio' && m.effect === id)?.file ?? effectPath(s);
      files.set(id, { file, catalogue: true });
      // Fetched now when the network is there; else the render fetches it.
      await layEffect(rt, dir, s, file).catch((e: unknown) => { if (e instanceof SfxUnavailable) offline.push(id); else throw e; });
    }
    const next = withPlaced(json, plan.placed, files);
    await rt.fs.writeFile(jsonFile, JSON.stringify({ ...json, materials: next.materials, tracks: next.tracks }, null, 2) + '\n');
    const after = await buildPage(rt, dir);
    const check = after.problems.filter((p) => p.at.startsWith('tracks.sfx') || p.at === 'tracks');
    // What was asked for is kept, so that template fill, which writes video.json anew, places them again.
    await rt.fs.writeFile(rt.path.join(dir, PLACED_FILE), JSON.stringify({ version: 1, density, ...(given ? { reading: given } : {}), ...(asked ? { asked } : {}), ...(o.captions ? { captions: true } : {}), ...(o.prefer === 'reference' ? { prefer: 'reference' } : {}) }, null, 2) + '\n');
    return {
      ok: true, ...summary, replaced: next.removed, ...(offline.length ? { notFetched: offline, note: 'no network: these are fetched at render' } : {}), ...(check.length ? { check } : {}),
      ...(plan.placed.length ? { look: 'popost video look <the render> --at ' + plan.placed.map((p) => meetsAt(p, r.canvas.fps)).join(',') + ' --out review/sfx' } : {}),
      next: 'Render, then open the frames where the effects meet their pictures (look): at each something moves or lands, or the effect goes (by hand, or --density low for all); items you place or change by hand (without its note) are kept on the next run, until a template fill writes video.json anew.',
    };
};

export const place = command(
  'place sound effects in a project from its own events: the cues its scenes declare (popost video scene cues), the transitions no cue marks, and caption reveals when the reading says the reference sounds them; one sound per cue name from the catalogue (the same for the project every run, a few takes rotated on repeats), never ahead of its picture, none on a spoken line but an impact, a gap kept between effects. Follows the reading: none where the reference has none, unless the user asked. Replaces what it placed before, keeps what was placed by hand',
  {
    positionals: [{ name: 'project-dir', help: 'the directory that holds video.json' }],
    options: [
      { flag: '--density', choices: DENSITIES, default: 'normal', help: 'low: only the strongest moments, 0.8 s apart; normal: the main moves, 0.4 s apart; high: every cue, 0.2 s apart' },
      { flag: '--dry-run', kind: 'flag', help: 'say what it would place and skip, and write nothing' },
      { flag: '--reading', metavar: 'DIR', help: 'what describe wrote (its sound.json) or the template; default the template the project was filled from' },
      { flag: '--asked', metavar: 'WORDS', help: 'the user\'s own words, when the reading says the reference has no effects (or nobody listened) and the user wants them' },
      { flag: '--captions', kind: 'flag', help: 'sound caption reveals (typing, pops) also when the reading does not name such effects (the user asked)' },
      { flag: '--prefer', choices: ['catalogue', 'reference'], default: 'catalogue', help: 'reference: a sound popost video sfx extract cut from the reference, of the same kind, before the catalogue\'s' },
    ],
  },
  async (args, rt) => {
    const reading = args.string('reading');
    const asked = args.string('asked');
    printJson(rt, await placeEffects(rt, userPath(rt, args.req('project-dir')), {
      density: (args.string('density') ?? 'normal') as Density, ...(reading !== undefined ? { reading: userPath(rt, reading) } : {}), ...(asked ? { asked } : {}),
      captions: args.flag('captions'), prefer: args.string('prefer') === 'reference' ? 'reference' : 'catalogue', dryRun: args.flag('dry-run'),
    }, args.req('project-dir')));
  },
);
