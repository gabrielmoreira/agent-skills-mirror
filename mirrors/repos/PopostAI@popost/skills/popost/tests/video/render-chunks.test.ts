import { readdir, readFile, rm, mkdir, utimes, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createDiskRuntime, hasChrome } from '../../src/testing/disk';
import type { Project, Resolved } from '../../src/video/types';
import { hasFfmpeg, runFfmpegOk } from '../../src/video/media/ffmpeg';
import { createTestRuntime } from '../../src/testing/memory';
import { chunkRanges, CHUNK_DIR, frameKey, type KeyContext } from '../../src/video/render/chunks';
import { renderVideo, type RenderVideoOptions } from '../../src/video/render/index';
import { projectDir } from './make-fixtures';

const rt = await createDiskRuntime();
afterAll(async () => { await rt.cleanup(); });
const ready = (await hasFfmpeg(rt)) && hasChrome();

const timeline = (lengths: number[], fps = 30): Resolved => {
  const starts = lengths.map((_, i) => lengths.slice(0, i).reduce((a, b) => a + b, 0));
  return { canvas: { fps }, frames: lengths.reduce((a, b) => a + b, 0), segments: starts.map((start) => ({ start })) } as unknown as Resolved;
};

describe('render chunks: one a shot', () => {
  it('cuts at each segment, and joins a chunk shorter than a second to the next (the last to the one before)', () => {
    expect(chunkRanges(timeline([20, 40, 30]))).toEqual([[0, 60], [60, 90]]);
    expect(chunkRanges(timeline([40, 10, 40]))).toEqual([[0, 40], [40, 90]]);
    expect(chunkRanges(timeline([40, 40, 10]))).toEqual([[0, 40], [40, 90]]);
    expect(chunkRanges(timeline([10]))).toEqual([[0, 10]]);
    expect(chunkRanges(timeline([30, 30, 30]))).toEqual([[0, 30], [30, 60], [60, 90]]);
  });

  it('splits a long shot every four seconds from its start, so a longer shot changes only its last chunk', () => {
    expect(chunkRanges(timeline([254]))).toEqual([[0, 120], [120, 254]]);
    expect(chunkRanges(timeline([260]))).toEqual([[0, 120], [120, 260]]);
    expect(chunkRanges(timeline([149]))).toEqual([[0, 149]]);
    expect(chunkRanges(timeline([150]))).toEqual([[0, 120], [120, 150]]);
    // A shot shorter than a second joins the long one after it, and the split counts from where the chunk starts.
    expect(chunkRanges(timeline([20, 300]))).toEqual([[0, 120], [120, 240], [240, 320]]);
    expect(chunkRanges(timeline([60, 400, 60]))).toEqual([[0, 60], [60, 180], [180, 300], [300, 420], [420, 460], [460, 520]]);
  });
});

describe('render chunks: a frame of a video material counts by its bytes', () => {
  const A = '.cache/video/' + 'a'.repeat(16), B = '.cache/video/' + 'b'.repeat(16);
  const keyOf = async (files: Record<string, string>, markup: string): Promise<string> => {
    const mem = createTestRuntime({ files: Object.fromEntries(Object.entries(files).map(([f, b]) => ['/p/' + f, b])) });
    const c: KeyContext = { settings: 's', root: '/p', bases: [], scenes: [], hashes: new Map(), shared: '' };
    return frameKey(mem, c, { markup, scenes: [] });
  };
  const img = (src: string): string => '<img src="' + src + '">';

  it('gives the same key in another extraction directory, and another for other bytes, another place or another picture', async () => {
    const one = await keyOf({ [A + '/000001.png']: 'frame one', 'assets/p.png': 'p' }, img(A + '/000001.png') + img('assets/p.png'));
    expect(await keyOf({ [B + '/000001.png']: 'frame one', 'assets/p.png': 'p' }, img(B + '/000001.png') + img('assets/p.png'))).toBe(one);
    expect(await keyOf({ [B + '/000001.png']: 'frame two', 'assets/p.png': 'p' }, img(B + '/000001.png') + img('assets/p.png'))).not.toBe(one);
    expect(await keyOf({ [B + '/000001.png']: 'frame one', 'assets/p.png': 'q' }, img(B + '/000001.png') + img('assets/p.png'))).not.toBe(one);
    // Two clips on screen: which picture stands where is part of the key.
    const two = { [A + '/000001.png']: 'clip a', [B + '/000001.png']: 'clip b' };
    expect(await keyOf(two, img(A + '/000001.png') + img(B + '/000001.png'))).not.toBe(await keyOf(two, img(B + '/000001.png') + img(A + '/000001.png')));
  });
});

