/**
 * The blocks of a fill: which shots are one segment of the project. A generated clip often holds several shots of its
 * own, cut where the model cut them, and a fill plays it over a run of reference shots ("in": "continue"). The cuts
 * between those shots are the reference's, not the clip's: as segments they cut nothing in the picture and are only
 * pieces to keep in step. So a shot that plays the clip of the shot before on, in the same way, joins its segment: one
 * clip, one block of the timeline. A continued shot stays a segment of its own when it carries items or words (they
 * lie in their shot), when it shows the clip another way (speed, sound, fit, ground, focus, resampling, overlay), or
 * when the fill keeps the cuts. A continued shot with the same overlay joins too: the overlay then runs on over the
 * whole block, as its clip does. A subject does not part them: it is in the clip's own time, and the block's base
 * takes the first one its shots give.
 */
import { CONTINUE } from './runs';

type Shot = Record<string, unknown>;
const rec = (s: unknown): Shot => (s && typeof s === 'object' ? (s as Shot) : {});
const filled = (v: unknown): boolean => Array.isArray(v) && v.length > 0;
const SAME = ['footage', 'speed', 'audio', 'fit', 'ground', 'focus', 'resample', 'overlay'] as const;
/** A value as the block compares it: speed defaults to 1; a list or an object (focus, overlay) by its JSON. */
const valueOf = (s: Shot, key: (typeof SAME)[number]): string => JSON.stringify(s[key] ?? (key === 'speed' ? 1 : null));

/** Where a shot lies: its segment, a name of its own, and its frames in the segment when it shares it. */
export interface ShotSpan { id: string; key: string; from?: number; to?: number }

/** For every shot (from 0) the shot its block starts with: itself, or the first shot of the clip it plays on. */
export const shotBlocks = (shots: readonly unknown[], keepCuts = false): number[] => {
  const out: number[] = [];
  shots.forEach((raw, k) => {
    const s = rec(raw), before = rec(shots[k - 1]);
    const plays = typeof s.footage === 'string' && s.in === CONTINUE && k > 0 && typeof before.footage === 'string';
    const same = SAME.every((key) => valueOf(s, key) === valueOf(before, key));
    out.push(!keepCuts && plays && same && !filled(s.items) && !filled(s.words) ? (out[k - 1] as number) : k);
  });
  return out;
};
