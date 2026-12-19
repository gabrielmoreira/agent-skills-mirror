/**
 * The opening an overlay leaves over its footage, checked like a window (check-window.ts). A segment that plays a clip
 * full frame and draws over it a scene that paints all but a rectangle shows the clip through that rectangle only:
 * a window the tools did not know of, since video.json says only "footage with an overlay". The opening is measured
 * from the overlay at a few moments (render/openings.ts); a declared one (Overlay.opening) stands in when nothing can
 * measure it, and is held against what was measured. Check says how much of the clip the opening hides, on which
 * sides, at which moments, and names the sheet that shows it (frame --item, render/window-sheet.ts).
 */
import type { Runtime } from '../../runtime';
import type { Box, Problem, Project, Resolved } from '../types';
import { FULL, isOpening, measureOpenings, openingMoments, type OpeningAt } from '../render/openings';
import { windowOf, type Window } from '../timeline/clock';
import { warning } from './check-common';
import { viewAt, type WindowView } from './window-view';

/** The opening of segment k's overlay at the moments asked for: measured, or declared where it could not be. */
export interface SegmentOpening {
  k: number;
  window: Window;
  scene: string;
  at: OpeningAt[];
  /** The opening the overlay declares (Overlay.opening). */
  declared?: Box;
  /** Why some moments could not be measured (the declared opening stands in for them when there is one). */
  error?: string;
}

/** Whether a segment's overlay frames its footage at the moments known: an opening smaller than the canvas, or none at all. */
export const opens = (o: SegmentOpening | undefined): boolean => !!o && isOpening(o.at);

/**
 * The openings of the overlays over picture and footage bases, at frames (segment index -> frames of the video;
 * default: openingMoments, five a segment). root: the project directory, absolute. browser false: what the cache holds.
 */
export const overlayOpenings = async (rt: Runtime, root: string, project: Project, r: Resolved, o: { browser?: boolean; frames?: ReadonlyMap<number, readonly number[]> } = {}): Promise<Map<number, SegmentOpening>> => {
  const wants = new Map<number, number[]>();
  r.segments.forEach((s, k) => {
    if ((s.base.kind === 'video' || s.base.kind === 'image') && s.base.overlay) wants.set(k, [...(o.frames?.get(k) ?? openingMoments(r, k))]);
  });
  if (!wants.size) return new Map();
  const measured = await measureOpenings(rt, root, project, r, wants, { ...(o.browser === false ? { browser: false } : {}) });
  const out = new Map<number, SegmentOpening>();
  for (const [k, frames] of wants) {
    const seg = r.segments[k], window = seg ? windowOf(r, seg.id) : undefined;
    const written = project.segments.find((s) => s.id === seg?.id);
    const overlay = written && 'material' in written.base ? written.base.overlay : undefined;
    if (!seg || !window || !overlay) continue;
    const m = measured.get(k) ?? { at: [] };
    const got = new Set(m.at.map((a) => a.frame));
    // A moment nothing measured takes the declared opening, when the overlay declares one.
    const stand = overlay.opening ? frames.filter((n) => !got.has(n)).map((n): OpeningAt => ({ frame: n, share: overlay.opening ? overlay.opening[2] * overlay.opening[3] : 0, box: overlay.opening })) : [];
    out.set(k, { k, window, scene: overlay.scene, at: [...m.at, ...stand].sort((a, b) => a.frame - b.frame), ...(overlay.opening ? { declared: overlay.opening } : {}), ...(m.error ? { error: m.error } : {}) });
  }
  return out;
};

const pct = (v: number): string => Math.round(Math.max(0, v) * 100) + '%';
const sec = (n: number, fps: number): string => String(Math.round((n / fps) * 10) / 10);
const boxText = (b: Box): string => '[' + b.map((v) => Math.round(v * 1000) / 1000).join(', ') + ']';
const same = (a: Box | undefined, b: Box | undefined, tol = 0.02): boolean => !!a && !!b && a.every((v, i) => Math.abs(v - (b[i] ?? 0)) <= tol);

/** An opening that moves by more than this share of the canvas between two moments measured is a window that moves. */
const OPENING_MOVES = 0.05;

/** Whether an opening changes place or size over its moments (the whole canvas counts as a place): a window that moves. */
export const openingMoves = (o: SegmentOpening | undefined): boolean => {
  const boxes = (o?.at ?? []).flatMap((a) => (a.box ? [a.box] : []));
  return boxes.some((b) => !same(b, boxes[0], OPENING_MOVES));
};

/** "37.4, 39.6 and 41.8 s". */
export const secondsList = (frames: readonly number[], fps: number): string => {
  const s = frames.map((n) => sec(n, fps));
  return (s.length > 1 ? s.slice(0, -1).join(', ') + ' and ' + s.at(-1) : s[0] ?? '') + ' s';
};

/** The views of a segment's window through its opening at every moment known (render/openings.ts), in frame order. */
export const openingViews = (r: Resolved, o: SegmentOpening, size: { width: number; height: number }): WindowView[] =>
  o.at.map((a) => (a.box ? viewAt(r, o.window, a.frame, size, a.box) : { frame: a.frame, picture: viewAt(r, o.window, a.frame, size).picture }));

