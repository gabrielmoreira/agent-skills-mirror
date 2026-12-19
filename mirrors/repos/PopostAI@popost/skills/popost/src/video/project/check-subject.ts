/**
 * What a window or an opening is meant to show, held against what it shows. A use of a picture or clip may say what it
 * is about and where that is in the picture (types.ts Subject, written by whoever looked at its frames); then, for
 * every window (an image or video item, a base its fit crops) and every opening an overlay leaves over a base
 * (check-opening.ts), at its start, middle and end and wherever the subject's keys fall: a subject cut by the window is
 * an error that names the side, the moment and the "focus" or the box that would hold it; a subject whole but far off
 * the middle or tiny in it is a warning. A use of a file that shows a person of the cast (subject-cast.ts) in a window
 * or under an opening must say where that person is: an error until it does, so that nobody delivers a window
 * nobody looked into. A use that names no subject and shows no one of the cast is left to the agent's judgement.
 */
import type { Box, Problem, Project, Resolved, Subject } from '../types';
import { coverCut, windowBox, windowsOf, type Window } from '../timeline/clock';
import { moveFrames } from '../presets/window';
import { sourcePosition } from '../timeline/footage';
import { error, warning } from './check-common';
import { openingMoves, opens, secondsList, type SegmentOpening } from './check-opening';
import { onCanvas, viewAt, type WindowView } from './window-view';

/** More than this share of the subject's width or height outside what is shown is a cut (its box is drawn by eye). */
export const SUBJECT_CUT = 0.1;
/** The subject's middle further from the window's middle than this share of the window's width or height. */
export const OFF_MIDDLE = 0.2;
/** A subject narrower and lower than this share of the window is tiny in it. */
export const TINY = 0.2;
/** A base whose fit keeps less than this share of its picture's width or height frames it like a window (a 16:9 clip on a 4:5 canvas keeps 70%); a few percent cut off a full-frame clip do not. */
export const FRAMED = 0.8;

type Size = { width: number; height: number };
const r2 = (v: number): number => Math.round(v * 100) / 100;
const r3 = (v: number): number => Math.round(v * 1000) / 1000;
const pct = (v: number): string => Math.round(Math.max(0, v) * 100) + '%';
const boxText = (b: Box): string => '[' + b.map(r3).join(', ') + ']';

/** The box of a subject at a second of its clip: its box, or its keys with straight lines between them, held at the ends. */
export const subjectAt = (s: Subject, seconds: number): Box => {
  if (s.box || !s.keys?.length) return s.box ?? [0, 0, 1, 1];
  const keys = s.keys;
  const i = keys.findIndex((k) => k.at > seconds);
  if (i === 0) return keys[0]?.box ?? [0, 0, 1, 1];
  if (i < 0) return keys.at(-1)?.box ?? [0, 0, 1, 1];
  const a = keys[i - 1], b = keys[i];
  if (!a || !b) return [0, 0, 1, 1];
  const t = (seconds - a.at) / Math.max(1e-9, b.at - a.at);
  return a.box.map((v, j) => v + ((b.box[j] ?? v) - v) * t) as Box;
};

/** A window with what the project says it is about and what the tools know of what it shows. */
export interface SubjectWindow {
  window: Window;
  /** Its place in video.json, and its name in a sentence. */
  at: string;
  who: string;
  subject?: Subject;
  /** The cast roles its file shows (subject-cast.ts): [] when a record says it shows no one, absent when no record says. */
  cast?: string[];
  /**
   * A clip no record speaks of that may show someone who speaks (subject-cast.ts heardOf, or the reference speaking on
   * camera in its shot): why, in a few words. Its window must say whether it shows a person.
   */
  voice?: string;
  /** Whether it shows a person: the subject says so, or its file shows one of the cast. */
  person: boolean;
  /** A base seen through the opening its overlay leaves. */
  opening?: SegmentOpening;
  /** A window: an item, a base its fit crops by more than 1 - FRAMED, or a base under an opening. A base that fills the canvas is none. */
  framed: boolean;
  size?: Size;
}

/**
 * Every window of the timeline with its subject, its cast and its opening. sizes: by window id; cast: by file, for the
 * files a record speaks of; voices: why a clip no record speaks of may show someone speaking, by window id.
 */
