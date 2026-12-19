/**
 * A window that shows a person is looked at close up before delivery (render/window-units.ts, render/units.ts,
 * render/record.ts): a render keeps such windows as units with their moments; only a look that drew each moment cut to
 * the window covers one; a window of a cast person that names no subject keeps the render from delivery until it does.
 */
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { createDiskRuntime } from '../../src/testing/disk';
import { createTestRuntime } from '../../src/testing/memory';
import { hasFfmpeg, runFfmpegOk } from '../../src/video/media/ffmpeg';
import { lookAt, unitMoments } from '../../src/video/look/index';
import { recordLook, reviewRender } from '../../src/video/render/record';
import { unitsShowing, type PictureUnit } from '../../src/video/render/units';
import { personWindows } from '../../src/video/render/window-units';
import { writeCastReceipt } from '../../src/video/project/subject-cast';
import { resolve } from '../../src/video/timeline/resolve';
import type { Project, Track } from '../../src/video/types';
import { projectDir } from './make-fixtures';

const disk = await createDiskRuntime();
afterAll(async () => { await disk.cleanup(); });

const CLIP = { width: 1280, height: 720, fps: 30, frames: 300, hasAudio: false };
const item = (id: string, from: number, to: number, extra: Partial<Track> = {}): Track =>
  ({ id, type: 'video', material: 'host', box: [0.1, 0.1, 0.4, 0.4], fit: 'cover', during: { segment: 'shot-1', from, to }, ...extra }) as Track;
const project = (tracks: Track[]): Project => ({
  version: 1, canvas: { width: 1080, height: 1920, fps: 30 },
  materials: [{ id: 'host', kind: 'video', file: 'assets/host.mp4' }, { id: 'desk', kind: 'video', file: 'assets/desk.mp4' }],
  segments: [{ id: 'shot-1', frames: 90, base: { color: '#101014' } }],
  tracks,
});
const SUBJECT = { what: 'the host', person: true, box: [0.4, 0.1, 0.2, 0.8] as [number, number, number, number] };

describe('the person windows of a render', () => {
  it('a window whose subject is a person, at its start, middle, end and keys; windows of one file in a row are one; a cast person without a subject is unplaced', async () => {
    const dir = await projectDir('popost-window-review-', project([]));
    const p = project([
      item('a', 0, 30, { subject: SUBJECT } as Partial<Track>), item('b', 30, 60), item('c', 60, 90, { material: 'desk' } as Partial<Track>),
    ]);
    const r = resolve(p, { host: CLIP, desk: CLIP });
    const facts = { host: CLIP, desk: CLIP };
    // No cast known: only "a" names a person.
    const alone = await personWindows(disk, dir, p, r, facts);
    expect(alone.units).toEqual([{ id: 'a', n: 1, kind: 'window', from: 0, to: 30, at: [0, 15, 29], boxes: [[0.1, 0.1, 0.4, 0.4], [0.1, 0.1, 0.4, 0.4], [0.1, 0.1, 0.4, 0.4]] }]);
    expect(alone.unplaced).toEqual([]);
    // The host is of the cast: "a" and "b" in a row are one window; "b" names no subject. The desk shows no one.
    await writeCastReceipt(disk, path.join(dir, 'assets', 'host.mp4'), ['host']);
    const cast = await personWindows(disk, dir, p, r, facts, Array.from({ length: 90 }, (_v, n) => 'k' + n));
    expect(cast.units.map((u) => [u.id, u.from, u.to, u.at])).toEqual([['a..b', 0, 60, [0, 30, 59]]]);
    expect(cast.units[0]?.state).toMatch(/^[0-9a-f]{16}$/);
    expect(cast.unplaced).toEqual(['b']);
    // A subject that moves adds the moments of its keys.
    const moving = project([item('a', 0, 90, { subject: { what: 'the host', person: true, keys: [{ at: 0, box: [0.4, 0.1, 0.2, 0.8] }, { at: 2, box: [0.6, 0.1, 0.2, 0.8] }] } } as Partial<Track>)]);
    expect((await personWindows(disk, dir, moving, resolve(moving, { host: CLIP, desk: CLIP }), facts)).units[0]?.at).toEqual([0, 45, 60, 89]);
  });

  it('a clip no record speaks of that carries speech: unplaced until its window states "person"; a person then counts', async () => {
    const dir = await projectDir('popost-window-voice-', project([]));
    const said = { ...CLIP, hasAudio: true, speech: [[0, 2]] as [number, number][] };
    const quiet = project([item('c', 0, 90, { material: 'desk' } as Partial<Track>)]);
    const r = resolve(quiet, { host: CLIP, desk: said });
    expect(await personWindows(disk, dir, quiet, r, { host: CLIP, desk: said })).toEqual({ units: [], unplaced: ['c'] });
    const nobody = project([item('c', 0, 90, { material: 'desk', subject: { what: 'a chart', person: false, box: [0.4, 0.1, 0.2, 0.8] } } as Partial<Track>)]);
    expect(await personWindows(disk, dir, nobody, resolve(nobody, { host: CLIP, desk: said }), { host: CLIP, desk: said })).toEqual({ units: [], unplaced: [] });
    const someone = project([item('c', 0, 90, { material: 'desk', subject: SUBJECT } as Partial<Track>)]);
    const seen = await personWindows(disk, dir, someone, resolve(someone, { host: CLIP, desk: said }), { host: CLIP, desk: said });
    expect([seen.units.map((u) => [u.id, u.kind, u.at]), seen.unplaced]).toEqual([[['c', 'window', [0, 45, 89]]], []]);
  });

  it('only a look that drew every moment close up covers a window', () => {
    const w: PictureUnit = { id: 'a', n: 1, kind: 'window', from: 0, to: 60, at: [0, 30, 59] };
    expect(unitsShowing([w], [0, 30, 59])).toEqual([]);
    expect(unitsShowing([w], [], [0, 30])).toEqual([]);
    expect(unitsShowing([w], [], [1, 30, 58])).toEqual([w]);
    expect(unitMoments([w]).map((m) => [m.name, m.frame, m.window])).toEqual([['window-a-01', 0, 'a'], ['window-a-02', 30, 'a'], ['window-a-03', 59, 'a']]);
  });
});

