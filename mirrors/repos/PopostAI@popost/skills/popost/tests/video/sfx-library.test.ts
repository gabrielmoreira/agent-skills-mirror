/**
 * The effects catalogue in use (T023): `popost video sfx list` filters it, `sfx get` brings a sound into a project
 * through a cache every project shares and holds every byte to the catalogue's sha256, a project that names an effect
 * by id gets it at render (the build step fetches it), and the sound check holds effects to the speech. The catalogue
 * of the list tests is the package's own; the others use a small catalogue of made-up bytes, and the network is a fake.
 */
import { describe, expect, it } from 'vitest';
import { sha256 } from '../../src/core/util';
import { createTestRuntime, mountPackageFiles, runCli, type TestRuntime } from '../../src/testing/memory';
import { buildPage } from '../../src/video/compile/index';
import { CUE_NAMES } from '../../src/video/page/contract';
import { effectLevelProblems, type HeardEffect } from '../../src/video/sfx/levels';
import { withEffectFiles } from '../../src/video/sfx/project';
import type { Project } from '../../src/video/types';

const POP = new TextEncoder().encode('RIFF-pop-made-up-bytes');
const RISER = new TextEncoder().encode('ftyp-riser-made-up-bytes-longer');
const sound = (id: string, cue: string, bytes: Uint8Array, ext: string) => ({
  id, cues: [cue], category: cue, name: id, description: 'A made-up ' + cue + '.', url: 'https://static.popost.ai/sfx/v1/' + id + '-' + sha256(bytes).slice(0, 12) + ext,
  sha256: sha256(bytes), bytes: bytes.length, seconds: 0.2, channels: 2, sync: 0.05, meets: 'hit', peak: 0.05,
  loudness: { lufs: -22, truePeakDb: -6, tier: 'medium' }, underVoiceDb: -2, fitsSeconds: [0.1, 0.4], licence: 'CC0-1.0',
});
const CATALOGUE = { format: 'popost-video-sfx', version: 1, base: 'https://static.popost.ai/sfx/v1/', source: { name: 'Made-up kit', version: '1', homepage: 'https://example.org', commit: '0', licence: 'CC0-1.0' }, sounds: [sound('pop-test', 'pop', POP, '.wav'), sound('riser-test', 'riser', RISER, '.m4a')] };
const CACHE = '/home/u/.cache/popost/sfx';
const POP_CACHED = CACHE + '/pop-test-' + sha256(POP).slice(0, 12) + '.wav';

const project = (materials: Project['materials'], tracks: Project['tracks'] = []): Project => ({
  version: 1, canvas: { width: 320, height: 180, fps: 30 }, materials, segments: [{ id: 's1', frames: 90, base: { color: '#101014' } }], tracks,
});

/** A runtime with the made-up catalogue and a network that serves its bytes (or other bytes, or none). */
const setup = (files: Record<string, string> = {}, env: Record<string, string> = {}) => {
  const net = { offline: false, wrong: false, sent: [] as string[] };
  const rt: TestRuntime = createTestRuntime({
    env: { HOME: '/home/u', ...env },
    // No program is run here: the build only asks how many processors it may use.
    programs: { run: async () => ({ code: 1, stdout: new Uint8Array(), stderr: 'no programs in this test' }), tempDir: async () => '/tmp/x', parallelism: 1 },
    files: { '/skill/assets/video/sfx/catalogue.json': JSON.stringify(CATALOGUE), ...files },
    fetchHandler: (req) => {
      net.sent.push(req.url);
      if (net.offline) throw new TypeError('fetch failed');
      const bytes = net.wrong ? new TextEncoder().encode('not the sound') : req.url.includes('pop-test') ? POP : RISER;
      return new Response(bytes);
    },
  });
  return { rt, net, text: (p: string) => rt.fs.readText(p), exists: async (p: string) => (await rt.fs.stat(p)) !== null };
};

