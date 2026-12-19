/**
 * Windows that crop much of their picture: a clip or picture item (or a footage or picture base) with "fit": "cover"
 * in a box of other proportions than its own keeps only part of it (a 16:9 clip in a portrait box keeps less than
 * half its width). Nothing fails, and what the shot is meant to show can be cut off at the box's edge. Check says how much is cut on which sides, and
 * names the sheet that shows the window as it is drawn and the field that moves the crop (focus). An overlay that
 * leaves an opening over its footage makes a window too (check-opening.ts).
 */
import type { Runtime } from '../../runtime';
import type { FootageInfo, Problem, Project, Resolved } from '../types';
import { probe } from '../media/ffmpeg';
import { coverCut, windowsOf, type Window } from '../timeline/clock';
import { restBoxes } from '../presets/window';
import { warning } from './check-common';
import { openingProblems, opens, overlayOpenings, type SegmentOpening } from './check-opening';
import { subjectProblems, subjectWindows, unplacedWindow, type SubjectWindow } from './check-subject';
import { castOf, heardOf } from './subject-cast';
import { readFacts } from '../template/facts';

/**
 * More than this share of the picture's width or height cut off by a window is worth a look. A 16:9 clip in a square
 * box keeps 56% of its width, which a centred subject survives; in a 3:4 box it keeps 42%, in a 9:16 box 32%.
 */
export const WINDOW_CUT = 0.5;

const pct = (v: number): string => Math.round(Math.max(0, v) * 100) + '%';

/** The size of a window's picture: a clip's from what the build read, a picture's read from its file; undefined when unknown. */
export const sizeOf = async (rt: Runtime, root: string, w: Window, facts: Readonly<Record<string, FootageInfo>>): Promise<{ width: number; height: number } | undefined> => {
  if (w.play) {
    const f = facts[w.play.material];
    return f && !('error' in f) ? { width: f.width, height: f.height } : undefined;
  }
  const p = await probe(rt, rt.path.resolve(root, w.src)).catch(() => undefined);
  return p && p.width > 0 && p.height > 0 ? { width: p.width, height: p.height } : undefined;
};

/** The sides a crop cuts, in words: "28% on the left and 28% on the right". */
const sidesOf = (cut: ReturnType<typeof coverCut>, wide: boolean): string =>
  wide ? pct(cut.left) + ' on the left and ' + pct(cut.right) + ' on the right' : pct(cut.top) + ' at the top and ' + pct(cut.bottom) + ' at the bottom';

/** Where a window is in video.json, and its name in a sentence. */
const placeOf = (project: Project, w: Window): { at: string; what: string } => {
  const i = project.tracks.findIndex((t) => t.id === w.id);
  if (i >= 0) return { at: 'tracks[' + i + ']', what: 'The ' + (w.play ? 'video' : 'image') + ' item "' + w.id + '"' };
  return { at: 'segments[' + project.segments.findIndex((s) => s.id === w.id) + '].base', what: 'The base of segment "' + w.id + '"' };
};

/**
 * The windows of a timeline as the checks see them (check-subject.ts subjectWindows): with their openings (measured
 * in Chrome unless browser is false, then from what was measured before), their pictures' sizes and the cast their
 * files show. root: the project directory, absolute.
 */
export const timelineWindows = async (rt: Runtime, root: string, project: Project, r: Resolved, facts: Readonly<Record<string, FootageInfo>>, o: { browser?: boolean } = {}): Promise<{ windows: SubjectWindow[]; openings: Map<number, SegmentOpening> }> => {
  const openings = await overlayOpenings(rt, root, project, r, o);
  const all = windowsOf(r);
  const bySrc = new Map<string, { width: number; height: number } | undefined>();
  const sizes = new Map<string, { width: number; height: number }>();
  for (const w of all) {
    if (!bySrc.has(w.src)) bySrc.set(w.src, await sizeOf(rt, root, w, facts));
    const size = bySrc.get(w.src);
    if (size) sizes.set(w.id, size);
  }
  const cast = await castOf(rt, root, [...bySrc.keys()]);
  return { windows: subjectWindows(project, r, openings, sizes, cast, await voicesOf(rt, root, r, all, cast, facts)), openings };
};

/**
 * Why each window of a clip no record speaks of may show someone speaking, by window id: the clip's speech or sound
 * (subject-cast.ts heardOf), or a line the reference says on camera beginning in a shot the window plays in (the
 * fill's record, template/facts.ts).
 */
