/**
 * Footage of another frame rate than the canvas's (timeline/footage.ts, media/footage.ts, project/check-cadence.ts,
 * measure/repeats.ts): the nearest-frame mapping and its pace, the interpolated sequence ("resample": "interpolate")
 * and the pictures the build makes for it, the warning check gives where a clip stutters, and the repeats a measure
 * finds in a render.
 */
import { readdir } from 'node:fs/promises';
import { afterAll, describe, expect, it } from 'vitest';
import { createDiskRuntime } from '../../src/testing/disk';
import { runCli } from '../../src/testing/memory';
import { hasFfmpeg, runFfmpegOk } from '../../src/video/media/ffmpeg';
import { interpolateFrames, type InterpolateJob } from '../../src/video/media/footage';
import { frameSteps } from '../../src/video/media/motion';
import { measureVideo } from '../../src/video/measure/index';
import { repeatsIn } from '../../src/video/measure/repeats';
import { checkProject } from '../../src/video/project/check';
import { parseProject } from '../../src/video/project/schema';
import { unevenUses } from '../../src/video/project/check-cadence';
import { cadenceOf, frameUrl, sequenceIndex, sequenceKey, sequenceLength, sourceFrame, sourcePosition, usedFrames, usedSequences } from '../../src/video/timeline/footage';
import { resolve } from '../../src/video/timeline/resolve';
import type { FootageFacts, Problem, Project } from '../../src/video/types';
import { decodePng, projectDir } from './make-fixtures';

const rt = await createDiskRuntime();
afterAll(async () => { await rt.cleanup(); });
const ready = await hasFfmpeg(rt);

const SOURCE = { fps: 24, frames: 120 };
const play = (o: { start?: number; in?: number; speed?: number; resample?: 'interpolate' } = {}) => ({ material: 'clip', start: o.start ?? 0, in: o.in ?? 0, speed: o.speed ?? 1, ...(o.resample ? { resample: o.resample } : {}) });

/** A project: one clip of `fps` as the base of a segment of 60 frames on a canvas of canvasFps. */
const clipProject = (canvasFps: number, base: Record<string, unknown> = {}): Project => ({
  version: 1,
  canvas: { width: 320, height: 180, fps: canvasFps },
  materials: [{ id: 'clip', kind: 'video', file: 'assets/clip.mp4' }],
  segments: [{ id: 'shot', frames: 60, base: { material: 'clip', ...base } as Project['segments'][number]['base'] }],
  tracks: [],
});
const facts = (fps: number, o: Partial<FootageFacts> = {}): Record<string, FootageFacts> => ({ clip: { width: 320, height: 180, fps, frames: 120, hasAudio: false, ...o } });

