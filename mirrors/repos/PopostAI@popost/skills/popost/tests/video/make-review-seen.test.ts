/**
 * No delivery without looking at every shot (render/seen.ts, render/record.ts). The record keeps each render's shots
 * and transitions with the state of their pictures, every look at a render marks what its pictures showed, and render,
 * compare, look and readback say what is unseen and whether the render can be delivered: a render never looked at is
 * not, a look that covers it all makes it so, a fix that redraws one shot leaves that shot unseen and no other, the
 * worst shots of each compare are looked at after it, a draft is never delivered, and a project without a reference
 * needs no compare. The record is driven directly in memory; the look forms run on videos made with ffmpeg; one run
 * renders, looks, fixes a scene, renders and compares through the CLI (skipped without Chrome).
 */
import { readdir, readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createDiskRuntime, hasChrome, type DiskRuntime } from '../../src/testing/disk';
import { createTestRuntime, PACKAGE_ROOT, runCli } from '../../src/testing/memory';
import { loopCommands } from '../../src/video/commands/loop';
import { hasFfmpeg, runFfmpegOk } from '../../src/video/media/ffmpeg';
import { deliveryFor, recordLook, reviewCompare, reviewRender } from '../../src/video/render/record';
import type { PictureUnit } from '../../src/video/render/units';
import type { Project } from '../../src/video/types';

/** Three shots of a second at 30 fps, a 10-frame transition into the second; the states say which picture each shows. */
const units = (s: Partial<Record<'one' | 'into' | 'two' | 'three', string>> = {}): PictureUnit[] => [
  { id: 'one', n: 1, kind: 'shot', from: 0, to: 30, ...(s.one === '' ? {} : { state: s.one ?? 'one-a' }) },
  { id: 'two', n: 2, kind: 'transition', from: 25, to: 35, ...(s.into === '' ? {} : { state: s.into ?? 'into-a' }) },
  { id: 'two', n: 2, kind: 'shot', from: 30, to: 60, ...(s.two === '' ? {} : { state: s.two ?? 'two-a' }) },
  { id: 'three', n: 3, kind: 'shot', from: 60, to: 90, ...(s.three === '' ? {} : { state: s.three ?? 'three-a' }) },
];

const memory = async () => {
  const rt = createTestRuntime({ env: { POPOST_VIDEO_WORK: '/work/.work' } });
  await rt.fs.writeFile('/work/p/video.json', '{"version":1}');
  let n = 0;
  /** Writes a render of its own bytes and records it. */
  const render = async (o: Parameters<typeof reviewRender>[3] = {}) => {
    const out = '/work/r' + ++n + '.mp4';
    await rt.fs.writeFile(out, new Uint8Array([n, 1, 2, 3]));
    return { out, review: await reviewRender(rt, '/work/p', out, { fps: 30, ...o }) };
  };
  return { rt, render };
};
const shown = (unseen: Record<string, unknown>[] | undefined): string[] => (unseen ?? []).map((u) => (u.shot ? 'shot ' + String(u.shot) : 'transition ' + String(u.transition)));