/** The opening's moments grouped by where it is: "[0.02, 0.08, 0.36, 0.75] at 37.4 and 39.6 s; the whole canvas at 37.1 s". */
const placesOf = (o: SegmentOpening, fps: number): string => {
  const groups: { box?: Box; frames: number[] }[] = [];
  for (const a of o.at) {
    const g = groups.find((x) => (x.box === undefined && a.box === undefined) || same(x.box, a.box));
    if (g) g.frames.push(a.frame);
    else groups.push({ ...(a.box ? { box: a.box } : {}), frames: [a.frame] });
  }
  return groups.map((g) => (g.box ? (g.box[2] >= FULL && g.box[3] >= FULL ? 'the whole canvas' : boxText(g.box) + ' of the canvas') : 'no opening (the clip is hidden)') + ' at ' + secondsList(g.frames, fps)).join('; ');
};

/** The sides of the picture an opening hides, in words. */
const hiddenSides = (k: Box): string => {
  const parts = [[k[0], 'on the left'], [1 - k[0] - k[2], 'on the right'], [k[1], 'at the top'], [1 - k[1] - k[3], 'at the bottom']] as const;
  const shown = parts.filter(([v]) => v >= 0.005).map(([v, where]) => pct(v) + ' ' + where);
  return shown.length > 1 ? shown.slice(0, -1).join(', ') + ' and ' + shown.at(-1) : shown[0] ?? 'nothing';
};

/**
 * The problems of the openings: an opening that shows less than 1 - cut of its clip's width or height (or nothing of
 * it) at some moment, with its sides and moments; an opening that is not where the overlay declares it; an overlay
 * that could not be measured and declares nothing. typed: the project directory as the user typed it, for the fix.
 * bySubject: the segments whose base is checked by its subject instead of by how much it hides.
 */
export const openingProblems = (r: Resolved, openings: ReadonlyMap<number, SegmentOpening>, sizes: ReadonlyMap<number, { width: number; height: number }>, typed: string, cut: number, bySubject: ReadonlySet<number> = new Set()): Problem[] => {
  const out: Problem[] = [];
  const fps = r.canvas.fps;
  // Overlays nothing measured and that declare nothing: one warning for all of them.
  const unknown = [...openings.values()].filter((o) => !o.at.length && o.error);
  const first = unknown[0];
  if (first) out.push(warning('segments[' + first.k + '].base.overlay', 'The overlay' + (unknown.length > 1 ? 's' : '') + ' of segment' + (unknown.length > 1 ? 's ' : ' ') + unknown.map((o) => '"' + (r.segments[o.k]?.id ?? o.k) + '"').join(', ') + ' could not be measured (' + first.error + '), so where ' + (unknown.length > 1 ? 'they let their footage' : 'it lets its footage') + ' show is unknown to the checks.',
    'Run check again where Chrome runs, or declare the opening an overlay leaves: "opening": [x, y, width, height] in fractions of the canvas, in the overlay.'));
  for (const o of openings.values()) {
    const seg = r.segments[o.k];
    const size = sizes.get(o.k);
    if (!seg || !size || !o.at.length) continue;
    const at = 'segments[' + o.k + '].base.overlay';
    const what = o.window.play ? 'clip' : 'picture';
    const the = 'The overlay "' + o.scene + '" of segment "' + seg.id + '"';
    if (o.declared && o.at.some((a) => a.box) && !o.at.some((a) => same(a.box, o.declared, 0.03)))
      out.push(warning(at + '.opening', the + ' declares its opening at ' + boxText(o.declared) + ', but it leaves ' + placesOf(o, fps) + '.', 'Make the overlay leave the opening where you meant it, or correct "opening" to what it draws.'));
    // A subject named, or one to name, says more than how much is hidden (check-subject.ts).
    if (!opens(o) || bySubject.has(o.k)) continue;
    // The moment that shows least of the picture's width or height; a moment that shows nothing of it is the least.
    const score = (v: WindowView): number => (v.kept ? Math.min(v.kept[2], v.kept[3]) : -1);
    const worst = openingViews(r, o, size).reduce<WindowView | undefined>((w, v) => (!w || score(v) < score(w) ? v : w), undefined);
    if (!worst || score(worst) >= 1 - cut) continue;
    const shows = worst.kept ? 'shows ' + pct(worst.kept[2]) + ' of its width and ' + pct(worst.kept[3]) + ' of its height and hides ' + hiddenSides(worst.kept) : 'shows nothing of it';
    out.push(warning(at, the + ' covers its ' + what + ' ("' + o.window.src + '", ' + size.width + 'x' + size.height + ') but for an opening: ' + placesOf(o, fps) + '. At ' + secondsList([worst.frame], fps) + ' the opening ' + shows + '. Whatever the shot is meant to show must lie inside the opening.',
      'Look at the opening as it is drawn: popost video frame ' + typed + ' --item ' + seg.id + ' --out window.jpg (the opening at a few moments above the whole ' + what + ' with the part it shows outlined). If what the shot is about is hidden, move the opening over it in the overlay, or show the ' + what + ' in a "' + (o.window.play ? 'video' : 'image') + '" item whose box is the opening, with "focus" on it.' +
        (openingMoves(o) ? ' This opening changes place or size while the ' + what + ' under it stays the size of the canvas, so the ' + what + ' is never scaled into it: build it as one item with "moves" (its box at each place the opening rests in; video-project.md, "A window that moves"), not as a hole over full-frame footage with camera shifts.' : '')));
  }
  return out;
};
