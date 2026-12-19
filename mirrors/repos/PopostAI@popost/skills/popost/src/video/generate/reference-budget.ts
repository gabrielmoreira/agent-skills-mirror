/**
 * The seconds ordered for speaking clips against the reference's, before anything is paid for. A video that follows
 * its clips' speech is about as long as its speaking clips together, so clips ordered for more seconds than the
 * reference gives their lines make a longer video however each of them was sized. Pure arithmetic on the list and
 * the template's times.
 *
 * Each clip with beats has a place on the reference's clock: it starts where its first shot starts (clipZero), and
 * what the reference gives it reaches to where the next speaking clip starts, or to the end of the shot its last
 * line ends in when that is earlier. Seconds ordered beyond that cannot be shown without making the video longer.
 * The sum of the clips' seconds against the sum of what the reference gives them is an error above LENGTH_TOLERANCE,
 * with the clips that take most and the seconds to take off each; a single clip far over what it is given is a
 * warning. A length the user asked for scales what the reference gives (length-asked.ts). Clips that are made
 * already are counted, and the error is a warning when none of the list is still to be paid for.
 *
 * A list without beats (a project made from a reference without a template's times) is held as a whole: its speaking
 * clips together are not longer than the reference.
 */
import { error, warning } from '../project/check-common';
import { LENGTH_TOLERANCE, type LengthAsked } from '../project/length-asked';
import type { Problem } from '../types';
import { clipZero, isDialogue, isFreeForm, type BeatTimes, type DialogueSpeech } from './dialogue';

/** A second of rounding the total may also be over by. */
const ROUNDING = 1;
/** One clip over what the reference gives it by more than this, in seconds and as a share of it, is said even when the total holds. */
const ONE_CLIP = { seconds: 2, share: 0.5 } as const;
/** The clips an error names. */
const NAMED = 5;

export interface ClipPlace {
  file: string;
  /** Whole seconds ordered. */
  seconds: number;
  /** Its first shot (from 1), where it starts on the reference's clock and what the reference gives it, in seconds. */
  shot: number;
  start: number;
  given: number;
  /** seconds - given. */
  over: number;
  /** The beats of the clip that are mostly said after what the reference gives it: lines of the next clip's time. */
  late: number[];
}

interface Speaking { file: string; seconds: number; speech: DialogueSpeech; made: boolean }

const r1 = (v: number): number => Math.round(v * 10) / 10;
const shotAt = (shots: readonly number[], frame: number): number => Math.max(0, shots.reduce((k, start, i) => (start <= frame ? i : k), 0));

/** The speaking clips of a list that name beats of the template, each with its place on the reference's clock, in the order of the reference. */
export const clipPlaces = (clips: readonly Speaking[], times: BeatTimes): ClipPlace[] => {
  const end = times.frames ?? Math.max(0, ...times.beats.map((b) => b.end));
  const placed = clips.flatMap((c) => {
    const zero = clipZero(c.speech, times);
    const beats = c.speech.lines.flatMap((l) => (l && Number.isInteger(l.beat) && times.beats[l.beat as number] ? [l.beat as number] : []));
    return zero === undefined || !beats.length ? [] : [{ ...c, zero, beats }];
  }).sort((a, b) => a.zero - b.zero);
  return placed.map((c): ClipPlace => {
    const next = placed.find((o) => o.zero > c.zero)?.zero ?? end;
    const lastEnd = Math.max(...c.beats.map((b) => times.beats[b]?.end ?? 0));
    const shotEnd = times.shots[shotAt(times.shots, Math.max(c.zero, lastEnd - 1)) + 1] ?? end;
    const until = Math.max(c.zero + 1, Math.min(next, shotEnd));
    const given = (until - c.zero) / times.fps;
    const late = c.beats.filter((b) => { const t = times.beats[b]; return t !== undefined && (t.start + t.end) / 2 >= until; });
    return { file: c.file, seconds: c.seconds, shot: shotAt(times.shots, c.zero) + 1, start: r1(c.zero / times.fps), given: r1(given), over: r1(c.seconds - given), late };
  });
};

const speakingOf = (requests: readonly unknown[], made: ReadonlySet<string>): Speaking[] =>
  requests.flatMap((r): Speaking[] => {
    const q = r as { file?: unknown; seconds?: unknown; speech?: unknown } | null;
    if (!q || typeof q !== 'object' || typeof q.file !== 'string' || !/\.(mp4|mov|webm)$/i.test(q.file) || typeof q.seconds !== 'number' || !isDialogue(q.speech)) return [];
    return [{ file: q.file, seconds: q.seconds, speech: q.speech, made: made.has(q.file) }];
  });

