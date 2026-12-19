/**
 * The finished length of a video made from a reference, against the reference's. A re-make that runs more than
 * LENGTH_TOLERANCE longer or shorter than its reference is not the video that was asked for, however good its shots:
 * an error, with the shots that add (or lose) most, at check, preflight and render. The reference's length is what
 * the template kept of it (its end card and the platform's mark are not in reference.facts.json), else the measured
 * file's. Only a length the user asked for changes what the video is held to (length-asked.ts): a table that maps
 * the reference's clock to the new one says where things moved, not that the user wanted a longer video.
 */
import type { Problem } from '../types';
import { error } from './check-common';
import { LENGTH_TOLERANCE, type LengthAsked } from './length-asked';

/** The shots an error names. */
const NAMED = 5;
/** A shot is named when it differs from the reference's by at least this many seconds. */
const NAMED_FROM = 0.5;

/** The reference's shots as the project's record keeps them (template/facts.ts). */
export interface ShotLength { index: number; segment: string; frames: number }

/** What of a resolved timeline the check reads. */
export interface TimelineLength { canvas: { fps: number }; frames: number; segments: readonly { id: string; start: number; end: number }[] }

export interface LengthInput {
  timeline: TimelineLength;
  /** The reference's shots with the frame rate of their clock, when the project keeps them. */
  shots?: { fps: number; shots: readonly ShotLength[] };
  /** The reference's length in seconds when only that is known. */
  referenceSeconds?: number;
  asked?: LengthAsked;
}

const s1 = (v: number): string => v.toFixed(1) + ' s';

/** Each segment of the project against the reference's shots it was made of, in seconds: the differences, largest first. */
const contributions = (i: LengthInput, sign: 1 | -1): string[] => {
  if (!i.shots) return [];
  const reference = new Map<string, { frames: number; shots: number[] }>();
  for (const s of i.shots.shots) { const g = reference.get(s.segment) ?? { frames: 0, shots: [] }; reference.set(s.segment, { frames: g.frames + s.frames, shots: [...g.shots, s.index + 1] }); }
  return i.timeline.segments.flatMap((seg) => {
    const ref = reference.get(seg.id);
    if (!ref) return [];
    const now = (seg.end - seg.start) / i.timeline.canvas.fps, was = ref.frames / (i.shots?.fps ?? 1);
    return [{ by: (now - was) * sign, text: 'shot' + (ref.shots.length === 1 ? ' ' : 's ') + ref.shots.join(', ') + ' (' + seg.id + '): ' + s1(now) + ' for the reference\'s ' + s1(was) + ' (' + (now >= was ? '+' : '-') + s1(Math.abs(now - was)) + ')' }];
  }).filter((c) => c.by >= NAMED_FROM).sort((a, b) => b.by - a.by).slice(0, NAMED).map((c) => c.text);
};

/** The error of a video that runs too far from the length it is held to; [] for a project made from no reference. */
export const finishedLengthProblems = (i: LengthInput): Problem[] => {
  const reference = i.shots && i.shots.fps > 0 ? i.shots.shots.reduce((n, s) => n + s.frames, 0) / i.shots.fps : i.referenceSeconds;
  const target = i.asked?.seconds ?? reference;
  if (target === undefined || !(target > 0) || !i.timeline.frames) return [];
  const now = i.timeline.frames / i.timeline.canvas.fps;
  const share = now / target - 1;
  if (Math.abs(share) <= LENGTH_TOLERANCE + 1e-9) return [];
  const longer = share > 0;
  // Against a length the user asked for the reference's shots are not the measure, so none is named.
  const most = i.asked ? [] : contributions(i, longer ? 1 : -1);
  const held = i.asked ? 'the length the user asked for is ' + s1(target) + ' ("' + i.asked.asked + '")' : 'its reference is ' + s1(target) + ' (without the end card or platform mark the template left out)';
  return [error('(length)',
    'The video is ' + s1(now) + '; ' + held + ': ' + Math.round(Math.abs(share) * 100) + '% ' + (longer ? 'longer' : 'shorter') + ', more than ' + LENGTH_TOLERANCE * 100 + '%.'
      + (most.length ? ' The shots that ' + (longer ? 'add' : 'lose') + ' most: ' + most.join('; ') + '.' : i.shots && !i.asked && !i.timeline.segments.length ? ' popost video check names the shots that ' + (longer ? 'add' : 'lose') + ' most.' : ''),
    (longer
      ? 'Bring these shots back to the reference\'s length: start a speaking clip where its first word is ("in") and end its shot after its last word, so that no silence before, between or after the lines is shown; shorten a line that is said longer than its beat; cut a hold nobody speaks in. A clip ordered longer than its lines need is ordered again only among the clips the user agreed to. '
      : 'Give these shots the reference\'s length: let the footage or the scene play on, or put back a line or a shot that was left out. ')
    + 'Only when the user asked for another length is it kept: run template fill (or materials) with --length-seconds N --length-asked "<the user\'s words>". A timing table or a note does not change the length the video is held to; if it cannot be reached, deliver nothing as finished and tell the user the length and why.')];
};
