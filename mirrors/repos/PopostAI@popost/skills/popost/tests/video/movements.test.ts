/**
 * The movements of a long animation (measure/movements.ts): where it is divided, what each part says, the pictures
 * drawn of it, and the shots that are left alone. Made-up motion curves only.
 */
import { describe, expect, it } from 'vitest';
import { describeReference } from '../../src/video/describe/index';
import { PART_FRAMES, partFile, pictureSheets } from '../../src/video/describe/frames';
import { videoQuestions } from '../../src/video/elements/questions';
import { MOST_PARTS, partFrames, partsOfShot, shotParts } from '../../src/video/measure/movements';
import { splitLongShots } from '../../src/video/template/split';
import type { Measure } from '../../src/video/types';

const STEP = 2, FPS = 30;
/** Runs of [seconds, value] as motion samples 1/15 s apart. */
const curve = (...runs: [number, number][]): number[] => runs.flatMap(([s, v]) => Array.from({ length: Math.round(s * 15) }, () => v));
const video = (amount: number[], share = 0.94): Measure => {
  const frames = amount.length * STEP + 1;
  return {
    version: 1, source: { width: 576, height: 1024, fps: FPS, frames, duration: frames / FPS, hasAudio: false }, boundaries: [],
    shots: [{ index: 0, start: 0, end: frames, camera: { kind: 'unknown', zoomPerS: 0, panPerS: [0, 0], confidence: 0 }, background: '#f2ede9', palette: [{ hex: '#f2ede9', share }], events: [] }],
    rhythm: { step: 3, change: [] }, signature: { every: 3, width: 16, height: 16, count: 0, data: '' }, motion: { step: STEP, amount },
  } as Measure;
};
/** Moves 2 s, rests 1 s, a new picture at once, moves 4 s, rests 1 s, moves 5 s, rests 2 s. */
const LONG = video(curve([2, 3], [1, 0], [1 / 15, 9], [4, 2], [1, 0], [5, 3], [2, 0]));

describe('the movements of a long animation', () => {
  it('is divided where a new picture stands at once and at the longest rests', () => {
    const parts = partsOfShot(LONG, 0);
    expect(parts.map((p) => [Number((p.start / FPS).toFixed(1)), p.newPicture])).toEqual([[0, false], [3.1, true], [7.5, false]]);
    expect(parts[0]?.end).toBe(parts[1]?.start);
    expect(parts[2]?.end).toBe(LONG.shots[0]?.end);
  });

  it('says when each movement starts and ends, bridging a sample that holds still', () => {
    const m = video(curve([3, 3], [2 / 15, 0], [2, 3], [1, 0], [5, 2], [1, 0]));
    const moves = partsOfShot(m, 0, 60)[0]?.movements ?? [];
    expect(moves.map((x) => [Number((x.start / FPS).toFixed(1)), Number((x.end / FPS).toFixed(1))])).toEqual([[0, 5.1], [6.1, 11.1]]);
  });

  it('leaves filmed shots, short shots and still pictures alone', () => {
    const run = curve([2, 3], [1, 0], [9, 3]);
    expect(partsOfShot(video(run, 0.4), 0)).toEqual([]);
    expect(partsOfShot(video(curve([2, 3], [1, 0], [5, 3])), 0)).toEqual([]);
    expect(partsOfShot(video(curve([12, 0])), 0)).toEqual([]);
    const { motion: _none, ...bare } = video(run);
    expect(shotParts(bare as Measure)).toEqual([[]]);
  });

  it('is cut for clips between its movements, at a new picture first', () => {
    const cuts = (m: Measure, max: number): number[] => splitLongShots(m, max).measure.shots.slice(1).map((s) => Number((s.start / FPS).toFixed(1)));
    // 15.1 s: two parts are enough at 12.5 s, and the new picture at 3.1 s goes before the rest at 7.5 s.
    expect(cuts(LONG, 12.5)).toEqual([3.1]);
    expect(cuts(LONG, 8)).toEqual([7.5]);
    expect(cuts(LONG, 6)).toHaveLength(3);
    const { measure, added } = splitLongShots(LONG, 6);
    expect(added).toBe(3);
    expect(measure.shots.every((s) => s.end - s.start <= 6 * FPS)).toBe(true);
    expect(measure.shots.map((s) => s.start)).toEqual(expect.arrayContaining(partsOfShot(LONG, 0).map((p) => p.start)));
    expect(measure.boundaries.every((b) => b.kind === 'cut' && b.confidence === 0)).toBe(true);
    // The same curve on filmed ground: equal parts.
    expect(cuts(video(curve([2, 3], [1, 0], [1 / 15, 9], [4, 2], [1, 0], [5, 3], [2, 0]), 0.4), 8)).toEqual([7.6]);
    expect(cuts(video(curve([2, 3], [1, 0], [1 / 15, 9], [4, 2], [1, 0], [5, 3], [2, 0]), 0.4), 12.5)).toEqual([7.6]);
  });

  it('never makes more parts than are worth opening', () => {
    const many = video(Array.from({ length: 60 }, () => curve([2, 3], [1, 0])).flat());
    const n = shotParts(many).flat().length;
    expect(n).toBeGreaterThan(1);
    expect(n).toBeLessThanOrEqual(MOST_PARTS);
  });

  it('draws each part densely where it moves, and keeps both ends of every movement', () => {
    const parts = partsOfShot(LONG, 0);
    for (const p of parts) {
      const frames = partFrames(p, PART_FRAMES);
      expect(frames.length).toBeLessThanOrEqual(PART_FRAMES);
      expect(frames[0]).toBe(p.start);
      expect([...frames].sort((a, b) => a - b)).toEqual(frames);
      for (const x of p.movements) expect(frames).toContain(x.start);
    }
    const sheets = pictureSheets(LONG).filter((s) => s.kind === 'part');
    expect(sheets.map((s) => s.file)).toEqual([partFile(1, 1), partFile(1, 2), partFile(1, 3)]);
  });

  it('is said in the shot\'s file, the card and the reader\'s questions, and nowhere for other shots', () => {
    const { files } = describeReference(LONG, undefined, 'x', undefined, undefined, { pictures: true });
    expect(files['shots/01.md']).toContain('## Movements, part by part');
    expect(files['shots/01.md']).toContain('Part 2, 3.07-');
    expect(files['shots/01.md']).toContain('a new picture stands at once at 3.07');
    expect(files['REFERENCE.md']).toContain('shots/NN-part-PP.jpg');
    expect(videoQuestions(LONG, undefined, () => true).pictures).toContain(partFile(1, 2));
    const filmed = describeReference(video(LONG.motion?.amount ?? [], 0.3), undefined, 'x', undefined, undefined, { pictures: true }).files;
    expect(filmed['shots/01.md']).not.toContain('Movements, part by part');
    expect(filmed['REFERENCE.md']).not.toContain('part-PP');
  });
});