describe('the look gate in the record', () => {
  it('a render whose shots were never looked at is not deliverable; looks at all of them make it so (a project without a reference needs no compare)', async () => {
    const { rt, render } = await memory();
    const { out, review } = await render({ units: units() });
    expect(review.delivery).toMatchObject({ deliverable: false, review: { worstUnseen: [] } });
    expect(review.delivery?.review.compared).toBeUndefined();
    expect(review.delivery?.review.unseen).toEqual([
      { shot: 1, id: 'one', seconds: [0, 1] }, { transition: 2, into: 'two', seconds: [0.83, 1.17] }, { shot: 2, id: 'two', seconds: [1, 2] }, { shot: 3, id: 'three', seconds: [2, 3] },
    ]);
    // Without a reference the look is the render's own sheets, named for this render.
    expect(review.delivery?.left).toHaveLength(1);
    expect(review.delivery?.left[0]).toMatch(/^Every shot and transition of a render is looked at once in the state it shows before it is delivered; 3 shots and 1 transition of this one were never looked at \(review\.unseen\)\. Run popost video look r1\.mp4 --unseen --out review\/unseen-[0-9a-f]{6} and open every picture it writes\.$/);
    // A look at the middle of the first two shots: the transition (frames 25..34) and the third shot stay unseen.
    const some = await recordLook(rt, out, [15, 45]);
    expect(shown(some?.review.unseen)).toEqual(['transition 2', 'shot 3']);
    expect(some?.deliverable).toBe(false);
    const all = await recordLook(rt, out, [28, 75]);
    expect(all).toMatchObject({ deliverable: true, left: [], review: { unseen: [], worstUnseen: [] } });
    expect(await deliveryFor(rt, out)).toMatchObject({ deliverable: true });
    // A file that no render wrote has no review, and a look at it records nothing.
    await rt.fs.writeFile('/work/other.mp4', new Uint8Array([9]));
    expect(await recordLook(rt, '/work/other.mp4', [1])).toBeUndefined();
  });

  it('a fix that redraws shot 3 leaves only shot 3 unseen; the same picture at another scale needs no look again', async () => {
    const { rt, render } = await memory();
    const first = await render({ units: units() });
    await recordLook(rt, first.out, [10, 30, 45, 75]);
    const fixed = await render({ units: units({ three: 'three-b' }) });
    expect(shown(fixed.review.delivery?.review.unseen)).toEqual(['shot 3']);
    expect(fixed.review.delivery?.left[0]).toContain('1 shot of this one was never looked at');
    expect(fixed.review.delivery?.left[0]).toContain('--unseen');
    expect(await recordLook(rt, fixed.out, [70])).toMatchObject({ deliverable: true });
    // Another render of the same states (another scale, or the sound alone changed): everything was seen.
    expect((await render({ units: units({ three: 'three-b' }) })).review.delivery).toMatchObject({ deliverable: true, review: { unseen: [] } });
    // Back to a state a look showed before: seen.
    expect((await render({ units: units() })).review.delivery?.review.unseen).toEqual([]);
  });

  it('a render that kept no keys is new in every unit: only a look at that very render covers it', async () => {
    const { rt, render } = await memory();
    const bare = units({ one: '', into: '', two: '', three: '' });
    const a = await render({ units: bare });
    expect((await recordLook(rt, a.out, [10, 30, 45, 75]))?.deliverable).toBe(true);
    const b = await render({ units: bare });
    expect(shown(b.review.delivery?.review.unseen)).toEqual(['shot 1', 'transition 2', 'shot 2', 'shot 3']);
  });

  it('the worst shots of each compare are looked at after it at a moment of their look, also when their shots were seen before', async () => {
    const { rt, render } = await memory();
    await rt.fs.writeFile('/work/reference.mp4', new Uint8Array([7, 7]));
    const { out } = await render({ units: units() });
    await recordLook(rt, out, [10, 30, 45, 75]);
    const look = 'popost video look r1.mp4 --at 1.5 --against reference.mp4 --against-at 1.5 --width 180 --out review/shot-02';
    const worst = [{ shot: 2, score: 0.4, by: 'picture', at: [1.5], look }, { shot: 3, score: 0.6, by: 'colour', at: [2.5], look: 'L3' }];
    const c1 = await reviewCompare(rt, { file: out, reference: '/work/reference.mp4', worst, mean: 0.7 });
    expect(c1?.delivery).toMatchObject({ deliverable: false, review: { unseen: [], compared: true, worstUnseen: [{ shot: 2, look }, { shot: 3, look: 'L3' }] } });
    expect(c1?.delivery?.left).toEqual(['Look at each worst shot of the last compare, at full size, after that compare (review.worstUnseen): ' + look + '; L3.']);
    // A sheet of the shot elsewhere than where it differs most does not stand for its look.
    expect((await recordLook(rt, out, [35, 55, 65]))?.review.worstUnseen).toHaveLength(2);
    expect((await recordLook(rt, out, [45]))?.review.worstUnseen).toEqual([{ shot: 3, look: 'L3' }]);
    expect(await recordLook(rt, out, [75])).toMatchObject({ deliverable: true });
    // The same render compared again: its worst shots are looked at again, after that compare.
    const c2 = await reviewCompare(rt, { file: out, reference: '/work/reference.mp4', worst: worst.slice(0, 1), mean: 0.7 });
    expect(c2?.delivery?.review.worstUnseen).toEqual([{ shot: 2, look }]);
    expect(c2?.delivery?.deliverable).toBe(false);
    // A transition worst points at the frames across the change, which its look shows.
    const c3 = await reviewCompare(rt, { file: out, reference: '/work/reference.mp4', worst: [{ shot: 2, score: 0.3, by: 'transition', at: [0.8, 0.9, 1.0, 1.1], look }], mean: 0.7 });
    expect(c3?.delivery?.review.worstUnseen).toHaveLength(1);
    expect((await recordLook(rt, out, [40]))?.review.worstUnseen).toHaveLength(1);
    expect((await recordLook(rt, out, [24, 27, 30, 33]))?.review.worstUnseen).toEqual([]);
  });

  it('in a project compared before, a new state is compared before it is delivered', async () => {
    const { rt, render } = await memory();
    await rt.fs.writeFile('/work/reference.mp4', new Uint8Array([7, 7]));
    const first = await render({ units: units() });
    await recordLook(rt, first.out, [10, 30, 45, 75]);
    await reviewCompare(rt, { file: first.out, reference: '/work/reference.mp4', worst: [], mean: 1 });
    await rt.fs.writeFile('/work/p/video.json', '{"version":1,"changed":true}');
    const fixed = await render({ units: units({ three: 'three-b' }) });
    await recordLook(rt, fixed.out, [70]);
    const d = await deliveryFor(rt, fixed.out);
    expect(d).toMatchObject({ deliverable: false, review: { unseen: [], worstUnseen: [], compared: false } });
    expect(d?.left).toEqual(['Compare it with the reference: popost video compare reference.mp4 r2.mp4 (this state of the project was never compared).']);
    await reviewCompare(rt, { file: fixed.out, reference: '/work/reference.mp4', worst: [], mean: 1 });
    expect(await deliveryFor(rt, fixed.out)).toMatchObject({ deliverable: true, review: { compared: true } });
  });

  it('a draft render with unmeasured speech stays not deliverable, however much was looked at', async () => {
    const { rt, render } = await memory();
    const { out, review } = await render({ units: units(), draft: ['assets/talk.mp4'] });
    expect(review.delivery?.deliverable).toBe(false);
    expect(await recordLook(rt, out, [10, 30, 45, 75])).toMatchObject({ deliverable: false, review: { unseen: [], worstUnseen: [] }, left: [] });
  });

  it('two looks written side by side both count', async () => {
    const { rt, render } = await memory();
    const { out } = await render({ units: units() });
    await Promise.all([recordLook(rt, out, [10]), recordLook(rt, out, [30]), recordLook(rt, out, [45]), recordLook(rt, out, [75])]);
    expect(await deliveryFor(rt, out)).toMatchObject({ deliverable: true });
  });
});

