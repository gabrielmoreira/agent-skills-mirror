/** The lifetime of the frame cache (src/video/cache): which directories a build, a render and clean remove. */
import path from 'node:path';
import { mkdir, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestRuntime, runCli, type TestRuntime } from '../../src/testing/memory';
import { createDiskRuntime, hasChrome } from '../../src/testing/disk';
import { CACHE_MAX_AGE_MS, FOOTAGE_CACHE, listFrameDirs, planSweep, sweepFrames, type FrameDir, type SweepRules } from '../../src/video/cache/frames';
import { holdFootage, HOLD_TTL_MS, liveHolds } from '../../src/video/cache/holds';
import { ageProjectCaches, cacheSizes, cleanProject, findProjects } from '../../src/video/cache/project';
import { CHUNK_DIR } from '../../src/video/render/chunks';
import { hasFfmpeg, runFfmpegOk } from '../../src/video/media/ffmpeg';
import { buildPage } from '../../src/video/compile/index';
import { renderFrame, renderVideo } from '../../src/video/render/index';
import type { Project } from '../../src/video/types';
import { startPreview } from '../../src/video/preview/index';
import { projectDir, serverProcesses } from './make-fixtures';

const NOW = Date.UTC(2026, 11, 2, 12);
const HOUR = 3600_000;
const MB = 1024 * 1024;
const key = (n: number): string => n.toString(16).padStart(16, '0');
const dirOf = (n: number, o: Partial<FrameDir> = {}): FrameDir => ({ key: key(n), bytes: 100 * MB, used: NOW - HOUR, source: 'clip-a', ...o });
const rules = (o: Partial<SweepRules> = {}): SweepRules => ({ needed: new Set(), held: new Set(), started: NOW, now: NOW, capBytes: Infinity, ...o });
const removed = (dirs: FrameDir[], o: Partial<SweepRules> = {}): string[] => planSweep(dirs, rules(o)).remove.map((d) => d.key);

describe('frame cache: which directories go (planSweep)', () => {
  it('a build removes the directories of clips the project no longer has, and the ones without a mark', () => {
    const dirs = [dirOf(1), dirOf(2, { source: 'clip-old' }), dirOf(3, { source: undefined }), dirOf(4)];
    expect(removed(dirs, { needed: new Set([key(1)]), sources: new Set(['clip-a']) })).toEqual([key(2), key(3)]);
    // A run that did not read the clips removes nothing for being stale.
    expect(removed(dirs)).toEqual([]);
  });

  it('a directory no build used for a day goes, whoever asks; one used an hour ago stays', () => {
    const dirs = [dirOf(1, { used: NOW - CACHE_MAX_AGE_MS - 1 }), dirOf(2, { used: NOW - CACHE_MAX_AGE_MS + 1 }), dirOf(3, { used: NOW - 30 * HOUR })];
    expect(removed(dirs)).toEqual([key(1), key(3)]);
    expect(removed(dirs, { needed: new Set([key(3)]) })).toEqual([key(1)]);
  });

  it('above the cap the least recently used directories the build does not show go, until the rest fits', () => {
    const dirs = [dirOf(1, { used: NOW - 3 * HOUR }), dirOf(2, { used: NOW - 5 * HOUR }), dirOf(3, { used: NOW - 4 * HOUR }), dirOf(4, { used: NOW - HOUR })];
    const o = { needed: new Set([key(4)]), sources: new Set(['clip-a']) };
    expect(removed(dirs, { ...o, capBytes: 400 * MB })).toEqual([]);
    expect(removed(dirs, { ...o, capBytes: 250 * MB })).toEqual([key(2), key(3)]);
    expect(planSweep(dirs, rules({ ...o, capBytes: 250 * MB })).over).toBeUndefined();
  });

  it('what the build shows stays even when it is alone larger than the cap, and the plan says so', () => {
    const dirs = [dirOf(1, { bytes: 900 * MB }), dirOf(2, { used: NOW - 2 * HOUR })];
    const plan = planSweep(dirs, rules({ needed: new Set([key(1)]), sources: new Set(['clip-a']), capBytes: 500 * MB }));
    expect(plan.remove.map((d) => d.key)).toEqual([key(2)]);
    expect(plan.over).toEqual({ neededBytes: 900 * MB, capBytes: 500 * MB });
  });

  it('never removes what a running preview or render shows, or what another run used after this one started', () => {
    const dirs = [dirOf(1, { source: 'clip-old' }), dirOf(2, { source: 'clip-old', used: NOW + 5 }), dirOf(3, { used: NOW - 40 * HOUR }), dirOf(4)];
    const o = { held: new Set([key(1), key(3)]), sources: new Set(['clip-a']), capBytes: 1 };
    expect(removed(dirs, o)).toEqual([key(4)]);
    expect(removed(dirs, { ...o, drop: true })).toEqual([key(4)]);
  });

  it('after the final video everything goes that is not held: what the render showed too', () => {
    const dirs = [dirOf(1, { used: NOW + 9 }), dirOf(2), dirOf(3, { used: NOW + 9 }), dirOf(4)];
    expect(removed(dirs, { needed: new Set([key(1)]), held: new Set([key(4)]), drop: true })).toEqual([key(1), key(2)]);
  });
});