const SCENE = (colour: string): string =>
  '<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;width:180px;height:320px;overflow:hidden;background:#102040}' +
  '#box{position:absolute;left:0;top:40px;width:40px;height:40px;background:' + colour + ';animation:mv 0.5s linear both}@keyframes mv{from{transform:translateX(0)}to{transform:translateX(120px)}}' +
  '</style></head><body><div id="box"></div></body></html>';

/** A colour with a title (frames 0..29), a scene (30..59), a picture with a camera zoom (60..89). */
const project = (title: string): Project => ({
  version: 1,
  canvas: { width: 180, height: 320, fps: 30 },
  materials: [{ id: 'pic', kind: 'image', file: 'assets/pic.png' }],
  segments: [
    { id: 'a', frames: 30, base: { color: '#e01010' } },
    { id: 'b', frames: 30, base: { scene: 'scenes/s.html' } },
    { id: 'c', frames: 30, base: { material: 'pic', camera: { zoom: 0.2 } } },
  ],
  tracks: [{ id: 'title', type: 'text', text: title, style: 'headline', box: [0.05, 0.08, 0.9, 0.2], during: { segment: 'a', from: 4 }, enter: { preset: 'pop', frames: 8 } }],
});

const frameSums = async (file: string): Promise<string[]> => {
  const r = await runFfmpegOk(rt, ['-loglevel', 'error', '-i', file, '-map', '0:v:0', '-f', 'framemd5', 'pipe:1']);
  return Buffer.from(r.stdout).toString('latin1').split('\n').filter((l) => l && !l.startsWith('#')).map((l) => l.split(',').pop()?.trim() ?? '');
};