const disk: DiskRuntime = await createDiskRuntime();
afterAll(() => disk.cleanup());
const ffmpeg = await hasFfmpeg(disk);
const at = (p: string): string => disk.path.join(disk.dir, p);

describe.skipIf(!ffmpeg)('the forms of popost video look on a recorded render', () => {
  /** Two one-second shots joined by a cut, recorded as a render of a project with those two shots. */
  const recorded = async (name: string): Promise<void> => {
    await runFfmpegOk(disk, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc2=s=160x284:r=30:d=1', '-f', 'lavfi', '-i', 'smptebars=s=160x284:r=30:d=1',
      '-filter_complex', '[0:v][1:v]concat=n=2:v=1:a=0,format=yuv420p[v]', '-map', '[v]', '-c:v', 'libx264', '-preset', 'veryfast', '-metadata', 'title=' + name, at(name)]);
    await reviewRender(disk, at('p'), at(name), { fps: 30, units: [{ id: 'a', n: 1, kind: 'shot', from: 0, to: 30, state: name + '-a' }, { id: 'b', n: 2, kind: 'shot', from: 30, to: 60, state: name + '-b' }] });
  };
  beforeAll(async () => {
    await disk.fs.writeFile(at('p/video.json'), '{"version":1}');
    await disk.fs.writeFile(at('ref/measure.json'), JSON.stringify({
      source: { width: 160, height: 284, fps: 30, frames: 60, duration: 2 }, shots: [{ index: 0, start: 0, end: 30 }, { index: 1, start: 30, end: 60 }],
      boundaries: [{ frame: 30, kind: 'cut', start: 29, end: 30, confidence: 1 }],
    }));
    for (const name of ['like.mp4', 'unseen.mp4', 'overview.mp4', 'reversed.mp4']) await recorded(name);
    // A video no render wrote, to put a render beside.
    await runFfmpegOk(disk, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc=s=160x284:r=30:d=2', '-pix_fmt', 'yuv420p', at('plain.mp4')]);
  }, 120_000);

  it('--shots-like draws every shot and transition, so nothing is left unseen', async () => {
    expect((await runCli(disk, ['video', 'look', 'like.mp4', '--shots-like', 'ref', '--out', 'frames'])).code).toBe(0);
    expect(disk.json()).toMatchObject({ ok: true, review: { unseen: [], worstUnseen: [] }, deliverable: true });
    expect(String(disk.json().next)).toContain('--unseen');
  });

  it('--unseen draws a sheet of each unseen shot, and nothing once all were seen', async () => {
    expect((await runCli(disk, ['video', 'look', 'unseen.mp4', '--unseen', '--out', 'u1', '--width', '80'])).code).toBe(0);
    expect(disk.json()).toMatchObject({ ok: true, shotsFrom: 'unseen', deliverable: true, review: { unseen: [] } });
    expect((disk.json().sheets as { file: string }[]).map((s) => path.basename(s.file))).toEqual(['shot-01.jpg', 'shot-02.jpg']);
    expect((await runCli(disk, ['video', 'look', 'unseen.mp4', '--unseen', '--out', 'u2'])).code).toBe(0);
    expect(disk.json()).toMatchObject({ ok: true, pictures: [], sheets: [], deliverable: true });
    // A video no render wrote has nothing to draw unseen.
    expect((await runCli(disk, ['video', 'look', 'ref/measure.json', '--unseen', '--out', 'u3'])).code).toBe(2);
    expect((await runCli(disk, ['video', 'look', 'unseen.mp4', '--unseen', '--at', '1', '--out', 'u3'])).code).toBe(2);
    expect(String(disk.json().error)).toContain('--unseen');
  });

  it('an overview covers every shot; a look at one moment covers its shot; a render beside the reference counts as well', async () => {
    expect((await runCli(disk, ['video', 'look', 'overview.mp4', '--at', '0.5', '--out', 'o1'])).code).toBe(0);
    expect(disk.json()).toMatchObject({ deliverable: false, review: { unseen: [{ shot: 2, id: 'b', seconds: [1, 2] }] } });
    expect(String(disk.json().next)).toContain('popost video look overview.mp4 --unseen --out review/unseen-');
    expect((await runCli(disk, ['video', 'look', 'overview.mp4', '--out', 'o2'])).code).toBe(0);
    expect(disk.json()).toMatchObject({ shotsFrom: 'measured', deliverable: true });
    // Another video first and the render beside it: the render's frames (B) are what was looked at.
    expect(await deliveryFor(disk, at('reversed.mp4'))).toMatchObject({ deliverable: false, review: { unseen: [{ shot: 1 }, { shot: 2 }] } });
    expect((await runCli(disk, ['video', 'look', 'plain.mp4', '--at', '0.5', '--against', 'reversed.mp4', '--against-at', '1.5', '--out', 'o3'])).code).toBe(0);
    expect(disk.json()).toMatchObject({ deliverable: false, review: { unseen: [{ shot: 1 }] } });
    expect((await runCli(disk, ['video', 'look', 'plain.mp4', '--at', '0.25', '--against', 'reversed.mp4', '--out', 'o4'])).code).toBe(0);
    expect(disk.json()).toMatchObject({ deliverable: true });
  });
});

