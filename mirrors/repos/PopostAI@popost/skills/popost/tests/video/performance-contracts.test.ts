import path from 'node:path';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { afterAll, describe, expect, it } from 'vitest';
import { sha256 } from '../../src/core/util';
import { createDiskRuntime, hasChrome } from '../../src/testing/disk';
import { createTestRuntime, runCli } from '../../src/testing/memory';
import { readFrames } from '../../src/video/eval/readback-frames';
import { hasFfmpeg, runFfmpegOk } from '../../src/video/media/ffmpeg';
import type { ReplicationContract } from '../../src/video/replication/contract';
import { outputPlanProblems } from '../../src/video/replication/production';
import { eventClock, RETIMING_FILE, writeRetimedClock } from '../../src/video/replication/retiming';
import { targetFps } from '../../src/video/retarget/fps';
import { saveTemplate, loadTemplate } from '../../src/video/template/save';
import { fillPackage } from '../../src/video/template/fill';
import { resolve } from '../../src/video/timeline/resolve';
import { openSession } from '../../src/video/render/session';
import { renderVideo } from '../../src/video/render/index';
import { chunkRanges } from '../../src/video/render/chunks';
import type { Measure, Project } from '../../src/video/types';

const project = (frames = 120, fps = 30): Project => ({
  version: 1, canvas: { width: 64, height: 64, fps }, materials: [],
  segments: [{ id: 'shot', frames, base: { color: '#203040' } }], tracks: [],
});
const source = (): ReplicationContract => ({
  format: 'popost-video-replication', version: 1, source: { fingerprint: sha256('source'), fps: 30, frames: 120 },
  audio: { sourceSpeech: 'absent', sourceRoles: [], narration: 'forbid', evidence: [] },
  visual: { medium: 'procedural-3D', style: ['solid'], evidence: [] },
  inventory: { status: 'complete', evidence: [] },
  events: [{ id: 'move', kind: 'camera', objects: ['subject'], span: [30, 90], description: 'The subject moves.', evidence: [] }],
});
const flow = { starts: [0], slots: [120], total: 120, reference: 120, map: (n: number) => Math.round(n <= 60 ? n / 2 : 30 + (n - 60) * 1.5) };