describe('popost video sfx list', () => {
  it('lists the package\'s catalogue by cue name or category; every cue name a scene declares is served', async () => {
    const rt = createTestRuntime();
    await mountPackageFiles(rt.fs, ['assets/video/sfx/catalogue.json']);
    expect((await runCli(rt, ['video', 'sfx', 'list'])).code).toBe(0);
    const all = rt.json() as { total: number; of: number; licence: string; sounds: { id: string; cues: string[]; category: string }[] };
    expect(all.total).toBe(all.of);
    expect(all.licence).toBe('CC0-1.0');
    for (const cue of CUE_NAMES) expect(all.sounds.some((s) => s.cues.includes(cue)), cue).toBe(true);
    await runCli(rt, ['video', 'sfx', 'list', '--cue', 'pop']);
    const pops = rt.json() as typeof all;
    expect(pops.total).toBeGreaterThan(0);
    expect(pops.sounds.every((s) => s.cues.includes('pop'))).toBe(true);
    await runCli(rt, ['video', 'sfx', 'list', '--category', 'whoosh', '--full']);
    const whooshes = rt.json() as { sounds: { category: string; url: string; sha256: string }[] };
    expect(whooshes.sounds.every((s) => s.category === 'whoosh' && s.url.startsWith('https://static.popost.ai/sfx/v1/') && /^[0-9a-f]{64}$/.test(s.sha256))).toBe(true);
    await runCli(rt, ['video', 'sfx', 'list', '--cue', 'trumpet']);
    expect(rt.json()).toMatchObject({ ok: true, total: 0, cues: expect.arrayContaining(['pop', 'whoosh']) });
  });
});

describe('popost video sfx get', () => {
  it('brings a sound into a project: file, record and material; the next project is served from the cache, also offline', async () => {
    const { rt, net, text, exists } = setup({ '/work/p/video.json': JSON.stringify(project([])), '/work/q/video.json': JSON.stringify(project([])) });
    expect((await runCli(rt, ['video', 'sfx', 'get', 'pop-test', 'p'])).code).toBe(0);
    expect(rt.json()).toMatchObject({ ok: true, id: 'pop-test', file: 'assets/sfx/pop-test.wav', material: 'sfx-pop-test', added: true, from: 'download', syncFrames: 2, track: { material: 'sfx-pop-test', role: 'sfx', cue: 'pop' } });
    expect(sha256(await rt.fs.readFile('/work/p/assets/sfx/pop-test.wav'))).toBe(sha256(POP));
    expect(JSON.parse(await text('/work/p/assets/sfx/pop-test.wav.sfx.json'))).toMatchObject({ source: 'catalogue', id: 'pop-test', audioSha256: sha256(POP) });
    expect(JSON.parse(await text('/work/p/video.json')).materials).toEqual([{ id: 'sfx-pop-test', kind: 'audio', file: 'assets/sfx/pop-test.wav', effect: 'pop-test' }]);
    expect(await exists(POP_CACHED)).toBe(true);
    net.offline = true;
    expect((await runCli(rt, ['video', 'sfx', 'get', 'pop-test', 'q'])).code).toBe(0);
    expect(rt.json()).toMatchObject({ from: 'cache', added: true });
    expect((await runCli(rt, ['video', 'sfx', 'get', 'pop-test', 'q'])).code).toBe(0);
    expect(rt.json()).toMatchObject({ from: 'cache', added: false, material: 'sfx-pop-test' });
    expect(JSON.parse(await text('/work/q/video.json')).materials).toHaveLength(1);
    expect(net.sent).toHaveLength(1);
  });

  it('refuses bytes that are not the catalogue\'s and keeps nothing; fetches a damaged cached file again; says when it cannot download', async () => {
    const { rt, net, exists } = setup({ '/work/p/video.json': JSON.stringify(project([])) });
    net.wrong = true;
    expect((await runCli(rt, ['video', 'sfx', 'get', 'pop-test', 'p'])).code).toBe(2);
    expect(String(rt.json().error)).toContain('sha256 differs');
    expect(await exists(POP_CACHED)).toBe(false);
    expect(await exists('/work/p/assets/sfx/pop-test.wav')).toBe(false);
    net.wrong = false;
    await rt.fs.writeFile(POP_CACHED, 'cut short');
    expect((await runCli(rt, ['video', 'sfx', 'get', 'pop-test'])).code).toBe(0);
    expect(rt.json()).toMatchObject({ ok: true, from: 'download', cache: POP_CACHED });
    expect(sha256(await rt.fs.readFile(POP_CACHED))).toBe(sha256(POP));
    net.offline = true;
    expect((await runCli(rt, ['video', 'sfx', 'get', 'riser-test', 'p'])).code).toBe(2);
    expect(String(rt.json().error)).toMatch(/could not be downloaded .*not in the cache yet.*network is back/);
    expect((await runCli(rt, ['video', 'sfx', 'get', 'pop-tset', 'p'])).code).toBe(2);
    expect(String(rt.json().error)).toContain('Sounds of that kind: pop-test');
  });

  it('keeps its cache where POPOST_SFX_DIR says, and puts an .m4a sound under its own extension', async () => {
    const { rt } = setup({ '/work/p/video.json': JSON.stringify(project([])) }, { POPOST_SFX_DIR: '/data/sfx' });
    expect((await runCli(rt, ['video', 'sfx', 'get', 'riser-test', 'p'])).code).toBe(0);
    expect(rt.json()).toMatchObject({ file: 'assets/sfx/riser-test.m4a', cache: '/data/sfx' });
    expect(await rt.fs.stat('/data/sfx/riser-test-' + sha256(RISER).slice(0, 12) + '.m4a')).not.toBeNull();
  });
});