const FIX_BEATS =
  'Take the seconds off the clips named. Where a clip runs into the next one\'s time, a line said across the cut belongs to the clip of the shot most of it is said in (give that clip the beat; a first line may begin a little before its shot), or make one clip for consecutive shots of one person and play it across them ("in": "continue"): fewer clips lose fewer seconds to rounding, leads and tails. ';
const FIX_ASKED = 'Only when the user asked for another length, run the command with --length-seconds N --length-asked "<the user\'s words>".';

export interface ReferenceBudget { places: ClipPlace[]; ordered: number; reference: number; problems: Problem[] }

/**
 * The list's speaking clips against the reference. times: the template's (clips with beats); referenceSeconds: the
 * reference's length, for a list without beats; asked: the length the user asked for; made: the files that exist.
 */
export const referenceBudget = (requests: readonly unknown[], o: { times?: BeatTimes; referenceSeconds?: number; asked?: LengthAsked; made?: ReadonlySet<string> }): ReferenceBudget => {
  const speaking = speakingOf(requests, o.made ?? new Set());
  const toPay = speaking.some((c) => !c.made);
  const level = toPay ? error : warning;
  const times = o.times;
  const withBeats = times ? speaking.filter((c) => !isFreeForm(c.speech, times)) : [];
  if (times && withBeats.length) {
    const places = clipPlaces(withBeats, times);
    const whole = (times.frames ?? 0) / times.fps;
    const scale = o.asked && whole > 0 ? o.asked.seconds / whole : 1;
    const ordered = places.reduce((n, p) => n + p.seconds, 0), reference = r1(places.reduce((n, p) => n + p.given, 0) * scale);
    const worst = [...places].map((p) => ({ ...p, over: r1(p.seconds - p.given * scale) })).filter((p) => p.over > 0).sort((a, b) => b.over - a.over);
    const said = (p: ClipPlace): string => p.file + ' (from shot ' + p.shot + '): ' + p.seconds + ' s ordered, the reference gives it ' + r1(p.given * scale) + ' s, ' + p.over + ' s too many'
      + (p.late.length ? ' (beat' + (p.late.length === 1 ? ' ' : 's ') + p.late.join(', ') + (p.late.length === 1 ? ' is' : ' are') + ' mostly said in the next clip\'s time)' : '');
    if (ordered > reference * (1 + LENGTH_TOLERANCE) + ROUNDING)
      return { places, ordered, reference, problems: [level('seconds', 'The speaking clips are ordered for ' + ordered + ' s in all; the reference gives their lines ' + reference + ' s' + (o.asked ? ' (at the length the user asked for, ' + o.asked.seconds + ' s)' : '') + ': ' + Math.round((ordered / reference - 1) * 100) + '% more, above ' + LENGTH_TOLERANCE * 100 + '%. A video that follows its clips\' speech would be that much longer than the reference. The clips that take most: ' + worst.slice(0, NAMED).map(said).join('; ') + (worst.length > NAMED ? '; and ' + (worst.length - NAMED) + ' more' : '') + '.',
        (toPay ? '' : 'The clips are made already: nothing more is paid for them; trim them in the timeline (start each where its first word is, end its shot after its last). ') + FIX_BEATS + FIX_ASKED)] };
    const single = worst.filter((p) => p.over > Math.max(ONE_CLIP.seconds, p.given * scale * ONE_CLIP.share));
    return { places, ordered, reference, problems: single.map((p) => warning('seconds', said(p) + '.', 'Order it shorter when its lines allow; else it is cut in the timeline to what the reference gives it.')) };
  }
  const ordered = speaking.reduce((n, c) => n + c.seconds, 0);
  const reference = o.asked?.seconds ?? o.referenceSeconds;
  if (reference === undefined || !speaking.length || ordered <= reference * (1 + LENGTH_TOLERANCE) + ROUNDING) return { places: [], ordered, reference: reference ?? 0, problems: [] };
  const longest = [...speaking].sort((a, b) => b.seconds - a.seconds).slice(0, NAMED).map((c) => c.file + ' (' + c.seconds + ' s)').join(', ');
  return { places: [], ordered, reference: r1(reference), problems: [level('seconds', 'The speaking clips are ordered for ' + ordered + ' s in all; ' + (o.asked ? 'the length the user asked for is ' : 'the whole reference is ') + r1(reference) + ' s. A video that follows its clips\' speech would be longer than that by more than ' + LENGTH_TOLERANCE * 100 + '%. The longest: ' + longest + '.',
    'Order each clip for the seconds its lines need (materials --check lists them as speechBudget), shorten lines, or leave lines out that the reference does not say. ' + FIX_ASKED)] };
};
