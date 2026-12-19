import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createDiskRuntime, type DiskRuntime } from '../../src/testing/disk';
import { extractFrame, extractFrames } from '../../src/video/media/decode';
import { hasFfmpeg, runFfmpegOk } from '../../src/video/media/ffmpeg';

const rt: DiskRuntime = await createDiskRuntime({ env: { POPOST_CPUS: '2' } });
afterAll(() => rt.cleanup());
const ready = await hasFfmpeg(rt);
const at = (name: string) => rt.path.join(rt.dir, name);
const pixels = async (file: string) => (await runFfmpegOk(rt, ['-v', 'error', '-i', file, '-f', 'rawvideo', '-pix_fmt', 'rgb24', 'pipe:1'])).stdout;

describe.skipIf(!ready)('batch review extraction keeps exact source-frame pixels', () => {
  beforeAll(async () => {
    for (const vfr of [false, true]) {
      await runFfmpegOk(rt, ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'testsrc2=s=160x90:r=30:d=2',
        ...(vfr ? ['-vf', 'setpts=PTS+floor(N/7)*2/(30*TB)', '-fps_mode', 'vfr'] : []), '-c:v', 'ffv1', at(vfr ? 'vfr.mkv' : 'cfr.mkv')]);
    }
  });

  it.each(['cfr', 'vfr'])('matches standalone extraction for %s, including late, repeated and unsorted requests', async (name) => {
    const frames = [58, 0, 23, 23, 7, 48];
    let decodes = 0;
    const counted = { ...rt, programs: { ...rt.programs!, run: async (...args: Parameters<NonNullable<typeof rt.programs>['run']>) => {
      if (args[0].includes('-vf')) decodes++;
      return rt.programs!.run(...args);
    } } };
    const extracted = await extractFrames(counted, at(name + '.mkv'), frames, at(name + '-batch'), 96);
    expect(decodes).toBe(1);
    expect([...extracted.keys()]).toEqual([0, 7, 23, 48, 58]);
    for (const frame of [...new Set(frames)]) {
      const single = at(name + '-' + frame + '.jpg');
      await extractFrame(rt, at(name + '.mkv'), frame, single, 96);
      expect(await pixels(extracted.get(frame)!), 'frame ' + frame).toEqual(await pixels(single));
    }
  });

  it('rejects invalid and unavailable frames rather than relabelling another picture', async () => {
    await expect(extractFrames(rt, at('cfr.mkv'), [1.5], at('invalid'))).rejects.toThrow('whole numbers');
    await expect(extractFrames(rt, at('cfr.mkv'), [7, 600], at('missing'))).rejects.toThrow('source frame 600');
    await extractFrames(rt, at('cfr.mkv'), [7, 58], at('reused'));
    await expect(extractFrames(rt, at('cfr.mkv'), [7, 600], at('reused'))).rejects.toThrow('source frame 600');
    expect(await extractFrames(rt, at('cfr.mkv'), [], at('empty'))).toEqual(new Map());
  });
});