describe('the mapping of footage to project frames', () => {
  it('nearest: frame i shows in + round(i x fps x speed / canvas fps); interpolate: the exact position between', () => {
    expect([0, 1, 2, 3, 4, 5].map((n) => sourceFrame(play({ in: 6 }), SOURCE, 30, n))).toEqual([6, 7, 8, 8, 9, 10]);
    expect([0, 1, 2, 5].map((n) => sourcePosition(play({ in: 6, resample: 'interpolate' }), SOURCE, 30, n))).toEqual([6, 6.8, 7.6, 10]);
    // Without interpolation the position is the frame shown, so an overlay stands still on a repeated frame.
    expect(sourcePosition(play({ in: 6 }), SOURCE, 30, 3)).toBe(8);
    // Speed counts in both; the end of the clip holds its last frame.
    expect(sourcePosition(play({ in: 6, speed: 2, resample: 'interpolate' }), SOURCE, 30, 5)).toBe(14);
    expect(sourcePosition(play({ in: 100, resample: 'interpolate' }), SOURCE, 30, 1000)).toBe(119);
  });

  it('an interpolated use has one picture a project frame up to the last position inside the clip', () => {
    // From frame 6 there are 113 frames of room: 113 x 30 / 24 = 141.25, so pictures 0 .. 141.
    expect(sequenceLength(play({ in: 6 }), SOURCE, 30)).toBe(142);
    expect(sequenceLength(play({ in: 119 }), SOURCE, 30)).toBe(1);
    // A position landing exactly on the last frame is kept: 24 frames at speed 1 on 24 fps.
    expect(sequenceLength(play({ in: 95 }), SOURCE, 24)).toBe(25);
    expect([29, 30, 40, 1000].map((n) => sequenceIndex(play({ start: 30, in: 6 }), SOURCE, 30, n))).toEqual([0, 0, 10, 141]);
    expect(sequenceKey(play({ in: 6, speed: 1.5 }))).toBe('6@1.5');
  });

  it('the paces of the usual rates: 24 on 30 repeats one frame in five, unevenly; 15 on 30 is even; 24 on 25 repeats one a second', () => {
    expect(cadenceOf(play(), SOURCE, 30, 0, 59)).toEqual({ frames: 60, repeats: 12, skips: 0, even: false });
    expect(cadenceOf(play(), { fps: 15, frames: 120 }, 30, 0, 59)).toMatchObject({ repeats: 29, even: true });
    expect(cadenceOf(play(), SOURCE, 24, 0, 59)).toEqual({ frames: 60, repeats: 0, skips: 0, even: true });
    expect(cadenceOf(play(), SOURCE, 25, 0, 49)).toMatchObject({ frames: 50, repeats: 2, even: false });
    // 30 on 24 skips one source frame in five.
    expect(cadenceOf(play(), { fps: 30, frames: 300 }, 24, 0, 47)).toMatchObject({ repeats: 0, skips: 12, even: false });
    // The pace is counted only while the clip lasts: a held last frame is not a repeat.
    expect(cadenceOf(play({ in: 110 }), SOURCE, 30, 0, 59).frames).toBe(12);
  });

  it('resolve keeps the option, gives the sequence its length, and the frame paths follow the option', () => {
    const near = resolve(clipProject(30, { in: 6 }), facts(24));
    const inter = resolve(clipProject(30, { in: 6, resample: 'interpolate' }), facts(24));
    const p = inter.segments[0]?.base.kind === 'video' ? inter.segments[0].base.play : undefined;
    expect(p).toMatchObject({ in: 6, speed: 1, resample: 'interpolate' });
    expect(inter.footage?.clip).toMatchObject({ width: 320, height: 180, sequences: { '6@1': { frames: 142 } } });
    expect(near.footage?.clip?.sequences).toBeUndefined();
    // The build extracts the source frames of nearest uses only, and makes the sequences of interpolated ones.
    expect(usedFrames(near).get('clip')?.length).toBe(48);
    expect(usedFrames(inter).get('clip')).toBeUndefined();
    expect(usedSequences(inter)).toMatchObject([{ material: 'clip', key: '6@1', count: 60 }]);
    const withDirs = { ...inter, footage: { clip: { ...inter.footage!.clip!, dir: '.cache/video/a', sequences: { '6@1': { frames: 142, dir: '.cache/video/b' } } } } };
    if (!p) throw new Error('no play');
    expect(frameUrl(withDirs, p, 3)).toBe('.cache/video/b/000003.png');
    expect(frameUrl({ ...withDirs, segments: near.segments }, { ...p, resample: undefined } as typeof p, 3)).toBe('.cache/video/a/000008.png');
  });

  it('the schema takes "nearest" and "interpolate", and nothing else', () => {
    const ok = parseProject(clipProject(30, { resample: 'interpolate' }));
    expect(ok.problems.filter((x) => x.level === 'error')).toEqual([]);
    expect(ok.project?.segments[0]?.base).toMatchObject({ material: 'clip', resample: 'interpolate' });
    expect(parseProject(clipProject(30, { resample: 'smooth' })).problems.some((x) => x.level === 'error' && x.at.includes('resample'))).toBe(true);
    // On a picture it is an error with its place.
    const picture = { ...clipProject(30, { resample: 'interpolate' }), materials: [{ id: 'clip', kind: 'image' as const, file: 'assets/a.png' }] };
    expect(checkProject(picture).some((x) => x.level === 'error' && x.at === 'segments[0].base.resample')).toBe(true);
  });
});