describe.skipIf(!ready)('render chunks: a render after a fix draws only the shots it changed (Chrome + ffmpeg)', () => {
  let dir = '';
  const picture = (source: string): Promise<unknown> => runFfmpegOk(rt, ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', source + '=size=180x320:rate=1', '-frames:v', '1', path.join(dir, 'assets', 'pic.png')]);
  const render = (name: string, more: Partial<RenderVideoOptions> = {}) => renderVideo(rt, { projectDir: dir, out: path.join(dir, 'out', name + '.mp4'), pages: 1, ...more });
  const kept = async (): Promise<string[]> => {
    const sets = await readdir(path.join(dir, CHUNK_DIR));
    return (await Promise.all(sets.map(async (s) => (await readdir(path.join(dir, CHUNK_DIR, s))).filter((f) => f !== '.used').map((f) => s + '/' + f)))).flat().sort();
  };
  const sums = (name: string): Promise<string[]> => frameSums(path.join(dir, 'out', name + '.mp4'));
  beforeAll(async () => {
    dir = await projectDir('render-chunks-', project('Hello'));
    await mkdir(path.join(dir, 'scenes'));
    await mkdir(path.join(dir, 'out'));
    await writeFile(path.join(dir, 'scenes', 's.html'), SCENE('#ffff00'));
    await picture('testsrc2');
  });
  afterAll(async () => { await rm(dir, { recursive: true, force: true }); });

  it('copies every shot when nothing changed, and draws again only the shots a changed title, scene or picture shows in', async () => {
    const first = await render('first');
    expect(first.chunks).toEqual({ total: 3, reused: 0 });
    const files = await kept();
    expect(files).toHaveLength(3);
    const again = await render('again');
    expect([again.chunks, again.reused]).toEqual([{ total: 3, reused: 3, drawnShots: [] }, 0]);
    expect(await sums('again')).toEqual(await sums('first'));
    expect(await kept()).toEqual(files);

    await writeFile(path.join(dir, 'video.json'), JSON.stringify(project('Bye'), null, 2));
    expect((await render('title')).chunks).toEqual({ total: 3, reused: 2, drawnShots: ['a'] });
    await writeFile(path.join(dir, 'scenes', 's.html'), SCENE('#00ff00'));
    expect((await render('scene')).chunks).toEqual({ total: 3, reused: 2, drawnShots: ['b'] });
    // The picture's shot, and the scene's: a scene may load any file of assets/ when it likes, so it is keyed with all of them.
    await picture('smptebars');
    expect((await render('picture')).chunks).toEqual({ total: 3, reused: 1, drawnShots: ['b', 'c'] });
    // The kept shots give the picture a render that draws everything gives, and the older shots are gone.
    expect((await render('cold', { reuse: false })).chunks).toEqual({ total: 3, reused: 0 });
    expect(await sums('picture')).toEqual(await sums('cold'));
    expect(new Set(await sums('picture')).size).toBeGreaterThan(20);
    expect(await sums('title')).not.toEqual(await sums('first'));
    expect(await kept()).toHaveLength(3);
  });

  it('keeps nothing and copies nothing with the caches off, and renders a part of the video in one run', async () => {
    await render('warm');
    const files = await kept();
    const off = await renderVideo({ ...rt, env: { ...rt.env, POPOST_VIDEO_CACHE: 'off' } }, { projectDir: dir, out: path.join(dir, 'out', 'off.mp4'), pages: 1 });
    expect(off.chunks).toEqual({ total: 3, reused: 0 });
    expect(await kept()).toEqual(files);
    expect(await sums('off')).toEqual(await sums('warm'));
    expect((await readdir(path.join(dir, 'out'))).filter((f) => !f.endsWith('.mp4'))).toEqual([]);
    const part = await render('part', { from: 30, to: 60 });
    expect([part.frames, part.chunks]).toEqual([30, undefined]);
    expect((await readFile(path.join(dir, 'out', 'warm.mp4'))).byteLength).toBeGreaterThan(0);
  });
});

/** One shot of a clip: 150 frames of an eight-second clip, two chunks. */
const clipProject = (frames: number): Project => ({
  version: 1,
  canvas: { width: 180, height: 320, fps: 30 },
  materials: [{ id: 'clip', kind: 'video', file: 'assets/clip.mp4' }],
  segments: [{ id: 'v', frames, base: { material: 'clip' } }],
  tracks: [],
});

describe.skipIf(!ready)('render chunks: a copied clip and a longer shot (Chrome + ffmpeg)', () => {
  let dir = '';
  const render = (name: string) => renderVideo(rt, { projectDir: dir, out: path.join(dir, 'out', name + '.mp4'), pages: 1 });
  beforeAll(async () => {
    dir = await projectDir('render-chunks-clip-', clipProject(150));
    await mkdir(path.join(dir, 'out'));
    await runFfmpegOk(rt, ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=size=180x320:rate=30:duration=8', '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', path.join(dir, 'assets', 'clip.mp4')]);
  });
  afterAll(async () => { await rm(dir, { recursive: true, force: true }); });

  it('copies every chunk after the clip got a new date, and draws only the last chunk of a longer shot', async () => {
    expect((await render('first')).chunks).toEqual({ total: 2, reused: 0 });
    // A copy or a download dates the clip anew: its frames go to another directory, with the same pictures.
    const later = new Date(Date.now() + 60_000);
    await utimes(path.join(dir, 'assets', 'clip.mp4'), later, later);
    expect((await render('dated')).chunks).toEqual({ total: 2, reused: 2, drawnShots: [] });
    expect(await frameSums(path.join(dir, 'out', 'dated.mp4'))).toEqual(await frameSums(path.join(dir, 'out', 'first.mp4')));
    await writeFile(path.join(dir, 'video.json'), JSON.stringify(clipProject(170), null, 2));
    expect((await render('longer')).chunks).toEqual({ total: 2, reused: 1, drawnShots: ['v'] });
  });
});