export const subjectWindows = (project: Project, r: Resolved, openings: ReadonlyMap<number, SegmentOpening>, sizes: ReadonlyMap<string, Size>, cast: ReadonlyMap<string, string[]>, voices: ReadonlyMap<string, string> = new Map()): SubjectWindow[] =>
  windowsOf(r).map((w): SubjectWindow => {
    const i = project.tracks.findIndex((t) => t.id === w.id);
    const track = project.tracks[i];
    const base = w.segment !== undefined ? project.segments[w.segment]?.base : undefined;
    const subject = track && (track.type === 'video' || track.type === 'image') ? track.subject : base && 'material' in base ? base.subject : undefined;
    const opening = w.segment !== undefined && opens(openings.get(w.segment)) ? openings.get(w.segment) : undefined;
    const size = sizes.get(w.id);
    const roles = cast.get(w.src);
    const voice = roles === undefined && w.play ? voices.get(w.id) : undefined;
    const crops = size && w.fit === 'cover' ? Math.min(...coverCut(size.width, size.height, w.box[2] * r.canvas.width, w.box[3] * r.canvas.height, w.focus).kept) < FRAMED : false;
    return {
      window: w, ...(i >= 0 ? { at: 'tracks[' + i + ']', who: 'The ' + (w.play ? 'video' : 'image') + ' item "' + w.id + '"' } : { at: 'segments[' + (w.segment ?? -1) + '].base', who: 'The base of segment "' + w.id + '"' }),
      ...(subject ? { subject } : {}), ...(roles ? { cast: roles } : {}), ...(voice ? { voice } : {}), person: subject?.person ?? (roles?.length ?? 0) > 0, ...(opening ? { opening } : {}),
      framed: w.segment === undefined || !!opening || crops, ...(size ? { size } : {}),
    };
  });

/** A window that shows a cast person and names no subject. */
const castUnplaced = (sw: SubjectWindow): boolean => sw.framed && !sw.subject && !!sw.cast?.length;
/** A window of a clip no record speaks of, which may show someone speaking, that does not say whether it shows a person. */
const voiceUnstated = (sw: SubjectWindow): boolean => sw.framed && !!sw.voice && sw.subject?.person === undefined;
/** A window that must say more of what it shows before the video is delivered (render/window-units.ts). */
export const unplacedWindow = (sw: SubjectWindow): boolean => castUnplaced(sw) || voiceUnstated(sw);

/** The frame of the window where its clip shows the second `at` of itself, when it does. */
const frameOfSecond = (r: Resolved, w: Window, at: number): number | undefined => {
  const f = w.play ? r.footage?.[w.play.material] : undefined;
  if (!w.play || !f) return undefined;
  const n = Math.round(w.play.start + ((at * f.fps - w.play.in) * r.canvas.fps) / (f.fps * w.play.speed));
  return n >= w.start && n < w.end ? n : undefined;
};

/** The second of its clip a window shows at frame n (a picture: 0). */
export const clipSecond = (r: Resolved, w: Window, n: number): number => {
  const f = w.play ? r.footage?.[w.play.material] : undefined;
  return w.play && f ? sourcePosition(w.play, f, r.canvas.fps, n) / f.fps : 0;
};

/**
 * The moments a window is looked at: its start, a quarter, the middle, three quarters and its last frame, its
 * subject's keys, and where the window itself moves: before each move, at its start, its middle and its end.
 */
export const windowFrames = (r: Resolved, w: Window, s?: Subject): number[] => {
  const last = Math.max(w.start, w.end - 1);
  const spread = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(w.start + (last - w.start) * t));
  const keys = (s?.keys ?? []).flatMap((k) => { const n = frameOfSecond(r, w, k.at); return n === undefined ? [] : [n]; });
  return [...new Set([...spread, ...keys, ...moveFrames(w, w.start, w.end)])].sort((a, b) => a - b);
};

/** One moment of a subject in its window: what is shown, where the subject is, and how much of it lies outside. */
interface Moment { view: WindowView; subject: Box; out: { left: number; right: number; top: number; bottom: number }; gone: boolean }