const voicesOf = async (rt: Runtime, root: string, r: Resolved, windows: readonly Window[], cast: ReadonlyMap<string, string[]>, facts: Readonly<Record<string, FootageInfo>>): Promise<Map<string, string>> => {
  const unknown = windows.filter((w) => w.play && !cast.has(w.src));
  if (!unknown.length) return new Map();
  const heard = await heardOf(rt, root, unknown.map((w) => ({ file: w.src, ...(w.play && facts[w.play.material] ? { facts: facts[w.play.material] } : {}) })));
  const spoken = new Set((await readFacts(rt, root))?.shots.filter((s) => s.speech === 'on-camera').map((s) => s.segment) ?? []);
  const segments = r.segments.filter((s) => spoken.has(s.id));
  const onCamera = (w: Window): boolean => segments.some((s) => w.start < s.end && w.end > s.start);
  return new Map(unknown.flatMap((w): [string, string][] => {
    const why = heard.get(w.src) ?? (onCamera(w) ? 'the reference says a line on camera in this shot' : undefined);
    return why ? [[w.id, why]] : [];
  }));
};

/**
 * One warning per cover window (a clip or picture item, or a footage or picture base) that keeps less than
 * 1 - WINDOW_CUT of its picture's width or height; windows that show the same file in the same box the same way (one
 * clip cut into pieces) share it. A base whose overlay leaves an opening over it is checked as that opening instead
 * (check-opening.ts). A window whose use names its subject, or that shows a person of the cast, is checked by its
 * subject instead (check-subject.ts): a cut, a subject far off the middle or tiny, or no subject named. root: the
 * project directory, absolute; typed: as the user typed it, for the command in the fix. A base's camera crops
 * further; this counts its fit only.
 */
export const windowProblems = async (rt: Runtime, root: string, typed: string, project: Project, r: Resolved, facts: Readonly<Record<string, FootageInfo>>, o: { browser?: boolean } = {}): Promise<Problem[]> => {
  const { windows, openings } = await timelineWindows(rt, root, project, r, facts, o);
  // A window with a subject, or one that must name one, is checked by it: today's warning is for the others.
  const bySubject = new Set(windows.filter((sw) => sw.subject || unplacedWindow(sw)).map((sw) => sw.window.id));
  const sizes = new Map<number, { width: number; height: number }>();
  for (const sw of windows) if (sw.window.segment !== undefined && sw.size) sizes.set(sw.window.segment, sw.size);
  const groups = new Map<string, Window[]>();
  for (const { window: w } of windows) {
    if (w.fit !== 'cover' || bySubject.has(w.id) || (w.segment !== undefined && opens(openings.get(w.segment)))) continue;
    const same = JSON.stringify([w.src, w.box, w.focus ?? null, w.moves ?? null]);
    groups.set(same, [...(groups.get(same) ?? []), w]);
  }
  const skip = new Set(windows.flatMap((sw) => (sw.window.segment !== undefined && bySubject.has(sw.window.id) ? [sw.window.segment] : [])));
  const out: Problem[] = [...openingProblems(r, openings, sizes, typed, WINDOW_CUT, skip), ...subjectProblems(r, windows, typed)];
  for (const [w, ...others] of groups.values()) {
    if (!w) continue;
    const size = sizes.get(w.segment ?? -1) ?? windows.find((sw) => sw.window.id === w.id)?.size;
    if (!size) continue;
    // A window that moves is held at the box that keeps least of its picture, of those it rests in.
    const least = restBoxes(w).map((b) => { const bw = b[2] * r.canvas.width, bh = b[3] * r.canvas.height; return { bw, bh, cut: coverCut(size.width, size.height, bw, bh, w.focus) }; })
      .reduce((a, b) => (Math.min(...b.cut.kept) < Math.min(...a.cut.kept) ? b : a));
    const W = least.bw, H = least.bh, cut = least.cut;
    const wide = cut.kept[0] < cut.kept[1];
    const kept = Math.min(cut.kept[0], cut.kept[1]);
    if (1 - kept <= WINDOW_CUT) continue;
    const { at, what: who } = placeOf(project, w);
    const what = w.play ? 'clip' : 'picture';
    const also = others.length ? ' (and ' + others.map((o) => '"' + o.id + '"').join(', ') + ', the same window)' : '';
    out.push(warning(at, who + also + ' shows its ' + what + ' ("' + w.src + '", ' + size.width + 'x' + size.height + ') with "fit": "cover" in a box of ' + Math.round(W) + 'x' + Math.round(H) + ' px: the box keeps ' + pct(kept) + ' of its ' + (wide ? 'width' : 'height') + ', and cuts ' + sidesOf(cut, wide) + (w.focus ? ' (focus [' + w.focus.join(', ') + '])' : '') + '. Whatever the shot is meant to show must lie inside what is kept.',
      'Look at the window as it is drawn: popost video frame ' + typed + ' --item ' + w.id + ' --out window.jpg (the window at a few moments of its play, above the whole ' + what + ' with the kept part outlined). If the shot\'s focus is cut, centre the crop on it with "focus": [x, y] (the point of the ' + what + ', fractions of its width and height, that the box is centred on, as far as the ' + what + '\'s edges allow: [0.7, 0.5] centres a subject at 70% of its width), or show it whole with "fit": "contain", or give the box the ' + what + '\'s proportions.'));
  }
  return out;
};
