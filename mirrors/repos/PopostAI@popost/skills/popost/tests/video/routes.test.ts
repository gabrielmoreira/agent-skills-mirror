/**
 * How the living things of a mixed shot are made (template/routes.ts): which shots need a decision, which method suits
 * them, what a fill must show for it, and the record that the commands write and template fill waits for.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createDiskRuntime } from '../../src/testing/disk';
import { runCli } from '../../src/testing/memory';
import { readElements } from '../../src/video/elements/read';
import { checkRequests, type MaterialRequest } from '../../src/video/generate/index';
import { readMusicPlan } from '../../src/video/music/provenance';
import type { Matter } from '../../src/video/elements/types';
import { openRoutes, routeFillProblems } from '../../src/video/template/routes';
import { templateFrom } from '../../src/video/template/structure';
import type { Template, TemplateLayer } from '../../src/video/template/types';
import type { Box, Measure } from '../../src/video/types';

const rt = await createDiskRuntime();
afterAll(async () => { await rt.cleanup(); });
const at = (...p: string[]): string => path.join(rt.dir, ...p);
const put = async (file: string, value: unknown): Promise<void> => { await mkdir(path.dirname(at(file)), { recursive: true }); await writeFile(at(file), typeof value === 'string' ? value : JSON.stringify(value)); };

const shot = (index: number, start: number, end: number) => ({ index, start, end, camera: { kind: 'static' as const, zoomPerS: 0, panPerS: [0, 0] as [number, number], confidence: 1 }, background: '#eeeeee', palette: [{ hex: '#eeeeee', share: 0.9 }], events: [] });
const MEASURE: Measure = {
  version: 1, source: { width: 1280, height: 720, fps: 30, frames: 180, duration: 6, hasAudio: false },
  boundaries: [{ frame: 60, kind: 'cut', start: 59, end: 60, confidence: 1 }, { frame: 120, kind: 'cut', start: 119, end: 120, confidence: 1 }],
  shots: [shot(0, 0, 60), shot(1, 60, 120), shot(2, 120, 180)], rhythm: { step: 3, change: Array.from({ length: 60 }, () => 0.01) }, signature: { every: 3, width: 16, height: 16, count: 0, data: '' },
};
const layer = (id: string, kind: string, box: Box, matter?: Matter, content = 'what ' + id + ' shows') => ({ id, kind, box, look: 'a look for ' + id, content, role: 'design', ...(matter ? { matter } : {}) });
const ground = layer('ground', 'ground', [0, 0, 1, 1], 'flat');
/** Lettering only; a hand over lettering; filmed footage of a hand. */
const ELEMENTS = {
  shots: [
    { shot: 1, time: [0, 2], job: 'hook', layout: 'a word on a flat ground', layers: [ground, layer('word', 'title', [0.2, 0.4, 0.6, 0.2], 'flat')] },
    { shot: 2, time: [2, 4], job: 'demo', layout: 'a word on a flat ground with a hand', transitionIn: { kind: 'cut' }, layers: [ground, layer('word', 'title', [0.2, 0.4, 0.4, 0.2], 'flat'), layer('hand', 'object', [0.5, 0.4, 0.5, 0.4], 'live', 'a hand that presses the word')] },
    { shot: 3, time: [4, 6], job: 'end', layout: 'full-frame footage', transitionIn: { kind: 'cut' }, layers: [layer('film', 'footage', [0, 0, 1, 1], 'live')] },
  ],
};
const CLI = ['video', 'routes'];