describe('the uses check names', () => {
  const uses = (canvasFps: number, base: Record<string, unknown> = {}, o: Partial<FootageFacts> = {}) => {
    const project = clipProject(canvasFps, base);
    return unevenUses(project, resolve(project, facts(24, o)), facts(24, o));
  };

  it('a nearest use whose pace repeats two or more frames a second unevenly', () => {
    expect(uses(30)).toMatchObject([{ at: 'segments[0].base', kind: 'repeat', perSecond: 6, every: 5, from: 0, count: 48 }]);
    expect(uses(25)).toEqual([]);
    expect(uses(24)).toEqual([]);
    expect(uses(30, { resample: 'interpolate' })).toEqual([]);
  });

  it('never a clip in which a person speaks: by its mode, or by the speech its receipt times', () => {
    expect(uses(30, { soundMode: 'speech' })).toEqual([]);
    expect(uses(30, {}, { speech: [[0.2, 1.5]] })).toEqual([]);
    expect(uses(30, {}, { sound: 'speech' })).toEqual([]);
  });
});

/** A clip of `fps` with a white square moving 4 px a frame over a dark ground (or standing still). */
const squareClip = async (file: string, fps: number, seconds: number, moving = true): Promise<void> => {
  await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=0x202020:s=320x180:r=' + fps + ':d=' + seconds, '-f', 'lavfi', '-i', 'color=c=white:s=30x30:r=' + fps + ':d=' + seconds,
    '-filter_complex', '[0:v][1:v]overlay=x=' + (moving ? "'20+n*4'" : '40') + ':y=70', '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12', file]);
};

