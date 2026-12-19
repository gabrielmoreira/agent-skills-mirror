/**
 * `popost video sfx place` (T024): effects from a project's own events. The planner (sfx/place.ts) on made-up events:
 * the density's level, the gap a weaker event gives way in, no effect on a spoken line but an impact, a sound never
 * ahead of its picture, the same sounds for a project on every run and takes rotated on repeats, a cap per ten
 * seconds. The command on projects in memory: it follows the reading, replaces what it placed before, keeps what was
 * placed by hand, and writes nothing on --dry-run. The catalogue is made up; the network is a fake.
 */
import { describe, expect, it } from 'vitest';
import { sha256 } from '../../src/core/util';
import { createTestRuntime, runCli } from '../../src/testing/memory';
import { candidatesOf, LAG_FRAMES, planEffects, takesOf, type Candidate } from '../../src/video/sfx/place';
import type { SfxCatalogue } from '../../src/video/sfx/catalogue';
import type { Resolved } from '../../src/video/types';

const bytesOf = (id: string): Uint8Array<ArrayBuffer> => new TextEncoder().encode('made-up ' + id);
const sound = (id: string, cue: string, o: { lufs?: number; seconds?: number; sync?: number; fits?: [number, number] } = {}) => ({
  id, cues: [cue], category: cue, name: id, description: id, url: 'https://static.popost.ai/sfx/v1/' + id + '-' + sha256(bytesOf(id)).slice(0, 12) + '.wav',
  sha256: sha256(bytesOf(id)), bytes: 10, seconds: o.seconds ?? 0.3, channels: 2, sync: o.sync ?? 0.1, meets: 'hit', peak: 0.1,
  loudness: { lufs: o.lufs ?? -24, truePeakDb: -6, tier: 'soft' }, underVoiceDb: -3, ...(o.fits ? { fitsSeconds: o.fits } : {}), licence: 'CC0-1.0',
});
const CAT: SfxCatalogue = {
  format: 'popost-video-sfx', version: 1, base: 'https://static.popost.ai/sfx/v1/', source: { name: 'Made-up kit', version: '1', homepage: 'https://example.org', commit: '0', licence: 'CC0-1.0' },
  sounds: [
    sound('whoosh-a', 'whoosh', { lufs: -26, fits: [0.1, 0.3] }), sound('whoosh-b', 'whoosh', { lufs: -24, fits: [0.2, 0.5] }), sound('whoosh-c', 'whoosh', { lufs: -21, fits: [0.3, 0.8] }), sound('whoosh-d', 'whoosh', { lufs: -20, fits: [0.6, 1.2] }),
    sound('pop-a', 'pop', { lufs: -26, sync: 0 }), sound('pop-b', 'pop', { lufs: -24, sync: 0 }), sound('pop-c', 'pop', { lufs: -22, sync: 0 }), sound('pop-d', 'pop', { lufs: -20, sync: 0 }),
    sound('impact-a', 'impact', { lufs: -20, seconds: 0.5 }), sound('type-a', 'type', { seconds: 0.8 }), sound('type-b', 'type', { seconds: 1.5 }),
  ],
};
const ev = (frame: number, cue: string, gain: number, from: Candidate['from'] = 'scene'): Candidate => ({ frame, cue, gain, from, what: cue + '@' + frame });
const plan = (candidates: Candidate[], o: { speech?: [number, number][]; density?: 'low' | 'normal' | 'high'; seed?: string } = {}) =>
  planEffects({ fps: 30, total: 900, candidates, speech: o.speech ?? [], catalogue: CAT, seed: o.seed ?? 'project-1', density: o.density ?? 'normal' });