describe('which shots need a decision', () => {
  const t = templateFrom({ measure: MEASURE, name: 'x', label: 'x', hash: 'x' });
  const withLayers = (design: Partial<TemplateLayer>[], frame?: 'full' | 'designed'): Template => ({ ...t, shots: t.shots.map((s, k) => (k === 0 ? { ...s, elements: { layout: 'l', ...(frame ? { frame } : {}), design: design as TemplateLayer[], content: [], dropped: [] } } : s)) });

  it('a living thing on a designed ground, and nothing else', () => {
    expect(openRoutes(withLayers([ground, layer('hand', 'object', [0, 0, 0.5, 0.5], 'live')] as never)).map((r) => [r.shot, r.recommended])).toEqual([[1, 'clip']]);
    expect(openRoutes(withLayers([ground, layer('ring', 'object', [0, 0, 0.5, 0.5], 'still')] as never))).toEqual([]);
    expect(openRoutes(withLayers([ground, layer('hand', 'object', [0, 0, 0.5, 0.5])] as never))).toEqual([]);
    expect(openRoutes(withLayers([ground, layer('hand', 'object', [0, 0, 0.5, 0.5], 'live')] as never, 'full'))).toEqual([]);
    expect(openRoutes(withLayers([layer('film', 'footage', [0, 0, 1, 1], 'live')] as never))).toEqual([]);
  });

  it('a fill shows what was chosen: a clip as its base or among its items', () => {
    const routes = openRoutes(withLayers([ground, layer('hand', 'object', [0, 0, 0.5, 0.5], 'live')] as never));
    const errors = (shotFill: unknown, method = 'clip') => routeFillProblems(routes, { 1: method as never }, [shotFill]).map((p) => p.level);
    expect(errors({ scene: 'scenes/a.html' })).toEqual(['error']);
    expect(errors({ picture: 'a.png' })).toEqual(['error']);
    expect(errors({ footage: 'a.mp4', overlay: { scene: 'scenes/a.html' } })).toEqual([]);
    expect(errors({ scene: 'scenes/a.html', items: [{ video: 'a.mp4', box: [0, 0, 1, 1] }] })).toEqual([]);
    expect(errors({ scene: 'scenes/a.html' }, 'scene')).toEqual([]);
    expect(errors({ picture: 'a.png' }, 'picture')).toEqual([]);
  });

  it('a thing that works on the lettering is made together with it, unless a person is in sight', () => {
    const word = layer('word', 'title', [0.2, 0.4, 0.4, 0.2], 'flat');
    const of = (thing: object) => openRoutes(withLayers([ground, word, thing] as never)).map((r) => [r.recommended, r.person ?? false]);
    const hand = layer('hand', 'object', [0.5, 0.4, 0.5, 0.4], 'live');
    expect(of(hand)).toEqual([['clip', false]]);
    expect(of({ ...hand, worksOn: ['word'] })).toEqual([['follow', false]]);
    expect(of({ ...hand, worksOn: ['gone'] })).toEqual([['clip', false]]);
    expect(of({ ...hand, kind: 'person', worksOn: ['word'] })).toEqual([['clip', true]]);
    // A follow clip fills its shot as any other clip does, and a drawing does not.
    const routes = openRoutes(withLayers([ground, word, { ...hand, worksOn: ['word'] }] as never));
    expect(routeFillProblems(routes, { 1: 'follow' }, [{ footage: 'a.mp4' }])).toEqual([]);
    expect(routeFillProblems(routes, { 1: 'follow' }, [{ picture: 'a.png' }])).toHaveLength(1);
  });

  it('"worksOn" is a list of layer ids, and is kept', () => {
    const copy = (worksOn: unknown) => { const c = JSON.parse(JSON.stringify(ELEMENTS)) as typeof ELEMENTS; Object.assign(c.shots[1]?.layers[2] as object, { worksOn }); return readElements(c); };
    expect(copy('word').problems.map((x) => x.at)).toEqual(['shots[1].layers[2].worksOn']);
    expect(copy(['word']).problems).toEqual([]);
    expect(copy(['word']).elements.shots[1]?.layers[2]?.worksOn).toEqual(['word']);
  });

  it('"matter" is one of three words', () => {
    const bad = JSON.parse(JSON.stringify(ELEMENTS)) as typeof ELEMENTS;
    (bad.shots[1]?.layers[2] as { matter: string }).matter = 'alive';
    expect(readElements(bad).problems.map((p) => p.at)).toEqual(['shots[1].layers[2].matter']);
    expect(readElements(ELEMENTS).elements.shots[1]?.layers[2]?.matter).toBe('live');
  });
});