describe('retimed replication clocks', () => {
  const prepare = async () => {
    const rt = createTestRuntime({ programs: { parallelism: 1, tempDir: async () => '/scratch', run: async () => { throw new Error('This metadata-only command must not run a local program.'); } } });
    const c = source(), p = project();
    await rt.fs.writeFile('/work/replication.json', JSON.stringify(c));
    await rt.fs.writeFile('/work/video.json', JSON.stringify(p));
    await writeRetimedClock(rt, '/work', { fps: 30, frames: 120 }, p, flow);
    return { rt, c, p };
  };

  it('validates target events on the fill clock and still rejects drift inside a valid segment', async () => {
    const { rt, c, p } = await prepare();
    const plan = { version: 1, visual: c.visual, events: [{ id: 'move', segment: 'shot', span: [15, 75], method: 'continuous camera', evidence: [] }] };
    await rt.fs.writeFile('/work/replication.plan.json', JSON.stringify(plan));
    expect(await outputPlanProblems(rt, '/work', c, resolve(p))).toEqual([]);
    plan.events[0]!.span = [30, 90];
    await rt.fs.writeFile('/work/replication.plan.json', JSON.stringify(plan));
    expect((await outputPlanProblems(rt, '/work', c, resolve(p))).some(p => p.message.includes('timing drifts'))).toBe(true);
  });

  it('reports the same mapped event spans through the CLI timeline', async () => {
    const { rt } = await prepare();
    const result = await runCli(rt, ['video', 'replication', 'timeline', '/work']);
    expect(result.code, JSON.stringify(rt.json())).toBe(0);
    expect(rt.json()).toMatchObject({ timeline: { events: [{ id: 'move', source: [30, 90], target: [15, 75] }] } });
  });

  it('converts source events at a different FPS through the same fill clock', async () => {
    const { rt, c, p } = await prepare();
    c.source.fps = 24; c.source.frames = 96; c.events[0]!.span = [24, 72];
    await rt.fs.writeFile('/work/replication.json', JSON.stringify(c));
    await writeRetimedClock(rt, '/work', { fps: 30, frames: 120 }, p, flow);
    const clock = await eventClock(rt, '/work', c, resolve(p));
    expect(clock.problems).toEqual([]);
    expect(c.events[0]!.span.map(frame => clock.map?.(frame))).toEqual([15, 75]);
  });

  it('rejects clocks after a source revision, timeline edit, or malformed/nonmonotone map', async () => {
    const { rt, c, p } = await prepare();
    c.events[0]!.description = 'A revised source requirement.';
    expect((await eventClock(rt, '/work', c, resolve(p))).problems).not.toEqual([]);
    const changed = project(121);
    expect((await eventClock(rt, '/work', source(), resolve(changed))).problems).not.toEqual([]);
    const file = '/work/' + RETIMING_FILE;
    const data = JSON.parse(await rt.fs.readText(file)) as { frames: number[] };
    data.frames[20] = 100;
    await rt.fs.writeFile(file, JSON.stringify(data));
    expect((await eventClock(rt, '/work', source(), resolve(p))).problems).not.toEqual([]);
    await rt.fs.writeFile(file, '{');
    expect((await eventClock(rt, '/work', source(), resolve(p))).problems).not.toEqual([]);
  });

  it('writes the clock of a project that shows a video material (its file is read for its rate and length)', async () => {
    const disk = await createDiskRuntime();
    try {
      if (!(await hasFfmpeg(disk))) return;
      await runFfmpegOk(disk, ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=size=64x64:rate=30:duration=4', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', disk.path.join(disk.dir, 'clip.mp4')]);
      const p: Project = { ...project(), materials: [{ id: 'clip', kind: 'video', file: 'clip.mp4' }], segments: [{ id: 'shot', frames: 120, base: { material: 'clip' } }] };
      await disk.fs.writeFile(disk.path.join(disk.dir, 'replication.json'), JSON.stringify(source()));
      await writeRetimedClock(disk, disk.dir, { fps: 30, frames: 120 }, p, flow);
      expect(JSON.parse(await disk.fs.readText(disk.path.join(disk.dir, RETIMING_FILE)))).toMatchObject({ target: { fps: 30, frames: 120 } });
    } finally { await disk.cleanup(); }
  });

  it('removes the old speech map on a later silent fill, retaining the legacy source clock', async () => {
    const { rt, c, p } = await prepare();
    await writeRetimedClock(rt, '/work', { fps: 30, frames: 120 }, p);
    expect(await eventClock(rt, '/work', c, resolve(p))).toEqual({ problems: [] });
  });

  it('locks requested high frame rates without changing the default rate policy', () => {
    expect([targetFps(60), targetFps(60, 60), targetFps(55.64, 60)]).toEqual([30, 60, 60]);
    expect(() => targetFps(60, 0)).toThrow('1 to 120');
    expect(targetFps(60, 59.94)).toBe(59.94);
    expect(() => targetFps(60, Infinity)).toThrow('finite number');
  });

  it('keeps a locked 60 fps through template save and fill instead of halving it again', async () => {
    const rt = createTestRuntime();
    const measure: Measure = {
      version: 1, source: { width: 64, height: 64, fps: 60, frames: 1440, duration: 24, hasAudio: false }, boundaries: [],
      shots: [{ index: 0, start: 0, end: 1440, camera: { kind: 'static', zoomPerS: 0, panPerS: [0, 0], confidence: 1 }, background: '#203040', palette: [{ hex: '#203040', share: 1 }], events: [] }],
      rhythm: { step: 6, change: [] }, signature: { every: 6, width: 16, height: 16, count: 0, data: '' },
    };
    await saveTemplate(rt, { measure, fps: 60, outDir: '/work/template', name: 'High-rate scene' });
    const pkg = await loadTemplate(rt, '/work/template');
    const filled = await fillPackage(rt, pkg, { outDir: '/work/project', fill: { shots: [{ color: '#203040' }] } });
    expect(pkg.template.canvas.fps).toBe(60);
    expect(filled.project?.canvas.fps).toBe(60);
    expect(filled.project?.segments[0]?.frames).toBe(1440);
  });

  it('refuses an incomplete extraction before a text reader can report a partial success', async () => {
    const rt = createTestRuntime({ programs: {
      parallelism: 1, tempDir: async () => '/scratch',
      run: async () => ({ code: 0, stdout: new TextEncoder().encode('#tb 0: 1/30\n' + Array.from({ length: 60 }, (_, k) => '0, ' + k + ', ' + k + ', 1, 100, 0x00000000').join('\n')), stderr: 'Duration: 00:00:02.00\nStream #0:0: Video: h264, yuv420p, 64x64, 30 fps\n' }),
    } });
    await rt.fs.mkdir('/scratch');
    await rt.fs.writeFile('/work/video.mp4', 'synthetic');
    let reads = 0;
    await expect(readFrames(rt, '/work/video.mp4', { read: async () => { reads++; return []; } }, [0, 10, 20], { step: 1 })).rejects.toThrow('extracted 0 of 3');
    expect(reads).toBe(0);
  });

  it('bounds long scenes without changing the covered interval', () => {
    const ranges = chunkRanges(resolve(project(1440, 60)));
    expect(ranges).toHaveLength(6);
    expect(ranges[0]?.[0]).toBe(0); expect(ranges.at(-1)?.[1]).toBe(1440);
    expect(ranges.every(([from, to], k) => to - from <= 240 && (k === 0 || from === ranges[k - 1]?.[1]))).toBe(true);
  });
});