describe('the planner', () => {
  it('leaves quiet cues silent by density, and a weaker event near a stronger one gives way to it', () => {
    const cues = [ev(30, 'pop', 0.3), ev(60, 'pop', 0.45), ev(66, 'whoosh', 0.5), ev(120, 'pop', 0.65)];
    const normal = plan(cues);
    expect(normal.placed.map((p) => p.frame)).toEqual([66, 120]);
    expect(normal.skipped.map((s) => [s.frame, s.why])).toEqual([[30, 'quiet'], [60, 'gap']]);
    expect(plan(cues, { density: 'high' }).placed.map((p) => p.frame)).toEqual([30, 60, 66, 120]);
    expect(plan(cues, { density: 'low' }).placed.map((p) => p.frame)).toEqual([66, 120]);
  });

  it('puts the moment a sound meets its event one frame after the event, never before; gain from the weight and the density', () => {
    const [p] = plan([ev(100, 'whoosh', 0.5)]).placed;
    const s = CAT.sounds.find((x) => x.id === p?.sound);
    expect(p?.at).toBe(100 + LAG_FRAMES - Math.round((s?.sync ?? 0) * 30));
    expect(p?.db).toBeCloseTo(20 * Math.log10(0.5 * 0.85), 1);
  });

  it('keeps effects off spoken lines except an impact, which comes down by the gain it suits under a voice', () => {
    const r = plan([ev(100, 'pop', 0.6), ev(200, 'impact', 0.9)], { speech: [[90, 230]] });
    expect(r.skipped.map((s) => [s.frame, s.why])).toEqual([[100, 'speech']]);
    expect(r.placed.map((p) => [p.frame, p.db])).toEqual([[200, Math.round((20 * Math.log10(0.9 * 0.85) - 3) * 10) / 10]]);
  });

  it('chooses the same sounds for a project on every run, rotates takes on repeats, and fits a transition by its length', () => {
    const row = [100, 200, 300, 400].map((f) => ev(f, 'pop', 0.5));
    const once = plan(row).placed.map((p) => p.sound), again = plan(row).placed.map((p) => p.sound);
    expect(again).toEqual(once);
    expect(new Set(once.slice(0, 2)).size).toBe(2);
    expect([once[2], once[3]]).toEqual([once[0], once[1]]);
    expect(takesOf(CAT, 'whoosh', 0.6, 'p', 0.7).map((s) => s.id).sort()).toEqual(['whoosh-c', 'whoosh-d']);
    expect(takesOf(CAT, 'type', 0.3, 'p').length).toBe(2);
  });

  it('starts at most the density\'s number of effects within ten seconds, the strongest first', () => {
    const row = Array.from({ length: 12 }, (_v, i) => ev(30 + i * 24, 'pop', i === 11 ? 0.9 : 0.5));
    const r = plan(row);
    expect(r.placed).toHaveLength(8);
    expect(r.placed.some((p) => p.gain === 0.9)).toBe(true);
    expect(r.skipped.filter((s) => s.why === 'busy')).toHaveLength(4);
  });

  it('finds transitions no scene cue marks, skips soft ones, and sounds caption reveals only when asked', () => {
    const r = { canvas: { width: 320, height: 180, fps: 30 }, frames: 300, segments: [
      { id: 'a', index: 0, start: 0, end: 100 },
      { id: 'b', index: 1, start: 100, end: 200, transition: { kind: 'slide', a: 94, frames: 12 } },
      { id: 'c', index: 2, start: 200, end: 300, transition: { kind: 'fade', a: 190, frames: 20 } },
    ], items: [{ id: 'cap#0', start: 210, end: 260, enter: { preset: 'type', frames: 24 }, cue: { track: 'cap', index: 0 } }] } as unknown as Resolved;
    const plain = candidatesOf(r, [], new Set());
    expect(plain.candidates.map((c) => [c.frame, c.cue, c.from])).toEqual([[100, 'whoosh', 'transition']]);
    expect(plain.candidates[0]?.seconds).toBeCloseTo(0.4);
    expect(plain.skipped.map((s) => [s.cue, s.why])).toEqual([['fade', 'soft']]);
    const marked = candidatesOf(r, [{ frame: 98, cue: 'swish', gain: 0.5, segment: 'b' }], new Set(['type']));
    expect(marked.skipped.map((s) => s.why)).toEqual(['marked', 'soft']);
    expect(marked.candidates.map((c) => [c.frame, c.cue, c.from])).toEqual([[98, 'swish', 'scene'], [210, 'type', 'caption']]);
    // A tick inside the slide does not stand for the move, nor a cue too quiet to sound at the density: the slide keeps its whoosh.
    const ticked = candidatesOf(r, [{ frame: 102, cue: 'tick', gain: 0.3, segment: 'b' }], new Set());
    expect(ticked.candidates.map((c) => [c.frame, c.cue])).toEqual([[100, 'whoosh'], [102, 'tick']]);
    const low = candidatesOf(r, [{ frame: 98, cue: 'swish', gain: 0.45, segment: 'b' }], new Set(), 0.5);
    expect(low.candidates.map((c) => [c.frame, c.cue])).toEqual([[98, 'swish'], [100, 'whoosh']]);
  });
});

const project = (tracks: unknown[] = []) => ({
  version: 1, canvas: { width: 320, height: 180, fps: 30 }, materials: [],
  segments: [{ id: 's1', frames: 90, base: { color: '#101014' } }, { id: 's2', frames: 90, base: { color: '#202024' }, in: { transition: 'slide', frames: 12 } }, { id: 's3', frames: 90, base: { color: '#303034' }, in: { transition: 'fade', frames: 12 } }],
  tracks: [{ id: 'cap', type: 'caption', box: [0.1, 0.7, 0.8, 0.15], style: 'caption', enter: { preset: 'type' }, cues: [{ text: 'Hello there', during: { segment: 's3', from: 20, to: 70 } }] }, ...tracks],
});
const soundFile = (sfx: 'yes' | 'no' | 'unknown', effects: { at: number; what: string; kind: string }[] = []) => JSON.stringify({ format: 'popost-video-sound', version: 1, analysis: { status: 'done' }, facts: { music: 'no', ambience: 'no', effects, sfx, plan: { music: 'none', sfx, ambience: 'no', says: [] } } });

