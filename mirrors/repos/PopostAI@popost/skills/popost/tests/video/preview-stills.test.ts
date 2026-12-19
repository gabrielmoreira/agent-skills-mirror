import { describe, expect, it } from 'vitest';
import { createTestRuntime } from '../../src/testing/memory';
import { resolve } from '../../src/video/timeline/resolve';
import type { Renderer } from '../../src/video/render/index';
import { COVER_FILE, coverFrame, projectStills, shotFrames, STILLS_DIR } from '../../src/video/preview/stills';
import type { Project } from '../../src/video/types';

const project = (frames: number[]): Project => ({ version: 1, canvas: { width: 1080, height: 1920, fps: 30 }, materials: [], segments: frames.map((n, i) => ({ id: 's' + i, frames: n, base: { color: '#111111' } })), tracks: [] });

/** A renderer that draws nothing: each frame is its number and the scale it was opened at, so a test reads both back. */
const recorder = () => {
  const opened: { scale?: number; frames: number[] }[] = [];
  const open = async (_rt: unknown, _dir: string, opts: { scale?: number }): Promise<Renderer> => {
    const session = { scale: opts.scale, frames: [] as number[] }; opened.push(session);
    return { width: 0, height: 0, frames: 10_000, frame: async (n) => { session.frames.push(n); return Buffer.from('frame ' + n + ' at ' + opts.scale); }, close: async () => undefined };
  };
  return { opened, open };
};

describe('cover and shot stills of a saved project', () => {
  it('the cover is three seconds in, or a tenth of the way for a short video', () => {
    expect(coverFrame(resolve(project([600, 600])))).toBe(90);
    expect(coverFrame(resolve(project([60, 60])))).toBe(12);
    expect(coverFrame(resolve(project([1])))).toBe(0);
  });
  it('every shot is shown by its middle frame, the one the Studio asks for', () => {
    expect(shotFrames(resolve(project([60, 30, 90])))).toEqual([30, 75, 135]);
  });
  it('draws the cover large and the shots small, and names a shot by its frame', async () => {
    const rt = createTestRuntime(); const { opened, open } = recorder();
    const r = resolve(project([60, 30, 90]));
    const { files, problem } = await projectStills(rt, '/work/P', r, 'one', open);
    expect(problem).toBeUndefined();
    expect(files.map((f) => f.path)).toEqual([STILLS_DIR + '/' + COVER_FILE, STILLS_DIR + '/f000030.jpg', STILLS_DIR + '/f000075.jpg', STILLS_DIR + '/f000135.jpg']);
    expect(opened).toEqual([{ scale: 1280 / 1920, frames: [18] }, { scale: 320 / 1920, frames: [30, 75, 135] }]);
    expect(await rt.fs.readText('/work/P/.studio/stills/f000075.jpg')).toBe('frame 75 at ' + 320 / 1920);
    expect(files[1]).toMatchObject({ bytes: ('frame 30 at ' + 320 / 1920).length, absolute: '/work/P/.studio/stills/f000030.jpg' });
  });
  it('draws nothing again while the project is the same, and everything again once it changed', async () => {
    const rt = createTestRuntime(); const { opened, open } = recorder();
    const r = resolve(project([60, 30]));
    const first = await projectStills(rt, '/work/P', r, 'one', open);
    const again = await projectStills(rt, '/work/P', r, 'one', open);
    expect(opened).toHaveLength(2); expect(again.files).toEqual(first.files);
    const changed = await projectStills(rt, '/work/P', resolve(project([60])), 'two', open);
    expect(opened).toHaveLength(4);
    // The still of the shot that is gone is not kept to be saved as if it belonged to this state.
    expect(changed.files.map((f) => f.path)).toEqual([STILLS_DIR + '/' + COVER_FILE, STILLS_DIR + '/f000030.jpg']);
    expect(await rt.fs.stat('/work/P/.studio/stills/f000075.jpg')).toBeNull();
  });
  it('draws again when a still was deleted', async () => {
    const rt = createTestRuntime(); const { opened, open } = recorder(); const r = resolve(project([60]));
    await projectStills(rt, '/work/P', r, 'one', open); await rt.fs.rm('/work/P/.studio/stills/cover.jpg');
    expect((await projectStills(rt, '/work/P', r, 'one', open)).files).toHaveLength(2); expect(opened).toHaveLength(4);
  });
  it('a machine that cannot draw saves without stills and says why', async () => {
    const rt = createTestRuntime();
    const result = await projectStills(rt, '/work/P', resolve(project([60])), 'one', async () => { throw new Error('no browser here'); });
    expect(result).toEqual({ files: [], problem: 'no browser here' });
  });
});