describe('effects named by id in a project', () => {
  const named = project([{ id: 'hit', kind: 'audio', effect: 'pop-test' }], [{ id: 'sfx-1', type: 'audio', material: 'hit', role: 'sfx', at: 30, cue: 'pop' }]);

  it('fill in the file from the catalogue; an id it does not have, or an effect that is not a sound, is an error', async () => {
    const { rt } = setup();
    expect((await withEffectFiles(rt, named)).project.materials[0]).toEqual({ id: 'hit', kind: 'audio', effect: 'pop-test', file: 'assets/sfx/pop-test.wav' });
    const wrong = await withEffectFiles(rt, project([{ id: 'a', kind: 'audio', effect: 'pop-tst' }, { id: 'b', kind: 'image', effect: 'pop-test' }]));
    expect(wrong.problems.map((p) => [p.level, p.at])).toEqual([['error', 'materials[0].effect'], ['error', 'materials[1].effect']]);
    expect(wrong.problems[0]?.fix).toContain('pop-test');
  });

  it('check says the render fetches a missing effect; render, preview and draft export fetch it with its record', async () => {
    const { rt, net, exists } = setup({ '/work/p/video.json': JSON.stringify(named) });
    const checked = await buildPage(rt, 'p');
    expect(checked.problems.filter((p) => p.level === 'error')).toEqual([]);
    expect(checked.problems.find((p) => p.at === 'materials[0].file')).toMatchObject({ level: 'warning', fix: expect.stringContaining('popost video sfx get pop-test') });
    expect(checked.resolved?.audio.map((a) => [a.src, a.start])).toEqual([['assets/sfx/pop-test.wav', 30]]);
    expect(net.sent).toEqual([]);
    const played = await buildPage(rt, 'p', { fetchEffects: true });
    expect(played.problems).toEqual([]);
    expect(sha256(await rt.fs.readFile('/work/p/assets/sfx/pop-test.wav'))).toBe(sha256(POP));
    expect(await exists('/work/p/assets/sfx/pop-test.wav.sfx.json')).toBe(true);
    await buildPage(rt, 'p', { fetchEffects: true });
    expect(net.sent).toHaveLength(1);
  });

  it('a render without the network and without the sound in the cache stops with what to do', async () => {
    const { rt, net } = setup({ '/work/p/video.json': JSON.stringify(named) });
    net.offline = true;
    const built = await buildPage(rt, 'p', { fetchEffects: true });
    expect(built.html).toBeUndefined();
    expect(built.problems.find((p) => p.level === 'error')).toMatchObject({ at: 'materials[0].effect', fix: expect.stringContaining('sfx get pop-test') });
  });

  it('in a project made from a reference, a fetched effect has its record and a file put there by hand does not', async () => {
    const hand = project([{ id: 'hit', kind: 'audio', effect: 'pop-test' }, { id: 'own', kind: 'audio', file: 'assets/sfx/own.wav' }],
      [{ id: 'sfx-1', type: 'audio', material: 'hit', role: 'sfx', at: 30 }, { id: 'sfx-2', type: 'audio', material: 'own', role: 'sfx', at: 60 }]);
    const { rt } = setup({ '/work/p/video.json': JSON.stringify(hand), '/work/p/reference.facts.json': '{}', '/work/p/assets/sfx/own.wav': 'cut from somewhere' });
    const built = await buildPage(rt, 'p', { fetchEffects: true });
    expect(built.problems.filter((p) => p.level === 'error').map((p) => [p.at, p.fix])).toEqual([['tracks.sfx-2', expect.stringContaining('popost video sfx get')]]);
  });
});

