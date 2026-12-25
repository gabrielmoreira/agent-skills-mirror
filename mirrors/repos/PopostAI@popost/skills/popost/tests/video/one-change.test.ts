/** In a clip ordered with hard cuts, a slow change over two separate cuts is the shot between them moving, not one transition. */
import { expect, it } from 'vitest';
import { oneChange } from '../../src/video/measure/boundaries';

it('leaves out a ramp that would join two cuts with a shot between them, and keeps every other', () => {
  const chains = [[{ frame: 35 }], [{ frame: 59 }], [{ frame: 74 }, { frame: 76 }]];
  const of = (s: number, e: number): number => oneChange([{ s, e }], chains, 24).length;
  // Over the cuts at 35 and 59 (a second apart); over one; over 59 and 74 at a rate where that is under half a second.
  expect([of(31, 62), of(31, 50), of(1, 23), of(70, 80)]).toEqual([0, 1, 1, 1]);
  expect(oneChange([{ s: 55, e: 80 }], chains, 60)).toHaveLength(1);
});