describe('delivery waits for the person windows', () => {
  const units: PictureUnit[] = [
    { id: 'shot-1', n: 1, kind: 'shot', from: 0, to: 60, state: 'shot-a' },
    { id: 'win', n: 1, kind: 'window', from: 10, to: 50, at: [10, 30, 49], boxes: [[0.1, 0.1, 0.4, 0.4], [0.1, 0.1, 0.4, 0.4], [0.1, 0.1, 0.4, 0.4]], state: 'win-a' },
  ];
  it('the shot sheet does not cover the window; the close look does; a cast person without a subject stops it still', async () => {
    const rt = createTestRuntime({ env: { POPOST_VIDEO_WORK: '/work/.work' } });
    await rt.fs.writeFile('/work/p/video.json', '{"version":1}');
    await rt.fs.writeFile('/work/r1.mp4', new Uint8Array([1, 2, 3]));
    const { delivery } = await reviewRender(rt, '/work/p', '/work/r1.mp4', { fps: 30, units });
    expect(delivery?.deliverable).toBe(false);
    expect(delivery?.review.unseen).toEqual([{ shot: 1, id: 'shot-1', seconds: [0, 2] }, { window: 'win', shot: 1, seconds: [0.33, 1.67], at: [0.33, 1, 1.63] }]);
    expect(delivery?.left[0]).toContain('Every shot and transition of a render, and every window that shows a person, is looked at once');
    expect(delivery?.left[0]).toContain('1 shot and 1 window that shows a person of this one were never looked at');
    expect(delivery?.left[0]).toContain('popost video look r1.mp4 --unseen --out review/unseen-');
    // Whole frames at the window's moments: the shot is seen, the window is not.
    const frames = await recordLook(rt, '/work/r1.mp4', [10, 30, 49]);
    expect(frames?.review.unseen).toEqual([{ window: 'win', shot: 1, seconds: [0.33, 1.67], at: [0.33, 1, 1.63] }]);
    expect(frames?.deliverable).toBe(false);
    expect((await recordLook(rt, '/work/r1.mp4', [], [10, 30, 49]))?.deliverable).toBe(true);

    // A render whose cast person window names no subject: not delivered, and next says why, whatever was seen.
    await rt.fs.writeFile('/work/r2.mp4', new Uint8Array([4, 5, 6]));
    const two = (await reviewRender(rt, '/work/p', '/work/r2.mp4', { fps: 30, units, unplaced: ['win'] })).delivery;
    expect(two?.review.unseen).toEqual([]);
    expect(two?.review.unplaced).toEqual(['win']);
    expect(two?.deliverable).toBe(false);
    expect(two?.left[0]).toContain('1 window shows a person of the cast, or a clip in which someone may speak, and does not say where the person is or whether one is seen (review.unplaced: "win"): run popost video check');
  });
});

describe.skipIf(!(await hasFfmpeg(disk)))('the close look', () => {
  it('cuts each moment to the window\'s box and puts them on one sheet', async () => {
    const dir = await projectDir('popost-window-look-', project([]));
    const video = path.join(dir, 'render.mp4');
    await runFfmpegOk(disk, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc=s=360x640:r=30:d=2', '-pix_fmt', 'yuv420p', '-c:v', 'libx264', video]);
    const w: PictureUnit = { id: 'a..b', n: 1, kind: 'window', from: 0, to: 60, at: [0, 30, 59], boxes: [[0.1, 0.1, 0.4, 0.4], [0.1, 0.1, 0.4, 0.4], [0.5, 0.5, 0.5, 0.5]] };
    const out = path.join(dir, 'look');
    const r = await lookAt(disk, { video, outDir: out, moments: unitMoments([w]) });
    expect(r.pictures.map((p) => [path.basename(p.file), p.frame, p.window])).toEqual([['window-a..b-01.jpg', 0, 'a..b'], ['window-a..b-02.jpg', 30, 'a..b'], ['window-a..b-03.jpg', 59, 'a..b']]);
    expect(r.sheets.map((s) => [path.basename(s.file), s.window, s.pictures.length])).toEqual([['window-a..b.jpg', 'a..b', 3]]);
    await writeFile(path.join(dir, 'done'), '');
  });
});
