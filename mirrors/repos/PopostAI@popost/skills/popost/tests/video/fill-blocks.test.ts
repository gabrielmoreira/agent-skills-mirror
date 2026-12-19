/**
 * A clip that plays on over shots in a row is one segment of the project (retarget/blocks.ts), and what is said of a
 * reference shot is read from the segment that holds it (timeline/shot-segment.ts).
 */
import { describe, expect, it } from 'vitest';
import { shotBlocks } from '../../src/video/retarget/blocks';
import { segmentOfShot } from '../../src/video/timeline/shot-segment';

const CLIP = 'assets/clip-01.mp4';
const on = { footage: CLIP, in: 'continue' };

describe('the blocks of a fill', () => {
  it('joins the shots that play one clip on, and starts a block with every other shot', () => {
    const shots = [{ footage: CLIP, in: 0 }, on, on, { footage: 'assets/clip-02.mp4' }, { footage: 'assets/clip-02.mp4', in: 'continue' }, { picture: 'a.png' }, { footage: CLIP, in: 12 }];
    expect(shotBlocks(shots)).toEqual([0, 0, 0, 3, 3, 5, 6]);
  });

  it('keeps a continued shot apart when it carries items or words, or shows the clip another way', () => {
    expect(shotBlocks([{ footage: CLIP }, { ...on, items: [{ picture: 'logo.png' }] }, on])).toEqual([0, 1, 1]);
    expect(shotBlocks([{ footage: CLIP }, { ...on, words: ['NEW'] }])).toEqual([0, 1]);
    expect(shotBlocks([{ footage: CLIP }, { ...on, speed: 2 }, { ...on, speed: 2 }])).toEqual([0, 1, 1]);
    expect(shotBlocks([{ footage: CLIP }, { ...on, audio: false }])).toEqual([0, 1]);
    expect(shotBlocks([{ footage: CLIP, speed: 1 }, on])).toEqual([0, 0]);
  });

  it('keeps every shot a segment when the fill keeps the cuts', () => {
    expect(shotBlocks([{ footage: CLIP }, on, on], true)).toEqual([0, 1, 2]);
  });
});

describe('the segment that holds a reference shot', () => {
  const project = (...ids: string[]) => ({ segments: ids.map((id) => ({ id, frames: 30, base: { color: '#000' } })) });

  it('is the block named after the last shot at or before it', () => {
    const p = project('shot-01', 'shot-05', 'shot-14');
    expect([0, 3, 4, 12, 13, 16].map((k) => segmentOfShot(p, k))).toEqual([0, 0, 1, 1, 2, 2]);
  });

  it('is the shot\'s own segment in a project with a segment a shot, and in one made by hand', () => {
    expect([0, 1, 2].map((k) => segmentOfShot(project('shot-01', 'shot-02', 'shot-03'), k))).toEqual([0, 1, 2]);
    expect([0, 1, 2].map((k) => segmentOfShot(project('hook', 'demo', 'end'), k))).toEqual([0, 1, 2]);
    expect(segmentOfShot(project('shot-02', 'shot-01'), 1)).toBe(1);
  });
});