describe('effects against the speech (the sound check)', () => {
  const fx = (o: Partial<HeardEffect>): HeardEffect => ({ id: 'a', start: 30, end: 40, gain: 0, lead: false, ...o });
  const voice = [{ spans: [[25, 60]] as [number, number][], level: -16 }];
  const levels = (o: Partial<HeardEffect>) => effectLevelProblems([fx(o)], voice, 30, -16).map((p) => [p.level, p.at]);

  it('over a spoken line: 10 dB under the speech after the duck is clear, closer competes, within 3 dB covers the words', () => {
    expect(levels({ level: -20 })).toEqual([]);
    expect(levels({ level: -14 })).toEqual([['warning', 'tracks.a.gain']]);
    const covering = effectLevelProblems([fx({ level: -12 })], voice, 30, -16);
    expect(covering.map((p) => [p.level, p.at])).toEqual([['error', 'tracks.a.gain']]);
    expect(covering[0]?.fix).toContain('"gain": -8');
    expect(levels({ level: -20, lead: true })).toEqual([['warning', 'tracks.a.gain']]);
  });

  it('a lead effect of unknown level over a line is a warning unless it is an impact; away from speech none jumps above the voice', () => {
    expect(effectLevelProblems([fx({ lead: true, cue: 'whoosh' })], [{ spans: [[25, 60]] }], 30)).toMatchObject([{ level: 'warning', at: 'tracks.a.lead' }]);
    expect(effectLevelProblems([fx({ lead: true, cue: 'impact' })], [{ spans: [[25, 60]] }], 30)).toEqual([]);
    expect(levels({ start: 100, end: 110, level: -10 })).toEqual([['warning', 'tracks.a.gain']]);
    expect(levels({ start: 100, end: 110, level: -14 })).toEqual([]);
  });

  it('more than ten effects starting within ten seconds is one warning for the stretch', () => {
    const row = (n: number) => Array.from({ length: n }, (_v, i) => fx({ id: 'e' + i, start: 200 + i * 27, end: 205 + i * 27 }));
    expect(effectLevelProblems(row(10), [], 30)).toEqual([]);
    expect(effectLevelProblems(row(11), [], 30).map((p) => [p.level, p.at])).toEqual([['warning', 'tracks']]);
    expect(effectLevelProblems(row(30), [], 30).length).toBeGreaterThanOrEqual(1);
  });
});
