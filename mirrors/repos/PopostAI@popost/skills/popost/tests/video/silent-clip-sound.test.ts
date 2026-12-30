/**
 * A silent clip with a voice sample, and a finished film without a sound. A clip ordered without its sound that is sent
 * with a reference sound pays for a voice nobody hears: it is refused before anything is uploaded or priced
 * (sound/modes.ts, SILENT_WITH_SOUND). A project whose reference has sound and that plays none is a warning while it is
 * built and an error before the render (project/check-soundless.ts).
 */
import { describe, expect, it } from 'vitest';
import { createMemoryFileSystem, createTestRuntime, runCli, type TestRuntime } from '../../src/testing/memory';
import { checkRequests, type MaterialRequest } from '../../src/video/generate/index';
import type { SoundFacts } from '../../src/video/sound/reading';
import { FACTS_FORMAT, FACTS_VERSION, sourceSounds } from '../../src/video/template/facts';
import { soundlessFilmProblems } from '../../src/video/project/check-soundless';
import { cli, type Json } from '../image-helpers';
import { fakeAudioPrograms, wav } from './hosted-fake';
import { scene } from './video-api-fake';

describe('a silent clip with a voice sample', () => {
  const body = { prompt: 'the owner says hello', seconds: 5, audio: false, audios: ['/work/voice.wav'] };
  const order = async (env: Record<string, string>, more: Json = {}) => {
    const s = await scene(env);
    await s.rt.fs.writeFile('/work/voice.wav', wav({ seconds: 3 }));
    await s.rt.fs.writeFile('/work/req.json', JSON.stringify({ ...body, ...more }));
    return { ...s, r: await cli(s.rt, 'video', 'generate', 'video', '/work/req.json', '/work/out.mp4') };
  };

  it('is refused by generate before anything is uploaded, priced or charged, with what to write', async () => {
    for (const [env, more] of [[{ POPOST_GEN_MAX_CREDITS: '100' }, {}], [{}, {}], [{}, { priceOnly: true }]] as const) {
      const { r, stub, api } = await order(env, more);
      expect(r.code).toBe(2);
      expect(r.stderr).toMatch(/ordered without a sound and has a reference sound.*leave "audio": false out.*Nothing was sent/);
      for (const path of ['/videos/uploads', '/videos/quote', '/videos/generations']) expect(stub.calls('POST', path)).toHaveLength(0);
      expect(api.balance).toBe(500);
    }
  });

  it('is made when only one of the two is asked for', async () => {
    const { audio: _a, ...heard } = body, { audios: _s, ...silent } = body;
    for (const request of [heard, silent]) {
      const s = await scene({ POPOST_GEN_MAX_CREDITS: '100' });
      await s.rt.fs.writeFile('/work/voice.wav', wav({ seconds: 3 }));
      await s.rt.fs.writeFile('/work/req.json', JSON.stringify(request));
      expect((await cli(s.rt, 'video', 'generate', 'video', '/work/req.json', '/work/out.mp4')).code).toBe(0);
    }
  });

  it('is refused in a list for materials, and left alone once the clip is there', async () => {
    const rt = createTestRuntime({ files: { '/work/p/assets/voice.wav': wav({ seconds: 3 }) } });
    const list = (more: object): MaterialRequest[] => [{ file: 'assets/a.mp4', prompt: 'a kettle on a stove', seconds: 5, cast: [], sound: 'silent', ...more }];
    expect(await checkRequests(rt, list({ audios: ['assets/voice.wav'] }), '/work/p')).toMatchObject([{ level: 'error', at: '[0].audios', fix: expect.stringContaining('put the lines into "speech"') }]);
    expect(await checkRequests(rt, list({}), '/work/p')).toEqual([]);
    await rt.fs.writeFile('/work/p/assets/a.mp4', new Uint8Array([1]));
    expect(await checkRequests(rt, list({ audios: ['assets/voice.wav'] }), '/work/p')).toEqual([]);
  });
});