const rt = await createDiskRuntime({ env: { POPOST_CPUS: '1' } });
afterAll(() => rt.cleanup());
const ffmpeg = await hasFfmpeg(rt);

describe.skipIf(!ffmpeg)('long readback lists (ffmpeg)', () => {
  it('extracts all 300 requested frames with a real decoder, normalizing duplicates and input order', async () => {
    const video = path.join(rt.dir, 'source.mp4');
    await runFfmpegOk(rt, ['-y', '-f', 'lavfi', '-i', 'testsrc2=size=32x32:rate=30:duration=20', '-c:v', 'libx264', video]);
    const wanted = Array.from({ length: 300 }, (_, k) => k * 2);
    let read: number[] = [];
    const result = await readFrames(rt, video, { read: async frames => {
      read = frames.map(f => f.frame);
      expect((await readFile(frames[0]!.file)).byteLength).toBeGreaterThan(0);
      return frames.map(f => ({ frame: f.frame, lines: [] }));
    } }, [...wanted].reverse().concat(10, 20), { step: 1 });
    expect(read).toEqual(wanted); expect(result.whole).toBe(300);
  });
});

describe.skipIf(!ffmpeg || !hasChrome())('metadata and long-scene caching (Chrome + ffmpeg)', () => {
  it('computes cache states without calling a scene render, and a later screenshot still seeks it', async () => {
    const dir = path.join(rt.dir, 'metadata');
    await mkdir(path.join(dir, 'scenes'), { recursive: true });
    const p = project(60); p.segments[0]!.base = { scene: 'scenes/clock.html' };
    await writeFile(path.join(dir, 'video.json'), JSON.stringify(p));
    await writeFile(path.join(dir, 'scenes/clock.html'), '<html><body style="margin:0;width:64px;height:64px"><b id="clock">0</b><script>window.__popostScene={render:t=>{document.getElementById("clock").textContent=t.toFixed(3)}}</script></body></html>');
    const session = await openSession(rt, dir);
    try {
      await session.frame(3);
      expect((await session.scenes())[0]?.texts.some(t => t.text === '0.100')).toBe(true);
      const metadata = await session.state(23);
      expect((await session.scenes())[0]?.texts.some(t => t.text === '0.100')).toBe(true);
      await session.frame(23);
      expect((await session.scenes())[0]?.texts.some(t => t.text === '0.767')).toBe(true);
      expect(await session.state(23)).toEqual(metadata);
    } finally { await session.close(); }
  });

  it('reuses unaffected parts of one long scene after a local title edit, with identical decoded pixels', async () => {
    const dir = path.join(rt.dir, 'long-scene'); await mkdir(dir, { recursive: true });
    const p = project(90, 10);
    await mkdir(path.join(dir, 'scenes'));
    p.segments[0]!.base = { scene: 'scenes/long.html' };
    await writeFile(path.join(dir, 'scenes/long.html'), '<html><body style="margin:0;width:64px;height:64px"><script>window.__popostScene={render:t=>{document.body.style.background="rgb("+Math.round(t*20)+",40,60)"}}</script></body></html>');
    p.tracks = [{ id: 'title', type: 'text', text: 'A', box: [0.1, 0.1, 0.8, 0.5], style: 'headline', during: { segment: 'shot', from: 41, to: 79 } }];
    const render = async (name: string, reuse = true) => renderVideo(rt, { projectDir: dir, out: path.join(dir, name + '.mp4'), pages: 1, reuse });
    await writeFile(path.join(dir, 'video.json'), JSON.stringify(p));
    expect((await render('first')).chunks).toEqual({ total: 3, reused: 0 });
    if (p.tracks[0]?.type === 'text') p.tracks[0].text = 'B';
    await writeFile(path.join(dir, 'video.json'), JSON.stringify(p));
    expect((await render('repair')).chunks).toEqual({ total: 3, reused: 2, drawnShots: ['shot'] });
    await render('cold', false);
    const sums = async (name: string) => {
      const r = await runFfmpegOk(rt, ['-loglevel', 'error', '-i', path.join(dir, name + '.mp4'), '-map', '0:v:0', '-f', 'framemd5', '-']);
      return new TextDecoder().decode(r.stdout).split('\n').filter(l => l && !l.startsWith('#'));
    };
    expect(await sums('repair')).toEqual(await sums('cold'));
    await rm(dir, { recursive: true, force: true });
  });
});