const setup = (files: Record<string, string>) => {
  const sent: string[] = [];
  const rt = createTestRuntime({
    env: { HOME: '/home/u' },
    programs: { run: async () => ({ code: 1, stdout: new Uint8Array(), stderr: 'no programs in this test' }), tempDir: async () => '/tmp/x', parallelism: 1 },
    files: { '/skill/assets/video/sfx/catalogue.json': JSON.stringify(CAT), ...files },
    fetchHandler: (req) => { sent.push(req.url); const s = CAT.sounds.find((x) => req.url.includes('/' + x.id + '-')); return new Response(s ? bytesOf(s.id) : 'none'); },
  });
  const json = async () => JSON.parse(await rt.fs.readText('/work/p/video.json')) as { tracks: { id: string; note?: string; cue?: string; material: string; at?: number }[]; materials: { id: string; note?: string }[] };
  return { rt, sent, json };
};

describe('popost video sfx place', () => {
  it('places the transition\'s whoosh with its material, replaces it on the next run, keeps an item placed by hand; --dry-run writes nothing', async () => {
    const { rt, json } = setup({ '/work/p/video.json': JSON.stringify(project()) });
    expect((await runCli(rt, ['video', 'sfx', 'place', 'p', '--dry-run'])).code).toBe(0);
    expect(await rt.fs.stat('/work/p/sfx-placed.json')).toBeFalsy();
    expect(rt.json()).toMatchObject({ dryRun: true, placed: 1, transitions: 2, skippedBy: { soft: 1 } });
    expect((await json()).tracks).toHaveLength(1);
    expect((await runCli(rt, ['video', 'sfx', 'place', 'p'])).code).toBe(0);
    expect(rt.json()).toMatchObject({ ok: true, placed: 1, replaced: 0, effects: [{ cue: 'whoosh', from: 'transition' }] });
    // A dry run records nothing; a placement records its options, which template fill places the effects again with.
    expect(JSON.parse(await rt.fs.readText('/work/p/sfx-placed.json'))).toEqual({ version: 1, density: 'normal' });
    const first = await json();
    const placed = first.tracks.filter((t) => t.note === 'placed by popost video sfx place');
    expect(placed.map((t) => [t.id, t.cue])).toEqual([['sfx-placed-1', 'whoosh']]);
    expect(first.materials).toEqual([expect.objectContaining({ kind: 'audio', effect: expect.stringMatching(/^whoosh-/), note: 'placed by popost video sfx place' })]);
    expect(await rt.fs.stat('/work/p/' + (first.materials[0] as unknown as { file: string }).file)).not.toBeNull();
    first.tracks.push({ id: 'mine', type: 'audio', material: first.materials[0]?.id, role: 'sfx', at: 200, cue: 'pop' } as never);
    await rt.fs.writeFile('/work/p/video.json', JSON.stringify(first));
    expect((await runCli(rt, ['video', 'sfx', 'place', 'p', '--captions'])).code).toBe(0);
    expect(rt.json()).toMatchObject({ placed: 2, replaced: 1 });
    expect((await json()).tracks.map((t) => t.id)).toEqual(['cap', 'mine', 'sfx-placed-1', 'sfx-placed-2']);
  });

  it('follows the reading: none where the reference has no effects or nobody listened, unless the user asked; captions sounded when the reference types', async () => {
    const files = { '/work/p/video.json': JSON.stringify(project()), '/work/p/reference.facts.json': '{}', '/work/no/sound.json': soundFile('no'), '/work/unheard/sound.json': soundFile('unknown'), '/work/yes/sound.json': soundFile('yes', [{ at: 1, what: 'keyboard typing', kind: 'typing' }]) };
    const { rt, json } = setup(files);
    expect((await runCli(rt, ['video', 'sfx', 'place', 'p'])).code).toBe(0);
    expect(rt.json()).toMatchObject({ placed: 0, why: expect.stringContaining('no reading of its sound was found') });
    expect((await runCli(rt, ['video', 'sfx', 'place', 'p', '--reading', 'no'])).code).toBe(0);
    expect(rt.json()).toMatchObject({ placed: 0, why: expect.stringContaining('says it has no sound effects'), next: expect.stringContaining('--asked') });
    expect((await json()).tracks).toHaveLength(1);
    expect((await runCli(rt, ['video', 'sfx', 'place', 'p', '--reading', 'no', '--asked', 'add some whooshes please'])).code).toBe(0);
    expect(rt.json()).toMatchObject({ placed: 1, asked: 'add some whooshes please' });
    // Nobody listened: the project's own events are sounded, the caption reveals are not.
    expect((await runCli(rt, ['video', 'sfx', 'place', 'p', '--reading', 'unheard'])).code).toBe(0);
    expect(rt.json()).toMatchObject({ placed: 1, captions: 0 });
    expect((await runCli(rt, ['video', 'sfx', 'place', 'p', '--reading', 'yes'])).code).toBe(0);
    expect(rt.json()).toMatchObject({ placed: 2, captions: 1, replaced: 1 });
  });

  it('a project with errors is refused with them', async () => {
    const { rt } = setup({ '/work/p/video.json': JSON.stringify({ ...project(), segments: [] }) });
    expect((await runCli(rt, ['video', 'sfx', 'place', 'p'])).code).toBe(2);
  });
});
