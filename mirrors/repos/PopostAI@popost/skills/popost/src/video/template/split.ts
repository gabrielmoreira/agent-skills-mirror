/**
 * A shot longer than a material can be is cut into parts with hard cuts between them. A template whose shots are filled
 * by generated clips needs this: a generator makes clips of a few seconds, and one of them cannot cover a shot of
 * thirteen. A filmed shot is cut into parts of equal length. A long animation is cut between its movements
 * (measure/movements.ts), where a new picture stands if it can be: a cut in the middle of a movement leaves the hand
 * and what it moves to two clips that know nothing of each other. The cuts are ours, not the reference's: they are
 * written with confidence 0.
 */
import { partsOfShot } from '../measure/movements';
import type { Boundary, Measure, ShotMeasure } from '../types';

interface Place { at: number; cost: number }

/** Costs of a cut besides being one more: at a rest between movements, and inside a movement longer than a part may be. */
const AT_REST = 1, IN_MOVEMENT = 10, ONE_MORE = 100;

const evenly = (start: number, end: number, max: number): number[] => {
  const parts = Math.max(1, Math.ceil((end - start) / max));
  return Array.from({ length: parts - 1 }, (_, p) => start + Math.round(((end - start) * (p + 1)) / parts));
};

/** The fewest cuts among the places that leave no part longer than max, new pictures before rests; then the evener parts. */
const cheapest = (start: number, end: number, places: readonly Place[], max: number): number[] | undefined => {
  const all: Place[] = [{ at: start, cost: 0 }, ...places, { at: end, cost: 0 }];
  const best: ({ cost: number; cuts: number[] } | undefined)[] = [{ cost: 0, cuts: [] }];
  for (let i = 1; i < all.length; i++) {
    const to = all[i] as Place;
    for (let j = 0; j < i; j++) {
      const from = all[j] as Place, before = best[j], length = to.at - from.at;
      if (!before || length > max) continue;
      const cost = before.cost + to.cost + ONE_MORE + (length / max) ** 2 / all.length;
      if (cost < (best[i]?.cost ?? Infinity)) best[i] = { cost, cuts: to.at === end ? before.cuts : [...before.cuts, to.at] };
    }
  }
  return best[all.length - 1]?.cuts;
};

const cutsOf = (m: Measure, k: number, s: ShotMeasure, max: number): number[] => {
  if (s.end - s.start <= max) return [];
  const parts = partsOfShot(m, k);
  const places = parts.flatMap((p, i): Place[] => [
    ...(i > 0 ? [{ at: p.start, cost: p.newPicture ? 0 : AT_REST }] : []),
    ...evenly(p.start, p.end, max).map((at) => ({ at, cost: IN_MOVEMENT })),
  ]);
  return (places.length ? cheapest(s.start, s.end, places, max) : undefined) ?? evenly(s.start, s.end, max);
};

export const splitLongShots = (m: Measure, maxSeconds: number): { measure: Measure; added: number } => {
  const max = Math.max(1, Math.floor(maxSeconds * m.source.fps));
  const shots: ShotMeasure[] = [];
  const boundaries: Boundary[] = [];
  for (const [k, s] of m.shots.entries()) {
    const into = k > 0 ? m.boundaries[k - 1] : undefined;
    if (into) boundaries.push(into);
    const at = [s.start, ...cutsOf(m, k, s, max), s.end];
    for (const [p, start] of at.slice(0, -1).entries()) {
      const end = at[p + 1] as number;
      if (p > 0) boundaries.push({ frame: start, kind: 'cut', start: start - 1, end: start, confidence: 0 });
      shots.push({ ...s, index: shots.length, start, end, events: s.events.filter((e) => e.start >= start && e.start < end) });
    }
  }
  return { measure: { ...m, shots, boundaries }, added: shots.length - m.shots.length };
};
