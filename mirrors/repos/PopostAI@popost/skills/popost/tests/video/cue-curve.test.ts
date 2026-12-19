/**
 * The rules of the maintainer's cue check (tools/video/check-cues.ts): where a picture's change starts and peaks on its
 * change curve, how far a sound cue sits from it, and what the check proposes for a misplaced cue.
 */
import { describe, expect, it } from 'vitest';
import { changesOf, curvesOfGrey, FAINT_LEVEL, judgeCues, LEVEL, proposeCues, seenCurves } from '../../tools/video/cue-curve';

/** A curve of n frames, quiet but for the values given at their frames. */
const curve = (n: number, at: Record<number, number>): number[] => Array.from({ length: n }, (_v, f) => at[f] ?? 0);

describe('the change curve', () => {
  it('starts a change where the curve leaves quiet, and where it jumps inside a running change', () => {
    const d = curve(40, { 10: 0.01, 11: 0.02, 12: 0.01, 13: 0.01, 14: 0.08, 15: 0.06, 30: 0.0001 });
    const changes = changesOf(d);
    expect(changes.map((c) => [c.onset, c.by])).toEqual([[10, 'start'], [14, 'jump']]);
    expect(changes[1]?.peak).toBe(14);
  });

  it('counts pixels that start to change where nothing moved before, as a new element does inside a running move', () => {
    const w = 20, h = 10, frames = 6, raw = new Uint8Array(w * h * frames);
    for (let f = 0; f < frames; f++) {
      raw[f * w * h + f] = 255; // a dot that moves one pixel a frame along the top row
      if (f >= 4) raw.fill(255, f * w * h + 5 * w + 10, f * w * h + 5 * w + 16); // a bar that appears on frame 4
    }
    const { d, fresh } = curvesOfGrey(raw, w, h);
    expect(d[4]).toBeGreaterThan(d[3] as number);
    expect(fresh[4]).toBeCloseTo(6 / (w * h), 5);
    expect(fresh[3]).toBe(0);
  });

  /** Frames of a flat grey picture in which a box brightens from frame 8 on, by step(f) grey levels on frame f. */
  const ramp = (box: [number, number, number, number], step: (f: number) => number): Uint8Array => {
    const w = 320, h = 180, frames = 30, raw = new Uint8Array(w * h * frames).fill(40), [x0, y0, bw, bh] = box;
    let level = 40;
    for (let f = 8; f < frames; f++) {
      level += step(f);
      for (let y = y0; y < y0 + bh; y++) raw.fill(level, f * w * h + y * w + x0, f * w * h + y * w + x0 + bw);
    }
    return raw;
  };
  const seen = (raw: Uint8Array) => seenCurves(curvesOfGrey(raw, 320, 180, LEVEL), curvesOfGrey(raw, 320, 180, FAINT_LEVEL));

  it('sees a slow change over a large area start, as a dissolve or a flash through white does', () => {
    // A 100 x 60 box (10% of the frame) brightens by 3 levels a frame from frame 8: under LEVEL, over FAINT_LEVEL.
    const raw = ramp([110, 60, 100, 60], () => 3);
    expect(curvesOfGrey(raw, 320, 180).d.some((v) => v > 0)).toBe(false);
    const { d, fresh } = seen(raw);
    expect(d[7]).toBe(0);
    expect(d[8]).toBeCloseTo(6000 / (320 * 180), 5);
    expect(judgeCues(d, [{ at: 8 / 30, cue: 'whoosh' }], 30, fresh)[0]?.verdict).toBe('ok');
    // Faster from frame 14 (7 levels a frame), it passes LEVEL there: its pixels are not new, they have moved for frames.
    const raw2 = ramp([110, 60, 100, 60], (f) => (f < 14 ? 3 : 7));
    expect(curvesOfGrey(raw2, 320, 180).fresh[14]).toBeGreaterThan(0);
    expect(seen(raw2).fresh[14]).toBe(0);
  });

  it('does not count a faint change over a small area: the edge of a card easing out of rest', () => {
    // A 100 x 2 strip (0.3% of the frame) brightening by 3 levels a frame is not yet seen.
    const { d } = seen(ramp([110, 60, 100, 2], () => 3));
    expect(d.every((v) => v === 0)).toBe(true);
  });
});