const ROOT = '/work/p';
const frames = (n: number, count: number, mark?: { source: string; used: number }): Record<string, string> => ({
  ...Object.fromEntries(Array.from({ length: count }, (_, f) => [ROOT + '/' + FOOTAGE_CACHE + '/' + key(n) + '/' + String(f).padStart(6, '0') + '.png', 'x'.repeat(1000)])),
  ...(mark ? { [ROOT + '/' + FOOTAGE_CACHE + '/' + key(n) + '/.used']: JSON.stringify(mark) } : {}),
});
const at = (ms: number): { now: () => Date } => ({ now: () => new Date(ms) });
const cacheNames = async (rt: TestRuntime, rel = FOOTAGE_CACHE): Promise<string[]> => rt.fs.readdir(ROOT + '/' + rel).catch(() => []);

describe('frame cache: on a file system (memory)', () => {
  it('only touches directories that are ours by name and content', async () => {
    const rt = createTestRuntime({ ...at(NOW), files: {
      [ROOT + '/video.json']: '{}',
      ...frames(1, 3, { source: 'old', used: NOW - HOUR }),
      ...frames(2, 2, { source: 'a', used: NOW - HOUR }),
      ...frames(3, 2, { source: 'old', used: NOW - HOUR }),
      [ROOT + '/' + FOOTAGE_CACHE + '/' + key(3) + '/notes.txt']: 'mine',
      [ROOT + '/' + FOOTAGE_CACHE + '/my-own-folder/000000.png']: 'mine',
      [ROOT + '/final.mp4']: 'video',
    } });
    expect((await listFrameDirs(rt, ROOT)).map((d) => [d.key, d.bytes, d.source])).toEqual([[key(1), 3000, 'old'], [key(2), 2000, 'a']]);
    const swept = await sweepFrames(rt, ROOT, { needed: [key(2)], sources: ['a'], started: NOW });
    expect([swept.removed.map((d) => d.key), swept.freedBytes, swept.bytes]).toEqual([[key(1)], 3000, 2000]);
    expect(await cacheNames(rt)).toEqual([key(2), key(3), 'my-own-folder']);
  });

  it('a live hold protects its directories from a drop; a hold not written for two minutes is forgotten', async () => {
    const rt = createTestRuntime({ ...at(NOW), files: { ...frames(1, 2, { source: 'a', used: NOW - HOUR }), ...frames(2, 2, { source: 'a', used: NOW - HOUR }) } });
    const hold = holdFootage(rt, ROOT, 'preview');
    await hold.keep([key(1)]);
    expect((await liveHolds(rt, ROOT, NOW)).kinds).toEqual(['preview']);
    expect((await liveHolds(rt, ROOT, NOW, hold.id)).keys.size).toBe(0);
    expect((await sweepFrames(rt, ROOT, { started: NOW, drop: true })).removed.map((d) => d.key)).toEqual([key(2)]);
    expect(await cacheNames(rt)).toEqual(['.holds', key(1)]);
    // The server was killed: its file is still there, and stops counting once it is two minutes old.
    const later = { ...rt, ...at(NOW + HOLD_TTL_MS + 1) } as TestRuntime;
    expect((await sweepFrames(later, ROOT, { started: NOW + HOLD_TTL_MS, drop: true })).removed.map((d) => d.key)).toEqual([key(1)]);
    expect(await cacheNames(rt, FOOTAGE_CACHE + '/.holds')).toEqual([]);
    await hold.release();
  });

  it('a hold that names nothing leaves no file, and release removes it', async () => {
    const rt = createTestRuntime(at(NOW));
    const hold = holdFootage(rt, ROOT, 'render');
    await hold.keep([]);
    expect(await cacheNames(rt)).toEqual([]);
    await hold.keep([key(7)]);
    expect((await liveHolds(rt, ROOT, NOW)).keys).toEqual(new Set([key(7)]));
    await hold.release();
    expect((await liveHolds(rt, ROOT, NOW)).keys.size).toBe(0);
  });

  it('any command in a project removes frames and chunk sets nothing used for a day', async () => {
    const chunk = (set: number, used: number): Record<string, string> => ({
      [ROOT + '/' + CHUNK_DIR + '/' + key(set) + '/' + 'a'.repeat(64) + '.mp4']: 'chunk',
      [ROOT + '/' + CHUNK_DIR + '/' + key(set) + '/.used']: JSON.stringify({ used }),
    });
    const rt = createTestRuntime({ ...at(NOW), files: {
      ...frames(1, 2, { source: 'a', used: NOW - 25 * HOUR }), ...frames(2, 2, { source: 'a', used: NOW - 23 * HOUR }),
      ...chunk(5, NOW - 25 * HOUR), ...chunk(6, NOW - 2 * HOUR),
      [ROOT + '/' + CHUNK_DIR + '/' + key(7) + '/keep.txt']: 'not a chunk',
    } });
    await ageProjectCaches(rt, ROOT);
    expect(await cacheNames(rt)).toEqual([key(2)]);
    expect(await cacheNames(rt, CHUNK_DIR)).toEqual([key(6), key(7)]);
  });

  const filled = (): Record<string, string> => ({
    '/work/a/video.json': '{}', '/work/a/final.mp4': 'video', '/work/a/assets/clip.mp4': 'clip', '/work/a/ref/reference.mp4': 'ref', '/work/a/.studio/cloud.json': '{}',
    ['/work/a/.studio/drafts/' + key(9) + '/visual.mp4']: 'd'.repeat(500),
    ['/work/a/.cache/video/' + key(1) + '/000000.png']: 'x'.repeat(1000),
    ['/work/a/.cache/render-chunks/' + key(2) + '/' + 'b'.repeat(64) + '.mp4']: 'y'.repeat(200),
    '/work/deep/b/video.json': '{}', ['/work/deep/b/.cache/video/' + key(3) + '/000004.png']: 'x'.repeat(70),
    '/work/node_modules/c/video.json': '{}', ['/work/node_modules/c/.cache/video/' + key(4) + '/000000.png']: 'x',
    '/work/.git/d/video.json': '{}',
    '/work/notes/readme.md': 'no project here',
  });

  it('clean removes the caches of a project and nothing else, and says what it freed', async () => {
    const rt = createTestRuntime({ ...at(NOW), files: filled() });
    expect(await cacheSizes(rt, '/work/a')).toEqual({ bytes: 1700, frames: { dirs: 1, bytes: 1000 }, chunks: { dirs: 1, bytes: 200 }, drafts: { dirs: 1, bytes: 500 } });
    const dry = await cleanProject(rt, '/work/a', { dryRun: true });
    expect(dry).toEqual({ project: '/work/a', freedBytes: 1700, frames: { dirs: 1, bytes: 1000 }, chunks: { dirs: 1, bytes: 200 }, drafts: { dirs: 1, bytes: 500 } });
    expect((await cacheSizes(rt, '/work/a')).bytes).toBe(1700);
    expect(await cleanProject(rt, '/work/a')).toEqual(dry);
    expect((await cacheSizes(rt, '/work/a')).bytes).toBe(0);
    expect(await rt.fs.readdir('/work/a')).toEqual(['.studio', 'assets', 'final.mp4', 'ref', 'video.json']);
    expect(await rt.fs.readdir('/work/a/.studio')).toEqual(['cloud.json']);
  });

  it('clean leaves what a running preview shows', async () => {
    const rt = createTestRuntime({ ...at(NOW), files: filled() });
    const hold = holdFootage(rt, '/work/a', 'preview');
    await hold.keep([key(1)]);
    const cleaned = await cleanProject(rt, '/work/a');
    expect([cleaned.freedBytes, cleaned.frames.dirs, cleaned.chunks.dirs]).toEqual([0, 0, 0]);
    expect(cleaned.kept?.[0]).toContain('running preview');
    await hold.release();
    expect((await cleanProject(rt, '/work/a')).freedBytes).toBe(1700);
  });

  it('popost video clean: the named projects, or every project below --all (not node_modules, not .git), as one JSON document', async () => {
    const rt = createTestRuntime({ ...at(NOW), files: filled() });
    expect((await findProjects(rt, '/work')).projects).toEqual(['/work/a', '/work/deep/b']);
    expect((await runCli(rt, ['video', 'clean', '--all', '/work', '--dry-run'])).code).toBe(0);
    expect(rt.json()).toMatchObject({ ok: true, dryRun: true, projects: 2, freedBytes: 1770, cleaned: [{ project: '/work/a', freedBytes: 1700 }, { project: '/work/deep/b', freedBytes: 70 }] });
    expect((await cacheSizes(rt, '/work/a')).bytes).toBe(1700);
    expect((await runCli(rt, ['video', 'clean', 'deep/b'])).code).toBe(0);
    expect(rt.json()).toMatchObject({ ok: true, dryRun: false, projects: 1, freedBytes: 70 });
    expect((await runCli(rt, ['video', 'clean', '--all', '/work'])).code).toBe(0);
    expect(rt.json()).toMatchObject({ projects: 2, freedBytes: 1700 });
    expect(await rt.fs.stat('/work/node_modules/c/.cache/video/' + key(4) + '/000000.png')).not.toBeNull();
    expect((await runCli(rt, ['video', 'clean', 'notes'])).code).toBe(2);
    expect(rt.json().error).toContain('no video.json');
  });
});