const ready = ffmpeg && hasChrome();
const W = 180, H = 320;

/** Three one-second shots, a fade into the second; the third is a scene a later step changes. */
const PROJECT: Project = {
  version: 1,
  canvas: { width: W, height: H, fps: 30 },
  materials: [],
  segments: [
    { id: 'one', frames: 30, base: { color: '#d02020' } },
    { id: 'two', frames: 30, base: { color: '#2040c0' }, in: { transition: 'fade', frames: 10 } },
    { id: 'three', frames: 30, base: { scene: 'scenes/three.html' } },
  ],
  tracks: [],
};
const scene = (left: number): string =>
  '<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;width:' + W + 'px;height:' + H + 'px;overflow:hidden;background:#20a040}'
  + 'div{position:absolute;left:' + left + 'px;top:120px;width:100px;height:80px;background:#ffffff}</style></head><body><div></div></body></html>';

describe.skipIf(!ready)('render, look, fix, render, compare (Chrome + ffmpeg)', () => {
  let rt: DiskRuntime;
  beforeAll(async () => {
    rt = await createDiskRuntime();
    await rt.fs.writeFile(path.join(rt.dir, 'project', 'video.json'), JSON.stringify(PROJECT, null, 2));
    await rt.fs.writeFile(path.join(rt.dir, 'project', 'scenes', 'three.html'), scene(40));
    const shots = ['color=c=0xd02020', 'color=c=0x2040c0', 'color=c=0x20a040'].flatMap((c) => ['-f', 'lavfi', '-t', '1', '-i', c + ':s=' + W + 'x' + H + ':r=30']);
    await runFfmpegOk(rt, ['-y', '-loglevel', 'error', ...shots, '-filter_complex', '[0:v][1:v][2:v]concat=n=3:v=1:a=0,format=yuv420p[v]', '-map', '[v]', '-c:v', 'libx264', '-crf', '18', path.join(rt.dir, 'reference.mp4')]);
  }, 60_000);
  afterAll(async () => { await rm(rt.dir, { recursive: true, force: true }); await rt.cleanup(); });
  const render = async (): Promise<Record<string, unknown>> => {
    expect((await runCli(rt, ['video', 'render', 'project', '--out', 'final.mp4', '--pages', '1'])).code).toBe(0);
    return rt.json();
  };
  const unseen = (r: Record<string, unknown>): string[] => shown((r.review as { unseen: Record<string, unknown>[] }).unseen);

  it('only the redrawn shot needs a new look, and the worst shots of the compare need theirs', async () => {
    const first = await render();
    expect(first).toMatchObject({ deliverable: false });
    expect(unseen(first)).toEqual(['shot 1', 'transition 2', 'shot 2', 'shot 3']);
    expect(String(first.next)).toMatch(/^Compare it with the reference: popost video compare reference\.mp4 final\.mp4\. Every shot and transition of a render is looked at once/);
    expect(String(first.next)).toContain('popost video look final.mp4 --unseen --against reference.mp4 --out review/unseen-');
    expect((await runCli(rt, ['video', 'look', 'final.mp4', '--unseen', '--against', 'reference.mp4', '--out', 'review/a', '--width', '90'])).code).toBe(0);
    expect(rt.json()).toMatchObject({ deliverable: true, review: { unseen: [] } });
    expect((rt.json().sheets as { file: string }[]).map((s) => path.basename(s.file))).toEqual(['shot-01.jpg', 'shot-02.jpg', 'shot-03.jpg', 'transition-02.jpg']);

    await rt.fs.writeFile(path.join(rt.dir, 'project', 'scenes', 'three.html'), scene(60));
    const fixed = await render();
    expect((fixed.chunks as { drawnShots?: string[] }).drawnShots).toEqual(['three']);
    expect(unseen(fixed)).toEqual(['shot 3']);
    expect((await runCli(rt, ['video', 'look', 'final.mp4', '--unseen', '--out', 'review/b', '--width', '90'])).code).toBe(0);
    expect((rt.json().sheets as { file: string }[]).map((s) => path.basename(s.file))).toEqual(['shot-03.jpg']);
    expect(rt.json()).toMatchObject({ deliverable: true });

    expect((await runCli(rt, ['video', 'compare', 'reference.mp4', 'final.mp4'])).code).toBe(0);
    const c = rt.json();
    const worst = c.worst as { shot: number; look: string }[];
    expect(c).toMatchObject({ deliverable: false, review: { unseen: [], compared: true } });
    expect((c.review as { worstUnseen: { shot: number }[] }).worstUnseen.map((w) => w.shot)).toEqual(worst.map((w) => w.shot));
    for (const w of worst) expect(String(c.next)).toContain(w.look);
    for (const w of worst) expect((await runCli(rt, w.look.replace(/^popost /, '').split(' '))).code).toBe(0);
    expect(rt.json()).toMatchObject({ deliverable: true, review: { unseen: [], worstUnseen: [], compared: true } });
    // The record stays small: a few hundred bytes a render, compare and look.
    const [file] = await rt.fs.readdir(path.join(rt.dir, '.popost', 'video', 'reviews'));
    expect((await readFile(path.join(rt.dir, '.popost', 'video', 'reviews', file as string))).length).toBeLessThan(4000);
  }, 240_000);
});