describe('judging cues', () => {
  it('measures each cue against its change: the onset, a peak for pop, a peak or the landing for impact', () => {
    const d = curve(70, { 10: 0.01, 11: 0.02, 12: 0.025, 13: 0.004, 55: 0.01, 56: 0.01 });
    const [whoosh, late, impact, pop, lost] = judgeCues(d, [
      { at: 9 / 30, cue: 'whoosh' }, { at: 16 / 30, cue: 'whoosh' }, { at: 13 / 30, cue: 'impact' }, { at: 12 / 30, cue: 'pop' }, { at: 32 / 30, cue: 'tick' },
    ], 30);
    expect(whoosh).toMatchObject({ verdict: 'ok', offsetFrames: -1, change: 10 });
    expect(late).toMatchObject({ verdict: 'late', offsetFrames: 6 });
    expect(impact).toMatchObject({ verdict: 'ok', by: 'landing' });
    expect(pop).toMatchObject({ verdict: 'ok', offsetFrames: 0 });
    expect(lost).toMatchObject({ verdict: 'nothing' });
  });

  it('leaves a cue of a row inside a running change for the eye instead of calling it misplaced', () => {
    const d = curve(40, Object.fromEntries(Array.from({ length: 20 }, (_v, i) => [10 + i, 0.01])));
    const cues = [0, 1, 2].map((i) => ({ at: (10 + 6 * i) / 30, cue: 'tick' }));
    expect(judgeCues(d, cues, 30).map((v) => v.verdict)).toEqual(['ok', 'inside', 'inside']);
  });
});

describe('proposals', () => {
  it('moves early and late cues to their change, removes cues on nothing, and keeps one sound for an entry that moves', () => {
    const d = curve(80, { 20: 0.01, 21: 0.01, 50: 0.01 });
    const cues = [{ at: 12 / 30, cue: 'whoosh', gain: 0.5 }, { at: 51 / 30, cue: 'tick', gain: 0.3 }, { at: 70 / 30, cue: 'draw', gain: 0.4 }];
    const p = proposeCues(d, cues, judgeCues(d, cues, 30), 30);
    expect(p).toEqual({ cues: [{ at: 0.667, cue: 'whoosh', gain: 0.5 }, { at: 51 / 30, cue: 'tick', gain: 0.3 }], moved: 1, removed: 1 });
    const alone = [{ at: 0, cue: 'whoosh', gain: 0.5 }];
    expect(proposeCues(d, alone, judgeCues(d, alone, 30), 30)?.cues).toEqual([{ at: 0.667, cue: 'whoosh', gain: 0.5 }]);
  });

  it('proposes nothing for a picture that never changes, and keeps a cue on a faintly moving picture', () => {
    const still = curve(40, {});
    const cues = [{ at: 0, cue: 'whoosh', gain: 0.5 }];
    expect(proposeCues(still, cues, judgeCues(still, cues, 30), 30)).toBeUndefined();
    const faint = curve(60, { 5: 0.01, 40: 0.00005, 41: 0.00005 });
    expect(judgeCues(faint, [{ at: 40 / 30, cue: 'type' }], 30)[0]).toMatchObject({ verdict: 'ok', by: 'faint', change: 40 });
    const away = curve(60, { 5: 0.01, 40: 0.00005, 41: 0.00005, 42: 0.00005, 43: 0.00005, 44: 0.00005 });
    expect(judgeCues(away, [{ at: 43 / 30, cue: 'type' }], 30)[0]?.verdict).toBe('inside');
  });

  it('proposes nothing when every cue is on its change', () => {
    const d = curve(30, { 10: 0.01 });
    const cues = [{ at: 10 / 30, cue: 'swish', gain: 0.4 }];
    expect(proposeCues(d, cues, judgeCues(d, cues, 30), 30)).toBeUndefined();
  });
});
