/**
 * What a scene sets to happen outside its shot (scene/events.ts): sound cues and animations after the shot ends, on
 * the scene's own clock or the one "planned" gives it, and the lines it waited for that its shot did not have.
 */
import { describe, expect, it } from 'vitest';
import type { SceneFact } from '../../src/video/page/contract';
import { sceneEventProblems } from '../../src/video/scene/events';

const fact = (over: Partial<SceneFact>): SceneFact => ({ segment: 3, src: 'scenes/a.html', width: 64, height: 36, overflowing: [], clipped: [], elements: 4, texts: [], cues: [], ...over });

describe('scene events outside the shot', () => {
  it('names the cues and animations that start after the shot ends, on the clock of the scene', () => {
    const f = fact({ cues: [{ at: 1, cue: 'whoosh', gain: 0.6 }, { at: 8.4, cue: 'impact', gain: 1 }], starts: [0.2, 7.9, 9] });
    const p = sceneEventProblems('segments[3].base.scene', 'scenes/a.html', f, { seconds: 7.8, offset: 0 });
    expect(p.map((x) => [x.level, x.at])).toEqual([['warning', 'segments[3].base.scene'], ['warning', 'segments[3].base.scene']]);
    expect(p[0]?.message).toBe('The scene "scenes/a.html" declares 1 sound cue at 8.40 s, and its shot ends at 7.80 s of its clock: it is never heard.');
    expect(p[1]?.message).toContain('starts 2 animations at 7.90 s, 9.00 s');
    expect(p[0]?.fix).toContain('"planned"');
    // Written for 9 s and given "planned": 9 over a 7.8 s shot, its clock reaches 9 s at the end: nothing is lost.
    expect(sceneEventProblems('x', 'scenes/a.html', fact({ cues: f.cues, starts: [0.2, 7.9, 8.9] }), { seconds: 7.8, offset: 0, rate: 9 / 7.8 })).toEqual([]);
    // An offset moves the clock of the animations, not the cues (they count from the segment's start).
    expect(sceneEventProblems('x', 'scenes/a.html', fact({ starts: [9] }), { seconds: 7.8, offset: 2 })).toEqual([]);
  });

  it('names what the scene waited for and its shot did not have', () => {
    const p = sceneEventProblems('x', 'scenes/a.html', fact({ missed: ['line 4', 'beat 9'] }), { seconds: 3, offset: 0 });
    expect(p).toMatchObject([{ level: 'warning', message: 'The scene "scenes/a.html" waits for line 4, beat 9, which its shot does not have: it falls back to the time it gave instead.' }]);
    expect(sceneEventProblems('x', 'scenes/a.html', fact({}), { seconds: 3, offset: 0 })).toEqual([]);
  });
});