describe('the references say it', () => {
  const dir = path.join(PACKAGE_ROOT, 'references');
  const read = (f: string): Promise<string> => readFile(path.join(dir, f), 'utf8');

  it('step 7: every shot looked at, the reasons that hold and those that never do, and a failing check stops delivery', async () => {
    const step7 = await read('video-step-7-deliver.md');
    for (const words of ['`deliverable`', '`unseen`', '`worstUnseen`', '`compared: false`', '--unseen', 'Never a reason', 'is fixed, not noted', 'stop and ask the user', 'their words'])
      expect(step7, words).toContain(words);
    expect(step7).not.toContain('In a later round open only the pictures of the shots the fix changed');
  });

  it('video.md: once per state never means skipping, and several videos are each reviewed fully; the contract agrees', async () => {
    const video = await read('video.md');
    expect(video).toContain('Once per state\nnever means skipping');
    expect(video).toContain('Several videos in one session');
    expect(video).not.toContain('only the ones a decision needs');
    expect(await read('execution-contract.md')).toContain('`deliverable: false`');
  });

  it('every look command in the references uses options look has', async () => {
    const files = (await readdir(dir)).filter((f) => f.endsWith('.md'));
    const text = (await Promise.all(files.map(read))).join('\n');
    const commands = [...text.matchAll(/`(popost video look [^`]*)`/g)].map((m) => m[1] as string);
    expect(commands.some((c) => c.includes('--unseen'))).toBe(true);
    const flags = new Set((loopCommands.look?.spec.options ?? []).map((o) => o.flag));
    for (const c of commands) for (const f of c.match(/--[a-z-]+/g) ?? []) expect(flags.has(f), f + ' in ' + c).toBe(true);
  });
});