describe.skipIf(!ready)('interpolated pictures', () => {
  it('picture 0 is source frame "in" itself, a picture on a whole position is that frame, and the ones between move on evenly', async () => {
    const file = rt.path.join(rt.dir, 'ramp.mp4');
    // Each frame one step brighter than the one before: a picture's brightness says its position.
    await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', "color=c=black:s=64x36:r=24:d=3,geq=lum='16+N*1.5':cb=128:cr=128", '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-qp', '0', '-preset', 'ultrafast', file]);
    const job = (at: number, dir: string, count: number): InterpolateJob => ({ file, dir: rt.path.join(rt.dir, dir), in: at, speed: 1, canvasFps: 30, count, width: 64, height: 36, colour: { matrix: 'bt709', range: 'tv' }, source: { width: 64, height: 36, fps: 24, frames: 72 } });
    expect(await interpolateFrames(rt, job(6, 'from6', 12))).toEqual({ extracted: 12, reused: 0 });
    expect((await readdir(rt.path.join(rt.dir, 'from6'))).filter((f) => f.endsWith('.png')).sort()).toEqual(Array.from({ length: 12 }, (_v, j) => String(j).padStart(6, '0') + '.png'));
    await interpolateFrames(rt, job(10, 'from10', 1));
    const mean = async (dir: string, j: number): Promise<number> => {
      const img = await decodePng(Buffer.from(await rt.fs.readFile(rt.path.join(rt.dir, dir, String(j).padStart(6, '0') + '.png'))));
      let sum = 0;
      for (let i = 0; i < img.data.length; i += 3) sum += img.data[i] ?? 0;
      return sum / (img.data.length / 3);
    };
    const means = await Promise.all(Array.from({ length: 12 }, (_v, j) => mean('from6', j)));
    // Position 6 + 5 x 0.8 = 10: picture 5 is source frame 10, as picture 0 of a sequence from 10 is.
    expect(Math.abs((means[5] ?? 0) - (await mean('from10', 0)))).toBeLessThan(0.6);
    for (let j = 1; j < 12; j++) expect(means[j], 'picture ' + j + ' later than the one before').toBeGreaterThan((means[j - 1] ?? 0) + 0.3);
    // A second call finds them made.
    expect(await interpolateFrames(rt, job(6, 'from6', 12))).toEqual({ extracted: 0, reused: 12 });
  });

  it('check warns about a clip that stutters where it moves, and not when it holds still or is interpolated', async () => {
    const run = async (canvasFps: number, base: Record<string, unknown>, moving: boolean): Promise<Problem[]> => {
      const dir = await projectDir('popost-resample-', clipProject(canvasFps, base));
      await squareClip(rt.path.join(dir, 'assets', 'clip.mp4'), 24, 4, moving);
      expect((await runCli(rt, ['video', 'check', dir])).code).toBe(0);
      return (rt.json() as { problems: Problem[] }).problems.filter((x) => x.at.endsWith('.resample'));
    };
    const moving = await run(30, {}, true);
    expect(moving).toHaveLength(1);
    expect(moving[0]).toMatchObject({ level: 'warning', at: 'segments[0].base.resample' });
    expect(moving[0]?.message).toContain('24 fps clip on a 30 fps canvas: 6 frames a second show the frame before again');
    expect(moving[0]?.fix).toContain('"resample": "interpolate"');
    expect(await run(30, {}, false)).toEqual([]);
    expect(await run(30, { resample: 'interpolate' }, true)).toEqual([]);
    expect(await run(25, {}, true)).toEqual([]);
    const noop = await run(24, { resample: 'interpolate' }, true);
    expect(noop.map((x) => x.message)).toEqual([expect.stringContaining('changes nothing')]);
  }, 120_000);

  it('a measure finds the steady repeats of a 24 fps clip shown at 30, and none in the clip itself or an interpolated one', async () => {
    const clip = rt.path.join(rt.dir, 'square24.mp4');
    await squareClip(clip, 24, 3);
    const nearest = rt.path.join(rt.dir, 'nearest30.mp4'), smooth = rt.path.join(rt.dir, 'smooth30.mp4');
    await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-i', clip, '-vf', 'fps=30', '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12', nearest]);
    await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-i', clip, '-vf', 'minterpolate=fps=30:mi_mode=mci', '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12', smooth]);
    const repeats = async (file: string) => (await measureVideo(rt, file)).shots.map((s) => s.repeats);
    expect(await repeats(nearest)).toEqual([{ every: 5, frames: expect.any(Number), perSecond: 6 }]);
    expect(await repeats(clip)).toEqual([undefined]);
    expect(await repeats(smooth)).toEqual([undefined]);
  }, 120_000);
});

describe('repeats in a row of steps', () => {
  const frames = (steps: number[]): Uint8Array[] => steps.reduce<Uint8Array[]>((out, d) => [...out, (out.at(-1) ?? new Uint8Array(4)).map((v) => v + d)], [new Uint8Array(4)]);

  it('steady repeats on steady motion are the pattern; a still shot or a burst is not', () => {
    const fiveth = Array.from({ length: 60 }, (_v, k) => (k % 5 === 4 ? 0 : 2));
    expect(frameSteps(frames([2, 0, 3]))).toEqual([2, 0, 3]);
    expect(repeatsIn(frames(fiveth), 30, 0, 60)).toEqual({ every: 5, frames: 12, perSecond: 6 });
    expect(repeatsIn(frames(fiveth.map(() => 0)), 30, 0, 60)).toBeUndefined();
    expect(repeatsIn(frames(fiveth.map((d, k) => (k < 30 ? d : 0))), 30, 0, 60)).toBeUndefined();
    expect(repeatsIn(frames(fiveth.map(() => 2)), 30, 0, 60)).toBeUndefined();
  });
});