const momentOf = (view: WindowView, b: Box): Moment | undefined => {
  const k = view.kept;
  if (!k) return undefined;
  const out = {
    left: Math.max(0, k[0] - b[0]) / b[2], right: Math.max(0, b[0] + b[2] - (k[0] + k[2])) / b[2],
    top: Math.max(0, k[1] - b[1]) / b[3], bottom: Math.max(0, b[1] + b[3] - (k[1] + k[3])) / b[3],
  };
  const gone = b[0] >= k[0] + k[2] || b[0] + b[2] <= k[0] || b[1] >= k[1] + k[3] || b[1] + b[3] <= k[1];
  return { view, subject: b, out, gone };
};

/** The moments of a window with a subject: through its opening at the moments measured, else at windowFrames. */
const momentsOf = (r: Resolved, sw: SubjectWindow, s: Subject, size: Size): Moment[] => {
  const views = sw.opening
    ? sw.opening.at.flatMap((a) => (a.box ? [viewAt(r, sw.window, a.frame, size, a.box)] : []))
    : windowFrames(r, sw.window, s).map((n) => viewAt(r, sw.window, n, size));
  return views.flatMap((v) => momentOf(v, subjectAt(s, clipSecond(r, sw.window, v.frame))) ?? []);
};

const SIDES = ['left', 'right', 'top', 'bottom'] as const;
const sideWords = { left: 'on the left', right: 'on the right', top: 'at the top', bottom: 'at the bottom' } as const;

/** "34% of its width on the right": the sides a moment cuts, the largest first. */
const cutWords = (m: Moment): string => {
  if (m.gone) return 'wholly';
  const sides = SIDES.filter((k) => m.out[k] > SUBJECT_CUT).sort((a, b) => m.out[b] - m.out[a]);
  return sides.map((k) => pct(m.out[k]) + ' of its ' + (k === 'left' || k === 'right' ? 'width' : 'height') + ' ' + sideWords[k]).join(' and ');
};

const isCut = (m: Moment): boolean => m.gone || SIDES.some((k) => m.out[k] > SUBJECT_CUT);
/** How far the subject's middle (of its part inside) is from the window's middle, in shares of the window's width and height. */
const offMiddle = (m: Moment): [number, number] => {
  const k = m.view.kept as Box, b = m.subject;
  const x0 = Math.max(b[0], k[0]), x1 = Math.min(b[0] + b[2], k[0] + k[2]), y0 = Math.max(b[1], k[1]), y1 = Math.min(b[1] + b[3], k[1] + k[3]);
  return [((x0 + x1) / 2 - (k[0] + k[2] / 2)) / k[2], ((y0 + y1) / 2 - (k[1] + k[3] / 2)) / k[3]];
};
/** A box that is the whole canvas, or all but a sliver of it. */
const fullFrame = (b: Box): boolean => b[0] <= 0.02 && b[1] <= 0.02 && b[0] + b[2] >= 0.98 && b[1] + b[3] >= 0.98;
const isTiny = (m: Moment): boolean => !!m.view.kept && m.subject[2] / m.view.kept[2] < TINY && m.subject[3] / m.view.kept[3] < TINY;

const around = (boxes: readonly Box[]): Box => {
  const x0 = Math.min(...boxes.map((b) => b[0])), y0 = Math.min(...boxes.map((b) => b[1]));
  return [x0, y0, Math.max(...boxes.map((b) => b[0] + b[2])) - x0, Math.max(...boxes.map((b) => b[1] + b[3])) - y0];
};

/** The focus that centres a crop of a cover box (w x h px of a picture of size) on the subject over all its moments, or why none can. */
const focusFor = (size: Size, w: number, h: number, boxes: readonly Box[]): { focus?: [number, number]; why?: string } => {
  const u = around(boxes);
  const kept = coverCut(size.width, size.height, w, h).kept;
  if (u[2] > kept[0] + 1e-6 || u[3] > kept[1] + 1e-6)
    return { why: 'no "focus" holds it whole: the box keeps ' + pct(kept[0]) + ' of the picture\'s width and ' + pct(kept[1]) + ' of its height, and it spans ' + pct(u[2]) + ' by ' + pct(u[3]) + ' over the window\'s time' };
  return { focus: [r2(u[0] + u[2] / 2), r2(u[1] + u[3] / 2)] };
};