const disk = await createDiskRuntime({ now: () => new Date() });
afterAll(async () => { await disk.cleanup(); });
const ready = (await hasFfmpeg(disk)) && hasChrome();
const W = 180, H = 320;

const twoClips = (): Project => ({
  version: 1,
  canvas: { width: W, height: H, fps: 30 },
  materials: [{ id: 'one', kind: 'video', file: 'assets/one.mp4' }, { id: 'two', kind: 'video', file: 'assets/two.mp4' }],
  segments: [{ id: 'a', frames: 30, base: { material: 'one', audio: false } }, { id: 'b', frames: 30, base: { material: 'two', audio: false }, in: { transition: 'fade', frames: 8 } }],
  tracks: [{ id: 'title', type: 'text', text: 'Two clips', style: 'headline', box: [0.05, 0.08, 0.9, 0.2], during: { segment: 'a', from: 2 } }],
});

describe.skipIf(!ready)('frame cache: a real render (Chrome + ffmpeg)', () => {
  let dir = '';
  const clip = (name: string, source: string, codec = 'libx264'): Promise<unknown> =>
    runFfmpegOk(disk, ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', source + '=size=' + W + 'x' + H + ':rate=30', '-t', '1.2', '-c:v', codec, '-pix_fmt', 'yuv420p', path.join(dir, 'assets', name + '.mp4')]);
  const keys = async (): Promise<string[]> => (await readdir(path.join(dir, FOOTAGE_CACHE)).catch(() => [] as string[])).filter((n) => n !== '.holds');
  const sums = async (file: string): Promise<string[]> => {
    const r = await runFfmpegOk(disk, ['-loglevel', 'error', '-i', file, '-map', '0:v:0', '-f', 'framemd5', 'pipe:1']);
    return Buffer.from(r.stdout).toString('latin1').split('\n').filter((l) => l && !l.startsWith('#')).map((l) => l.split(',').pop()?.trim() ?? '');
  };
  beforeAll(async () => {
    dir = await projectDir('frame-cache-', twoClips());
    await mkdir(path.join(dir, 'out'));
    await clip('one', 'testsrc2');
    await clip('two', 'smptebars');
  });
  afterAll(async () => { await rm(dir, { recursive: true, force: true }); });

  it('a build extracts the frames and marks them; a clip that changed loses its old directory at the next build', async () => {
    const first = await buildPage(disk, dir);
    expect(first.footage).toMatchObject({ reused: 0, freedBytes: 0 });
    expect(first.footage?.extracted).toBeGreaterThanOrEqual(60);
    const before = await keys();
    expect(before).toHaveLength(2);
    expect(await readdir(path.join(dir, FOOTAGE_CACHE, before[0] as string))).toContain('.used');
    await clip('two', 'rgbtestsrc');
    const second = await buildPage(disk, dir);
    expect(second.footage?.freedBytes).toBeGreaterThan(0);
    const after = await keys();
    expect(after).toHaveLength(2);
    expect(after.filter((k) => before.includes(k))).toHaveLength(1);
  }, 120_000);

  it('a whole render removes the frame cache once the MP4 is written, and the next render extracts again and draws the same video', async () => {
    const first = await renderVideo(disk, { projectDir: dir, out: path.join(dir, 'out', 'first.mp4'), pages: 1 });
    expect([first.frames, first.width, first.height]).toEqual([60, W, H]);
    expect(first.framesFreedBytes).toBeGreaterThan(0);
    expect(await keys()).toEqual([]);
    const one = await sums(path.join(dir, 'out', 'first.mp4'));
    expect(one).toHaveLength(60);
    // Nothing of the cache is left: the render extracts what it needs again, and every shot is the one it kept.
    const again = await renderVideo(disk, { projectDir: dir, out: path.join(dir, 'out', 'again.mp4'), pages: 1 });
    expect(again.chunks).toEqual({ total: 2, reused: 2, drawnShots: [] });
    expect(await sums(path.join(dir, 'out', 'again.mp4'))).toEqual(one);
    expect(await keys()).toEqual([]);
    // Drawn from nothing (no kept shot either), the pictures are still the same.
    const fresh = await renderVideo(disk, { projectDir: dir, out: path.join(dir, 'out', 'fresh.mp4'), pages: 1, reuse: false });
    expect(await sums(path.join(dir, 'out', 'fresh.mp4'))).toEqual(one);
    expect(fresh.framesFreedBytes).toBeGreaterThan(0);
  }, 240_000);

  it('a frame for review keeps its pictures, a render of a part too; a render leaves what a running preview shows', async () => {
    await renderFrame(disk, { projectDir: dir, frame: 40, out: path.join(dir, 'out', 'f40.png') });
    const shown = await keys();
    expect(shown).toHaveLength(2);
    await renderVideo(disk, { projectDir: dir, out: path.join(dir, 'out', 'part.mp4'), pages: 1, from: 0, to: 20 });
    expect(await keys()).toEqual(shown);
    const preview = holdFootage(disk, dir, 'preview');
    await preview.keep([shown[0] as string]);
    await renderVideo(disk, { projectDir: dir, out: path.join(dir, 'out', 'held.mp4'), pages: 1 });
    expect(await keys()).toEqual([shown[0]]);
    await preview.release();
    await renderVideo(disk, { projectDir: dir, out: path.join(dir, 'out', 'free.mp4'), pages: 1 });
    expect(await keys()).toEqual([]);
  }, 240_000);

  it('the Studio opened after a render extracts what it shows again, holds it while it runs, and lets go when it closes', async () => {
    // A codec the browser does not play, so the preview shows extracted frames (it plays the other clip itself).
    await clip('two', 'smptebars', 'mpeg4');
    await renderVideo(disk, { projectDir: dir, out: path.join(dir, 'out', 'before-studio.mp4'), pages: 1 });
    expect(await keys()).toEqual([]);
    const preview = await startPreview({ ...disk, processes: serverProcesses }, { projectDir: dir });
    try {
      expect((await fetch(preview.url + 'page')).status).toBe(200);
      const state = (await (await fetch(preview.url + 'api/state')).json()) as { resolved: { footage: Record<string, { dir?: string }> } };
      const shown = state.resolved.footage.two?.dir ?? '';
      expect(shown.startsWith(FOOTAGE_CACHE + '/')).toBe(true);
      expect((await fetch(preview.url + 'project/' + shown + '/000010.png')).status).toBe(200);
      // One clip the browser cannot play makes the page show extracted frames of both.
      const held = Object.values(state.resolved.footage).map((f) => path.basename(f.dir ?? '')).sort();
      const live = await liveHolds(disk, dir, Date.now());
      expect([live.kinds, [...live.keys].sort()]).toEqual([['preview'], held]);
      // A render beside the open Studio removes its own frames and leaves the Studio's.
      const beside = await renderVideo(disk, { projectDir: dir, out: path.join(dir, 'out', 'beside.mp4'), pages: 1, scale: 0.5 });
      expect(beside.framesFreedBytes).toBeGreaterThan(0);
      expect(await keys()).toEqual(held);
      expect((await fetch(preview.url + 'project/' + shown + '/000010.png')).status).toBe(200);
      expect((await cleanProject(disk, dir)).kept?.[0]).toContain('running preview');
    } finally {
      await preview.close();
    }
    expect((await liveHolds(disk, dir, Date.now())).kinds).toEqual([]);
    await clip('two', 'smptebars');
  }, 240_000);

  it('a cache directory that is a link out of the project is never emptied', async () => {
    const outside = path.join(disk.dir, 'outside');
    await mkdir(outside);
    await writeFile(path.join(outside, '000000.png'), 'not ours');
    await mkdir(path.join(dir, FOOTAGE_CACHE), { recursive: true });
    await symlink(outside, path.join(dir, FOOTAGE_CACHE, key(99)));
    expect((await listFrameDirs(disk, dir)).map((d) => d.key)).not.toContain(key(99));
    await cleanProject(disk, dir);
    expect(await readdir(outside)).toEqual(['000000.png']);
    await rm(path.join(dir, FOOTAGE_CACHE, key(99)));
  });

  it('above the cap the build says so once, as a warning, and keeps what the timeline shows', async () => {
    const small = { ...disk, env: { ...disk.env, POPOST_VIDEO_CACHE_MAX_MB: '0.01' } };
    const built = await buildPage(small, dir);
    const said = built.problems.filter((p) => p.at === '.cache/video');
    expect(said.map((p) => p.level)).toEqual(['warning']);
    expect(said[0]?.message).toContain('more than the cache');
    expect(await keys()).toHaveLength(2);
    expect((await buildPage(disk, dir)).problems.filter((p) => p.at === '.cache/video')).toEqual([]);
  }, 120_000);
});