describe('popost video routes, and the fill that waits for it', () => {
  const fill = async (second: unknown) => {
    await put('fill.json', { shots: [{ color: '#111111' }, second, { color: '#222222' }], captions: [] });
    const r = await runCli(rt, ['video', 'template', 'fill', 'tpl', '--fill', 'fill.json', '--out', 'project']);
    return { code: r.code, json: rt.json() as { confirm?: { reason: string; shots: unknown[] }; problems?: { at: string; level: string }[] } };
  };
  beforeAll(async () => {
    await put('ref/measure.json', MEASURE);
    await put('ref/elements.json', ELEMENTS);
    await put('project/scenes/a.html', '<!doctype html><html><body><div>word</div></body></html>');
    const r = await runCli(rt, ['video', 'template', 'save', 'ref', '--out', 'tpl', '--name', 'word']);
    expect(r.code, r.stdout + r.stderr).toBe(0);
  });

  it('stops with exit code 3 before anything is written, and names the shot', async () => {
    const r = await fill({ scene: 'scenes/a.html' });
    expect(r.code).toBe(3);
    expect(r.json.confirm).toMatchObject({ reason: 'routes', shots: [{ shot: 2, live: ['a hand that presses the word'], recommended: 'clip' }] });
    await expect(readFile(at('project/video.json'))).rejects.toThrow();
  });

  it('show says which method suits a shot and why, and confirm needs to know who decided', async () => {
    expect((await runCli(rt, [...CLI, 'show', 'project', '--template', 'tpl'])).code).toBe(0);
    expect(rt.json()).toMatchObject({ shots: [{ shot: 2, recommended: 'clip', why: expect.stringContaining('shares the page') }] });
    for (const wrong of [[], ['--quote', 'yes', '--unattended', 'me'], ['--quote', 'yes', '--shot', '1=scene'], ['--quote', 'yes', '--shot', '2=draw'], ['--unattended', 'the brief', '--shot', '2=scene'], ['--unattended', 'the brief', '--shot', '2=follow'], ['--judged', 'cheaper', '--shot', '2=scene'], ['--judged', 'a', '--quote', 'b']])
      expect((await runCli(rt, [...CLI, 'confirm', 'project', '--template', 'tpl', ...wrong])).code, wrong.join(' ')).toBe(2);
  });

  it('holds the fill to a clip once the recommended method was agreed', async () => {
    expect((await runCli(rt, [...CLI, 'confirm', 'project', '--template', 'tpl', '--unattended', 'the brief: go on without asking'])).code).toBe(0);
    expect(JSON.parse(await readFile(at('project/production/routes.json'), 'utf8'))).toMatchObject({ by: 'unattended', shots: { 2: { method: 'clip' } } });
    const r = await fill({ scene: 'scenes/a.html' });
    expect([r.code, r.json.problems?.filter((p) => p.level === 'error').map((p) => p.at)]).toEqual([2, ['shots[1]']]);
  });

  it('has the clips of such a shot make the sound: no reference soundtrack is proposed, and a mute list is refused', async () => {
    const clip = (n: number, more: object = {}): MaterialRequest => ({ file: 'assets/h' + n + '.mp4', prompt: 'A hand pinches the empty page.', seconds: 5, cast: [], ...more });
    const mute = [clip(1, { sound: 'silent' }), clip(2, { sound: 'silent' })], dir = at('project');
    expect(await checkRequests(rt, mute, dir)).toMatchObject([{ level: 'error', at: '(root)', fix: expect.stringContaining('--native-clips') }]);
    expect(await checkRequests(rt, [clip(1), clip(2, { sound: 'silent' })], dir)).toEqual([]);
    expect(await checkRequests(rt, mute, at('elsewhere'))).toEqual([]);
    // The words on the screen, read by a voice: nobody is in the picture who says them.
    const spoken = clip(1, { speech: { mode: 'native', language: 'zh-CN', lines: [{ speaker: 'reader', text: '天天日更，我压力很大', at: 0.2, to: 2.4, offscreen: true }] } });
    expect(await checkRequests(rt, [spoken, clip(2)], dir)).toEqual([]);
    // Without --music the plan is the clips' own sound, and a video that is silent on purpose says so.
    expect((await runCli(rt, ['video', 'music', 'plan', '--project', 'project'])).code).toBe(0);
    expect(await readMusicPlan(rt, dir)).toMatchObject({ music: 'none', clipMusic: [{ basis: 'model-native' }] });
    expect(await checkRequests(rt, mute, dir)).toHaveLength(1);
    expect((await runCli(rt, ['video', 'music', 'plan', '--project', 'project', '--silent-end', 'the reference has no sound'])).code).toBe(0);
    expect(await checkRequests(rt, mute, dir)).toEqual([]);
  });

  it('records what the Agent decided from the frames, without a question', async () => {
    const r = await runCli(rt, [...CLI, 'confirm', 'project', '--template', 'tpl', '--judged', 'the hand rolls the word up', '--shot', '2=follow']);
    expect(r.code).toBe(0);
    expect(rt.json()).toMatchObject({ by: 'agent', shots: { 2: 'follow' }, sound: expect.stringContaining('--native-clips'), follow: expect.stringContaining('--as-is') });
    expect((await fill({ scene: 'scenes/a.html' })).code).toBe(2);
  });

  it('draws it in code when the user chose that', async () => {
    expect((await runCli(rt, [...CLI, 'confirm', 'project', '--template', 'tpl', '--quote', 'draw it, no clips', '--shot', '2=scene'])).code).toBe(0);
    expect((await fill({ scene: 'scenes/a.html' })).code).toBe(0);
  });

  it('asks again when the reference\'s living things changed', async () => {
    const t = JSON.parse(await readFile(at('tpl/template.json'), 'utf8')) as Template;
    const hand = t.shots[1]?.elements?.design.find((l) => l.id === 'hand');
    if (hand) hand.content = 'a hand that holds a product';
    await put('tpl/template.json', t);
    expect((await fill({ scene: 'scenes/a.html' })).code).toBe(3);
  });
});