/** What would hold the subject: the focus of a cover window, or for an opening the opening that would and the item that would. */
const holdWords = (r: Resolved, sw: SubjectWindow, size: Size, moments: readonly Moment[], worst?: Moment): string => {
  const boxes = moments.map((m) => m.subject), what = sw.subject?.what ?? 'the subject';
  const W = r.canvas.width, H = r.canvas.height, w = sw.window;
  if (sw.opening) {
    const on = around(moments.map((m) => onCanvas(m.view, m.subject)));
    const pad = (v: number, d: number): number => Math.min(1, Math.max(0, v + d));
    const want: Box = [pad(on[0], -0.1 * on[2]), pad(on[1], -0.1 * on[3]), 0, 0];
    want[2] = r3(pad(on[0] + on[2], 0.1 * on[2]) - want[0]);
    want[3] = r3(pad(on[1] + on[3], 0.1 * on[3]) - want[1]);
    const place = moments.find((m) => m.view.place)?.view.place;
    const item = place ? focusFor(size, place[2] * W, place[3] * H, boxes) : undefined;
    const kind = w.play ? 'video' : 'image', thing = w.play ? 'clip' : 'picture';
    // An opening that changes place or size is a window that moves: an item scales its picture into it, a hole does not.
    if (openingMoves(sw.opening))
      return 'The opening changes place or size over its ' + thing + ', which stays the size of the canvas under it: nothing scales the ' + thing + ' into the opening, so a small opening shows a close-up of a part. Build it as one "' + kind + '" item instead: its "box" where the window starts ([0, 0, 1, 1] for the full frame), "fit": "cover", a "focus" on ' + what + ', and "moves": [{ "from": <frame>, "to": <frame>, "box": [x, y, width, height], "radius": 0.5 }, ...] to each place the opening rests in; the ' + thing + ' is then fitted to the box of every frame, and the designed page stays the scene under it (video-project.md, "A window that moves").';
    return 'An opening at ' + boxText(want) + ' of the canvas holds ' + what + ' at every moment: move the opening there in the overlay (and its "opening")' +
      (item?.focus && place ? ', or play the ' + thing + ' in a "' + kind + '" item whose box is the opening, ' + boxText(place) + ', with "fit": "cover" and "focus": [' + item.focus.join(', ') + ']' : '') + '.';
  }
  if (w.fit === 'contain') return 'The picture is shown whole: move or resize the box, or crop it with "fit": "cover" and a "focus" on ' + what + '.';
  // A window that moves: the box it has at the moment in question (one focus serves every box when it holds the tightest).
  const box = w.moves && worst ? windowBox(w, worst.view.frame) : w.box;
  const f = focusFor(size, box[2] * W, box[3] * H, boxes);
  if (w.moves && !f.focus) return 'Here ' + f.why + ' (the box at that moment is ' + boxText(box) + '): give the move that ends there a box nearer the picture\'s proportions or a larger one, or frame the clip closer.';
  return f.focus ? 'Write "focus": [' + f.focus.join(', ') + '] on ' + sw.at + ': the crop is then centred on ' + what + '.' : 'Here ' + f.why + ': show it whole with "fit": "contain", give the box the picture\'s proportions, or cut the window where it moves.';
};

/** The words of the fix that always come: look at the window as drawn, and where the subject goes in a filled project. */
const lookWords = (typed: string, sw: SubjectWindow): string =>
  'Look at it: popost video frame ' + typed + ' --item ' + sw.window.id + ' --out window.jpg (the subject\'s box is drawn on the strip and on the whole picture).';

/**
 * The seconds of their clip a group of windows of one file shows at the group's start, middle and end (a window drawn
 * frame by frame as items is many windows): each from the window on screen then, else the nearest.
 */
const groupSeconds = (r: Resolved, all: readonly Window[]): string => {
  const from = Math.min(...all.map((w) => w.start)), last = Math.max(...all.map((w) => w.end - 1));
  const near = (n: number): Window => all.find((w) => n >= w.start && n < w.end) ?? [...all].sort((a, b) => Math.abs(a.start - n) - Math.abs(b.start - n))[0] as Window;
  return [...new Set([from, Math.round((from + last) / 2), Math.max(from, last)].map((n) => {
    const w = near(n);
    return r2(clipSecond(r, w, Math.min(Math.max(n, w.start), w.end - 1)));
  }))].join(',');
};

