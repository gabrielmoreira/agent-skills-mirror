import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createTestRuntime } from '../../src/testing/memory';
import type { Runtime } from '../../src/runtime';
import type { Measure } from '../../src/video/types';

const computed = vi.hoisted(() => vi.fn());
vi.mock('../../src/video/measure/index', () => ({ measureVideo: computed }));
import { measureCached } from '../../src/video/measure/cache';

const reading = (): Measure => ({
  version: 1, source: { width: 160, height: 90, fps: 30, frames: 60, duration: 2, hasAudio: false },
  boundaries: [], shots: [{ index: 0, start: 0, end: 60 }], rhythm: {}, motion: {}, signature: [],
} as unknown as Measure);

const runtime = () => createTestRuntime({ programs: {
  run: vi.fn(async () => ({ code: 0, stdout: new TextEncoder().encode('ffmpeg test version 1'), stderr: '' })),
  tempDir: async () => '/tmp', parallelism: 2,
} });

describe('content-bound video measurement cache', () => {
  beforeEach(() => { computed.mockReset(); computed.mockImplementation(async () => reading()); });

  it('reuses identical bytes across commands and names without changing any measurement', async () => {
    const rt = runtime();
    await rt.fs.writeFile('/reference.mp4', 'first input');
    await rt.fs.writeFile('/copy.mp4', 'first input');
    const first = await measureCached({ ...rt, project: { dir: '/video-project', kind: 'video' } }, '/reference.mp4');
    const second = await measureCached({ ...rt }, '/copy.mp4');
    expect(second).toEqual(first);
    expect(computed).toHaveBeenCalledTimes(1);
    second.shots.length = 0;
    expect((await measureCached(rt, '/reference.mp4')).shots).toHaveLength(1);
  });

  it('invalidates changed bytes even when their length and path stay the same', async () => {
    const rt = runtime();
    await rt.fs.writeFile('/reference.mp4', 'input A');
    await measureCached(rt, '/reference.mp4');
    await rt.fs.writeFile('/reference.mp4', 'input B');
    await measureCached(rt, '/reference.mp4');
    expect(computed).toHaveBeenCalledTimes(2);
  });

  it('separates measurement limits and ffmpeg identities', async () => {
    const rt = runtime();
    await rt.fs.writeFile('/reference.mp4', 'same input');
    await measureCached(rt, '/reference.mp4');
    await measureCached(rt, '/reference.mp4', { maxSeconds: 1 });
    const changed: Runtime = { ...rt, programs: { ...rt.programs!, run: async () => ({ code: 0, stdout: new TextEncoder().encode('ffmpeg test version 2'), stderr: '' }) } };
    await measureCached(changed, '/reference.mp4');
    expect(computed).toHaveBeenCalledTimes(3);
  });

  it('recomputes corrupted cache records and still works on an unwritable cache', async () => {
    const rt = runtime();
    await rt.fs.writeFile('/reference.mp4', 'same input');
    await measureCached(rt, '/reference.mp4');
    const folder = rt.path.join(rt.cwd, '.popost/video-cache/measure');
    const file = rt.path.join(folder, (await rt.fs.readdir(folder))[0]!);
    const entry = JSON.parse(await rt.fs.readText(file));
    entry.measure.shots[0].end = 59;
    await rt.fs.writeFile(file, JSON.stringify(entry));
    expect((await measureCached(rt, '/reference.mp4')).shots[0]?.end).toBe(60);
    expect(computed).toHaveBeenCalledTimes(2);
    await rt.fs.writeFile('/reference.mp4', 'another input');
    const unwritable: Runtime = { ...rt, fs: { ...rt.fs, writeFile: async () => { throw new Error('read-only cache'); } } };
    expect(await measureCached(unwritable, '/reference.mp4')).toEqual(reading());
    expect(computed).toHaveBeenCalledTimes(3);
    const readonly: Runtime = { ...rt, env: { POPOST_VIDEO_CACHE: 'off' } };
    expect(await measureCached(readonly, '/reference.mp4')).toEqual(reading());
    expect(computed).toHaveBeenCalledTimes(4);
  });

  it('shares in-flight work and never stores a source replaced during measurement', async () => {
    const rt = runtime();
    await rt.fs.writeFile('/reference.mp4', 'before');
    computed.mockImplementationOnce(async () => {
      await rt.fs.writeFile('/reference.mp4', 'after');
      return reading();
    });
    await measureCached(rt, '/reference.mp4');
    await rt.fs.writeFile('/reference.mp4', 'before');
    await Promise.all([measureCached(rt, '/reference.mp4'), measureCached(rt, '/reference.mp4')]);
    expect(computed).toHaveBeenCalledTimes(2);
  });
});
