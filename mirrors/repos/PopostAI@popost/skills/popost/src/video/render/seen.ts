/**
 * Whether every part of a render was looked at, from the record of renders and reviews (render/record.ts). A render's
 * shots and transitions each have the state of their picture (render/units.ts); each `popost video look` on a render
 * marks the states of the units its pictures showed as seen. A unit is seen when a look ever showed its state: a
 * render after a fix leaves only the shots the fix redrew unseen, never all of them again, and a render at another
 * scale is the same picture. A worst shot of a compare is seen when a look after that compare showed a moment its look
 * command shows (the look marks it on that compare): a sheet of the whole shot does not stand for the full-size look
 * at where it differs most. Nothing here can tell whether a picture written was opened: the record says what the
 * looks drew, and the agent opens what they drew.
 */
import type { PictureUnit } from './units';
import type { CompareEntry, RenderEntry, WorstShot } from './record';

/** A unit of a recorded render: always with a state (a render that kept no keys gives each unit one of its own). */
export interface RecordedUnit extends PictureUnit { state: string }

/** The record as review needs it. */
export interface SeenRecord { compares: readonly CompareEntry[]; seen?: Readonly<Record<string, number>> }

export interface SeenState {
  /** The render's units whose state no look showed. */
  unseen: RecordedUnit[];
  /** The worst shots of the last compare of the render's state that no look showed since that compare. */
  worstUnseen: WorstShot[];
  /** In a project compared before: whether this state of the project was compared. Absent when it never was. */
  compared?: boolean;
  /** The last compare of this state, when there is one. */
  last?: CompareEntry;
}

/** States kept as seen per project: a shot each fix redraws, over many sessions. */
const SEEN_KEEP = 600;

/** The units a render entry has (with their states), or none for a render recorded before units were. */
export const unitsOfEntry = (r: RenderEntry): RecordedUnit[] => (r.units ?? []).map((u) => ({ ...u, kind: u.kind ?? 'shot' }));

/** The windows of a render entry that show a cast person and name no subject (render/window-units.ts). */
export const unplacedOf = (r: RenderEntry): string[] => (Array.isArray(r.unplaced) ? r.unplaced.filter((x): x is string => typeof x === 'string') : []);

/** The seen map with these states marked at seq, the oldest let go above SEEN_KEEP. */
export const withSeen = (seen: Readonly<Record<string, number>> | undefined, states: readonly string[], seq: number): Record<string, number> => {
  const all = Object.entries({ ...seen, ...Object.fromEntries(states.map((s) => [s, seq])) });
  return Object.fromEntries(all.sort((a, b) => b[1] - a[1]).slice(0, SEEN_KEEP));
};

/**
 * The worst shots of a compare that a look at these frames of a render shows: one of the moments its look command
 * shows, give or take a frame (the seconds are rounded to a hundredth).
 */
export const worstShown = (worst: readonly WorstShot[], fps: number, frames: readonly number[]): number[] =>
  worst.filter((w) => (w.at ?? []).some((s) => frames.some((f) => Math.abs(f - Math.round(s * fps)) <= 1))).map((w) => w.shot);

/** The last compare of a render's state of the project. */
export const lastCompareOf = (compares: readonly CompareEntry[], render: Pick<RenderEntry, 'picture'>): CompareEntry | undefined =>
  compares.filter((c) => c.picture === render.picture).at(-1);

/** What is left to look at in a render; undefined for a render recorded without its units. */
export const seenState = (record: SeenRecord, render: RenderEntry): SeenState | undefined => {
  const units = unitsOfEntry(render);
  if (!units.length) return undefined;
  const seen = record.seen ?? {};
  const unseen = units.filter((u) => seen[u.state] === undefined);
  const last = lastCompareOf(record.compares, render);
  // A worst shot recorded without the moments of its look (an older record) cannot be told looked at: it is not held.
  const worstUnseen = (last?.worst ?? []).filter((w) => (w.at?.length ?? 0) > 0 && !(last?.seen ?? []).includes(w.shot));
  return { unseen, worstUnseen, ...(record.compares.length ? { compared: last !== undefined } : {}), ...(last ? { last } : {}) };
};

/** "2 shots and 1 transition", "1 shot, 1 transition and 2 windows that show a person". */
export const unitsWord = (units: readonly Pick<PictureUnit, 'kind'>[]): string => {
  const count = (k: PictureUnit['kind']): number => units.filter((u) => u.kind === k).length;
  const word = (n: number, one: string, many = one + 's'): string => n + ' ' + (n === 1 ? one : many);
  const parts = [
    ...(count('shot') ? [word(count('shot'), 'shot')] : []), ...(count('transition') ? [word(count('transition'), 'transition')] : []),
    ...(count('window') ? [word(count('window'), 'window that shows a person', 'windows that show a person')] : []),
  ];
  return parts.length > 1 ? parts.slice(0, -1).join(', ') + ' and ' + parts.at(-1) : parts.join('');
};

/**
 * What is unseen and the look that covers it. A window is looked at close up, and only look --unseen draws it so:
 * windowLook, when the look named first is another (the reference's pictures drawn again of the render).
 */
const unseenSentence = (unseen: readonly RecordedUnit[], look: string, windowLook?: string): string[] => {
  const windows = unseen.some((u) => u.kind === 'window');
  return ['Every shot and transition of a render' + (windows ? ', and every window that shows a person,' : '') + ' is looked at once in the state it shows before it is delivered; ' + unitsWord(unseen) + ' of this one ' + (unseen.length === 1 ? 'was' : 'were') + ' never looked at (review.unseen). Run ' + look + ' and open every picture it writes' +
    (windows ? (windowLook ? '; then ' + windowLook + ' for the windows' : '') + ' (window-<id>.jpg: the window close up at its start, middle, end and where it moves; is the person whole, head and shoulders, and placed as meant?)' : '') + '.'];
};

/** The sentences of next that say what is left: the unseen units with the look that covers them, the worst shots with theirs, the compare. */
export const leftSentences = (s: SeenState, o: { unseenLook: string; windowLook?: string; compare?: string; unplaced?: readonly string[] }): string[] => [
  ...(o.unplaced?.length ? [o.unplaced.length + ' window' + (o.unplaced.length === 1 ? ' shows' : 's show') + ' a person of the cast, or a clip in which someone may speak, and ' + (o.unplaced.length === 1 ? 'does' : 'do') + ' not say where the person is or whether one is seen (review.unplaced: ' + o.unplaced.slice(0, 5).map((x) => '"' + x + '"').join(', ') + (o.unplaced.length > 5 ? ' and ' + (o.unplaced.length - 5) + ' more' : '') + '): run popost video check, write the subject it asks for, and render again (the frames are kept).'] : []),
  ...(s.unseen.length ? unseenSentence(s.unseen, o.unseenLook, o.windowLook) : []),
  ...(s.worstUnseen.length ? ['Look at each worst shot of the last compare, at full size, after that compare (review.worstUnseen): ' + s.worstUnseen.map((w) => w.look ?? 'shot ' + w.shot + ' of the compare\'s worst').join('; ') + '.'] : []),
  ...(s.compared === false && o.compare ? [o.compare + ' (this state of the project was never compared).'] : []),
];