/** "s" and the first ids of a group: ' (and "b", "c" and 4 more, the same clip with the same subject)'. */
const othersWords = (others: readonly SubjectWindow[], what: string): string =>
  others.length ? ' (and ' + others.slice(0, 3).map((o) => '"' + o.window.id + '"').join(', ') + (others.length > 3 ? ' and ' + (others.length - 3) + ' more' : '') + ', ' + what + ')' : '';

/**
 * The problems of the subjects of a timeline's windows (subjectWindows). typed: the project directory as the user
 * typed it, for the commands in the fixes. Windows that show the same file with the same subject and come to the same
 * finding share one problem (a window drawn frame by frame as items, say).
 */
export const subjectProblems = (r: Resolved, windows: readonly SubjectWindow[], typed: string): Problem[] => {
  const fps = r.canvas.fps;
  const sec = (n: number): string => String(Math.round((n / fps) * 10) / 10);
  // Each problem is written once its group is known: tail names the other windows of the group.
  const groups = new Map<string, { sw: SubjectWindow; others: SubjectWindow[]; problem: (tail: string, all: readonly Window[]) => Problem }>();
  const add = (key: string, sw: SubjectWindow, problem: (tail: string, all: readonly Window[]) => Problem): void => {
    const g = groups.get(key);
    if (g) g.others.push(sw);
    else groups.set(key, { sw, others: [], problem });
  };
  for (const sw of windows) {
    const w = sw.window, file = '"' + w.src + '"', what = w.play ? 'clip' : 'picture';
    const shown = sw.opening ? 'under the opening its overlay leaves' : 'in its window';
    // A group's time on screen and the look at it: from its first window's start to its last one's end.
    const when = (all: readonly Window[]): string => sec(Math.min(...all.map((x) => x.start))) + ' to ' + sec(Math.max(...all.map((x) => x.end))) + ' s of the video';
    const look = (all: readonly Window[]): string => 'Look at the ' + what + ' where ' + (all.length > 1 ? 'these windows show' : 'this window shows') + ' it: popost video look ' + joinPath(typed, w.src) + (w.play ? ' --at ' + groupSeconds(r, all) : '') + ' --out <dir> (' + (w.play ? 'seconds of the clip at the start, middle and end of its time on screen' : 'the picture') + '). Then write on ' + sw.at + (all.length > 1 ? ' and the others' : '') + ' (in a filled project, in fill.json: the shot\'s footage or its item, then fill again) ';
    const moves = w.play ? ', or "keys": [{ "at": <second of the clip>, "box": [...] }, ...] where it moves' : '';
    if (castUnplaced(sw)) {
      const cast = sw.cast ?? [];
      const roles = cast.map((c) => '"' + c + '"').join(', ');
      add(JSON.stringify(['need', w.src, !!sw.opening]), sw, (tail, all) => error(sw.at, sw.who + tail + ' shows ' + file + ', which shows ' + roles + ' of the cast, ' + shown + ' (' + when(all) + '), and says nothing of where ' + (cast.length > 1 ? 'they are' : 'that person is') + ' in the ' + what + ': nothing can tell whether the window keeps ' + (cast.length > 1 ? 'them' : 'the person') + ' whole and in a sensible place.',
        look(all) + '"subject": { "what": "' + (cast[0] ?? 'the host') + ', head and shoulders", "person": true, "box": [x, y, width, height] } in fractions of the picture' + moves + '; check then holds it against the window and names the "focus" or the box that keeps the person whole.'));
      continue;
    }
    if (voiceUnstated(sw)) {
      const said = sw.subject ? ' and its "subject" does not say whether it shows a person' : ' and the window says nothing of what it shows';
      add(JSON.stringify(['state', w.src, !!sw.opening, !!sw.subject]), sw, (tail, all) => error(sw.at + (sw.subject ? '.subject' : ''), sw.who + tail + ' shows ' + file + ' ' + shown + ' (' + when(all) + '): ' + (sw.voice ?? '') + ', no record says whether it shows a person' + said + '. A person who speaks in a window must be seen whole; nothing can tell whether this one is.',
        look(all) + '"subject": { "what": "the speaker, head and shoulders", "person": true, "box": [x, y, width, height] } in fractions of the picture' + moves + ' when a person is seen (check then holds the window to them), or "subject": { "what": "what it shows, such as a screen recording", "person": false, "box": [...] } when nobody is.'));
      continue;
    }
    if (!sw.subject) continue;
    const size = sw.size;
    if (!size) continue;
    const s = sw.subject;
    const moments = momentsOf(r, sw, s, size);
    if (!moments.length) continue;
    const cut = moments.filter(isCut);
    const subjectKey = JSON.stringify([w.src, s]);
    // A picture shown whole on the canvas is no window: only a camera that crops can cut its subject there.
    if (!sw.framed && !cut.length) continue;
    if (cut.length) {
      // The moment that cuts most: one where it is wholly outside, else the largest share outside; the first of equals.
      const most = (m: Moment): number => (m.gone ? Infinity : Math.max(...SIDES.map((k) => m.out[k])));
      const worst = cut.reduce((a, b) => (most(b) > most(a) ? b : a));
      add(JSON.stringify(['cut', subjectKey, cutWords(worst).replace(/\d+%/g, '')]), sw, (tail) => error(sw.at + '.subject', sw.who + tail + ' cuts its subject, ' + s.what + ', ' + shown + ': at ' + secondsList([worst.view.frame], fps) + ' it is ' + cutWords(worst) + ' outside what is shown' + (cut.length > 1 ? ' (cut at ' + secondsList(cut.map((m) => m.view.frame), fps) + ')' : '') + '. The ' + what + ' shows ' + boxText(worst.view.kept as Box) + ' of itself there; the subject is at ' + boxText(worst.subject) + '.',
        holdWords(r, sw, size, moments, worst) + ' ' + lookWords(typed, sw)));
      continue;
    }
    // A window that moves is judged for placing where it rests: under way the subject is between two places, and where
    // the window is the full frame the clip is shown as it was framed. A cut counts at every moment (above).
    const placed = w.moves ? moments.filter((m) => !fullFrame(windowBox(w, m.view.frame)) && !w.moves?.some((mv) => m.view.frame > mv.from && m.view.frame < mv.to)) : moments;
    if (!placed.length) continue;
    const offs = placed.map((m) => ({ m, off: offMiddle(m) }));
    const far = offs.reduce((a, b) => (Math.max(Math.abs(b.off[0]), Math.abs(b.off[1])) > Math.max(Math.abs(a.off[0]), Math.abs(a.off[1])) ? b : a));
    const [dx, dy] = far.off;
    if (Math.abs(dx) > OFF_MIDDLE || Math.abs(dy) > OFF_MIDDLE) {
      const where = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'low' : 'high');
      add(JSON.stringify(['off', subjectKey, where]), sw, (tail) => warning(sw.at + '.subject', sw.who + tail + ' shows its subject, ' + s.what + ', whole but far ' + (where === 'low' || where === 'high' ? where : 'to the ' + where) + ' ' + shown + ': at ' + secondsList([far.m.view.frame], fps) + ' its middle is at ' + pct(0.5 + dx) + ' of the window\'s width and ' + pct(0.5 + dy) + ' of its height.',
        'Unless it is placed there by design, centre it. ' + holdWords(r, sw, size, placed, far.m) + ' ' + lookWords(typed, sw)));
      continue;
    }
    const tiny = placed.find(isTiny);
    if (tiny) add(JSON.stringify(['tiny', subjectKey]), sw, (tail) => warning(sw.at + '.subject', sw.who + tail + ' shows its subject, ' + s.what + ', tiny ' + shown + ': at ' + secondsList([tiny.view.frame], fps) + ' it is ' + pct(tiny.subject[2] / (tiny.view.kept?.[2] ?? 1)) + ' of the window\'s width and ' + pct(tiny.subject[3] / (tiny.view.kept?.[3] ?? 1)) + ' of its height.',
      'Show less of the ' + what + ' round it: a box of other proportions with "fit": "cover" and "focus" on it, a larger box, or a clip framed closer. ' + lookWords(typed, sw)));
  }
  return [...groups.values()].map((g) => g.problem(othersWords(g.others, 'the same file the same way'), [g.sw, ...g.others].map((x) => x.window)));
};

/** A file of the project as typed from the working directory. */
const joinPath = (typed: string, file: string): string => (typed.endsWith('/') ? typed : typed + '/') + file;
