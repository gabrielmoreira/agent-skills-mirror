/**
 * A cover picture at the start of a video (measure/cover.ts): its few frames are no shot of their own. They are
 * counted with the first real shot, so that no time in the video moves, describe says so, its pictures begin after
 * them, and the words read only on the cover are no words of the video.
 */
import { afterAll, describe, expect, it } from 'vitest';
import { createDiskRuntime } from '../../src/testing/disk';
import { pictureSheets } from '../../src/video/describe/frames';
import { describeReference } from '../../src/video/describe/index';
import { hasFfmpeg, runFfmpegOk } from '../../src/video/media/ffmpeg';
import { shotAmount } from '../../src/video/measure/amount';
import { coverFrames, foldCover } from '../../src/video/measure/cover';
import { measureVideo } from '../../src/video/measure/index';
import { withoutCoverText } from '../../src/video/text/cues';
import type { TextCue, TextTrack } from '../../src/video/text/types';
import type { Boundary, ShotMeasure } from '../../src/video/types';

const disk = await createDiskRuntime();
afterAll(() => disk.cleanup());
const ffmpeg = await hasFfmpeg(disk);

const cut = (frame: number, kind: Boundary['kind'] = 'cut'): Boundary => ({ kind, frame, start: frame - 1, end: frame, confidence: 1 }) as Boundary;
/** So many frames of one gray level each. */
const levels = (...runs: [number, number][]) => ({ fps: 30, gray: runs.flatMap(([n, level]) => Array.from({ length: n }, () => new Uint8Array(16).fill(level))) });

describe('the cover at the start', () => {
  it('is a very short still first shot before a cut to a shot that lasts', () => {
    expect(coverFrames(levels([3, 200], [90, 40]), [cut(3)])).toBe(3);
    expect(coverFrames(levels([1, 200], [90, 40]), [cut(1)])).toBe(1);
    expect(coverFrames(levels([90, 40]), [])).toBeUndefined();
    // Longer than a cover, a fast montage, a change that is no cut, a picture that moves.
    expect(coverFrames(levels([9, 200], [90, 40]), [cut(9)])).toBeUndefined();
    expect(coverFrames(levels([4, 200], [5, 40], [90, 90]), [cut(4), cut(9)])).toBeUndefined();
    expect(coverFrames(levels([4, 200], [90, 40]), [cut(4, 'dissolve')])).toBeUndefined();
    expect(coverFrames(levels([1, 200], [1, 180], [1, 160], [90, 40]), [cut(3)])).toBeUndefined();
  });

  it('gives its frames to the shot after it and leaves every other time as it was', () => {
    const shot = (index: number, start: number, end: number) => ({ index, start, end, events: [] }) as unknown as ShotMeasure;
    const r = foldCover([cut(3), cut(60)], [shot(0, 0, 3), shot(1, 3, 60), shot(2, 60, 120)]);
    expect(r.boundaries.map((b) => b.frame)).toEqual([60]);
    expect(r.shots.map((s) => [s.index, s.start, s.end])).toEqual([[0, 0, 60], [1, 60, 120]]);
  });

  it('takes its words with it, and leaves a line that goes on into the shot', () => {
    const cue = (text: string, end: number, samples: number): TextCue => ({ text, start: 0, end, samples, box: [0.2, 0.4, 0.6, 0.1], role: 'title', size: 0.1, confidence: 0.9 });
    const track: TextTrack = { step: 6, sampled: 20, cues: [cue('COVER TITLE', 3, 1), cue('part 1', 60, 10)] };
    expect(withoutCoverText(track, 3).cues.map((c) => c.text)).toEqual(['part 1']);
    expect(withoutCoverText(track, undefined)).toBe(track);
  });

  it.skipIf(!ffmpeg)('is found in a video file: one shot fewer, the same length, and describe never shows or orders it', async () => {
    const file = disk.path.join(disk.dir, 'post.mp4');
    const parts = ['color=c=yellow:s=180x320:r=30:d=0.1', 'testsrc=s=180x320:r=30:d=2', 'color=c=navy:s=180x320:r=30:d=1.5'];
    await runFfmpegOk(disk, ['-y', '-loglevel', 'error', ...parts.flatMap((p) => ['-f', 'lavfi', '-i', p]), '-filter_complex', '[0][1][2]concat=n=3:v=1[v]', '-map', '[v]', '-pix_fmt', 'yuv420p', '-c:v', 'libx264', file]);
    const m = await measureVideo(disk, file, { cover: true });
    expect(m.cover).toEqual({ frames: 3 });
    expect(m.source.frames).toBe(108);
    expect(m.shots.map((s) => [s.index, s.start, s.end])).toEqual([[0, 0, 63], [1, 63, 108]]);
    expect(m.boundaries.map((b) => b.frame)).toEqual([63]);
    const sheets = pictureSheets(m);
    expect(Math.min(...sheets.flatMap((s) => s.frames))).toBe(3);
    const card = describeReference(m, undefined, 'post').files['REFERENCE.md'];
    expect(card).toContain('- Cover: frames 0-2 are a still cover picture (0.10 s) before the video begins. It is not a shot');
    expect(card).toContain('- 2 shots');
    // The jump from the cover to the video is no motion of the first shot: a test pattern that stands has none.
    const plain = await measureVideo(disk, file);
    expect(shotAmount(m, 0)).toBe(shotAmount(plain, 1));
    // Only a reference is read so: a clip or a render that opens on a picture that stands and then jumps shows its cut.
    expect(plain.cover).toBeUndefined();
    expect(plain.shots).toHaveLength(3);
    expect((await measureVideo(disk, file, { cover: true, hardCuts: true })).shots).toHaveLength(3);
  });
});