describe('a finished film without a sound', () => {
  // The commands want local programs; none of these projects has a file one would read.
  const NO_TOOLS = fakeAudioPrograms(createMemoryFileSystem().fs).programs;
  const project = { version: 1, canvas: { width: 180, height: 320, fps: 30 }, materials: [], segments: [{ id: 's0', frames: 60, base: { color: '#101010' } }], tracks: [] };
  const facts = (more: object): string => JSON.stringify({ format: FACTS_FORMAT, version: FACTS_VERSION, template: { dir: '../template', name: 't', label: 't', measure: '0' }, canvas: project.canvas, shots: [], ...more });
  // As template fill leaves a project: the record says whether the reference sounds, the structure's measurement never does.
  const remake = async (sound: boolean, plan?: object): Promise<TestRuntime> => createTestRuntime({ programs: NO_TOOLS, files: {
    '/work/p/video.json': JSON.stringify(project), '/work/p/reference.facts.json': facts({ sound }),
    '/work/p/reference.measure.json': JSON.stringify({ version: 1, source: { hasAudio: false, frames: 60, fps: 30, duration: 2 } }),
    ...(plan ? { '/work/p/music-plan.json': JSON.stringify({ version: 1, music: 'none', ...plan }) } : {}),
  } });
  const mute = (problems: unknown): Json[] => (problems as Json[]).filter((p) => String(p.message).startsWith('The video plays no sound at all'));

  it('is a warning in check and an error in preflight, whatever the music plan claims the clips bring', async () => {
    const rt = await remake(true, { clipMusic: [{ clip: 'all', basis: 'model-native', why: 'the clips make their sound' }] });
    await runCli(rt, ['video', 'check', 'p']);
    expect(mute(rt.json().problems)).toMatchObject([{ level: 'warning' }]);
    expect((await runCli(rt, ['video', 'preflight', 'p', '--no-browser'])).code).toBe(2);
    const last = rt.json();
    expect(mute(last.problems)).toMatchObject([{ level: 'error', fix: expect.stringContaining('--project p --silent-end') }]);
    expect(last.counts).toMatchObject({ sound: 1 });
  });

  it('is not rendered, and nothing is written', async () => {
    const rt = await remake(true);
    expect((await runCli(rt, ['video', 'render', 'p', '--out', 'out.mp4'])).code).toBe(2);
    expect(rt.json()).toMatchObject({ ok: false, error: expect.stringContaining('plays no sound at all'), next: expect.stringContaining('--draft') });
    expect(await rt.fs.stat('/work/out.mp4')).toBeNull();
  });

  it('is fine when the reference is silent, when silence is on record as wanted, and in a project of no reference', async () => {
    const silent = { audio: [] }, ask = { shown: 'p', final: true };
    expect(await soundlessFilmProblems(await remake(true), '/work/p', silent, ask)).toHaveLength(1);
    expect(await soundlessFilmProblems(await remake(false), '/work/p', silent, ask)).toEqual([]);
    expect(await soundlessFilmProblems(await remake(true, { silentEnd: 'make it without sound' }), '/work/p', silent, ask)).toEqual([]);
    expect(await soundlessFilmProblems(createTestRuntime(), '/work/p', silent, ask)).toEqual([]);
    // One sound anywhere is a sound: its level and its end are other checks' matter.
    const one = { audio: [{ id: 'a', src: 'a.mp3', start: 0, gain: 0 }] };
    expect(await soundlessFilmProblems(await remake(true), '/work/p', one, ask)).toEqual([]);
    // Effects alone are not: they are placed on every re-make, also on one whose people lost their voices.
    const tracks = (role: 'sfx' | 'music') => ({ tracks: [{ id: 'a', type: 'audio' as const, material: 'm', role }] });
    const [p] = await soundlessFilmProblems(await remake(true), '/work/p', one, { ...ask, project: tracks('sfx') });
    expect(p?.message).toContain('plays no sound at all but its 1 effect, and its reference has lines or music');
    expect(await soundlessFilmProblems(await remake(true), '/work/p', one, { ...ask, project: tracks('music') })).toEqual([]);
  });

  it('asks the template of a project filled before the record said whether the reference sounds', async () => {
    const older = (template?: object) => createTestRuntime({ files: { '/work/p/reference.facts.json': facts({}), ...(template ? { '/work/template/template.json': JSON.stringify(template) } : {}) } });
    const found = async (template?: object): Promise<number> => (await soundlessFilmProblems(older(template), '/work/p', { audio: [] }, { shown: 'p', final: true })).length;
    expect(await found({ speech: { status: 'transcribed', kinds: ['on-camera'] } })).toBe(1);
    expect(await found({ speech: { status: 'transcribed', kinds: ['fragments'] } })).toBe(0);
    expect(await found({ speech: { status: 'silent', kinds: ['none'] } })).toBe(0);
    expect(await found()).toBe(0);
  });

  it('knows a reference with a sound from what was read of it', () => {
    const nothing = { music: 'no', ambience: 'no', sfx: 'no' } as SoundFacts;
    expect(sourceSounds({ speech: { status: 'transcribed', kinds: ['on-camera'] }, sound: nothing })).toBe(true);
    expect(sourceSounds({ speech: { status: 'transcribed', kinds: ['none'] }, sound: { ...nothing, music: 'yes' } })).toBe(true);
    expect(sourceSounds({ speech: { status: 'skipped', kinds: ['unknown'] }, sound: { ...nothing, music: 'likely' } })).toBe(true);
    // Nothing a re-make has to carry: the sound of a place, effects, a few exclamations, or nothing known at all.
    expect(sourceSounds({ speech: { status: 'transcribed', kinds: ['fragments'] }, sound: { ...nothing, ambience: 'yes', sfx: 'yes' } })).toBe(false);
    expect(sourceSounds({ speech: { status: 'skipped', kinds: ['unknown'] }, sound: { ...nothing, music: 'unknown' } })).toBe(false);
    // A sound track that holds nothing, and no sound track at all.
    expect(sourceSounds({ speech: { status: 'transcribed', kinds: ['none'] }, sound: nothing })).toBe(false);
    expect(sourceSounds({ speech: { status: 'silent', kinds: ['none'] } })).toBe(false);
    expect(sourceSounds({})).toBeUndefined();
  });

  it('names the clips nobody hears', async () => {
    const footage = { a: { src: 'assets/clip-01.mp4', fps: 24, frames: 96 }, b: { src: 'assets/clip-02.mp4', fps: 24, frames: 96 } };
    const [p] = await soundlessFilmProblems(await remake(true), '/work/p', { audio: [], footage }, { shown: 'p', final: true });
    expect(p?.message).toContain('None of its clips is heard (assets/clip-01.mp4, assets/clip-02.mp4)');
  });
});
