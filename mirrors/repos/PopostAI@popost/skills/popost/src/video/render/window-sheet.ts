/**
 * The window of one clip or picture as it is shown: the part of the video its box covers, drawn at a few moments of its
 * play side by side, above the whole picture of its file with the part the box keeps outlined. For a window that crops
 * ("fit": "cover" in a box of other proportions), it shows what is kept and what is cut, so that whoever looks can
 * judge whether the shot's focus is inside and move the crop ("focus") when it is not. A base under an overlay that
 * leaves an opening over it is shown through that opening.
 */
import type { Runtime } from '../../runtime';
import { withTempDir } from '../host';
import { extractFrames } from '../media/decode';
import { probe, runFfmpegOk } from '../media/ffmpeg';
import type { Box, Project, Subject } from '../types';
import { windowBox, windowOf, type Window } from '../timeline/clock';
import { clipSecond, subjectAt } from '../project/check-subject';
import { openingViews, opens, overlayOpenings } from '../project/check-opening';
import { onCanvas, viewAt } from '../project/window-view';
import { sourceFrame } from '../timeline/footage';
import { LOOK_JPEG, LOOK_MAX_PIXELS } from '../look/sheets';
import { openSession } from './session';

/** count frames spread over [start, end): the middle of each of count equal parts. */
export const windowMoments = (start: number, end: number, count: number): number[] =>
  [...new Set(Array.from({ length: count }, (_v, i) => start + Math.floor(((i + 0.5) * Math.max(1, end - start)) / count)))];

export interface WindowSheet {
  out: string;
  frames: number[];
  /** The source frame of the picture under the strip (a clip's, at the middle moment). */
  sourceFrame?: number;
  /** The share of the picture's width and height the box keeps, and the outline on it in its pixels [x, y, w, h]. */
  kept: [number, number];
  outline: [number, number, number, number];
  size: { width: number; height: number };
  /** A base seen through the opening its overlay leaves: the opening at each moment (fractions of the canvas; none: the picture is hidden). */
  opening?: { frame: number; box?: Box }[];
  /** The subject the use names (types.ts Subject), and its box on the picture shown under the strip, drawn in cyan. */
  subject?: { what: string; box: Box };
}

/** The subject a window's use names in video.json (a track's, or a base's). */
const subjectOf = (project: Project, w: Window): Subject | undefined => {
  const t = project.tracks.find((x) => x.id === w.id);
  if (t && (t.type === 'video' || t.type === 'image')) return t.subject;
  const b = w.segment !== undefined ? project.segments[w.segment]?.base : undefined;
  return b && 'material' in b ? b.subject : undefined;
};

const even = (v: number): number => Math.max(2, 2 * Math.round(v / 2));

type Rect = [number, number, number, number];

/** A drawbox filter of a rectangle in pixels, the line in proportion to the picture's size (big: its larger side). */
const boxFilter = (r: Rect, color: string, big: number): string => {
  const [x, y, w, h] = r.map(Math.round) as Rect;
  return 'drawbox=x=' + x + ':y=' + y + ':w=' + Math.max(2, w) + ':h=' + Math.max(2, h) + ':color=' + color + ':t=' + Math.max(3, Math.round(big / 150));
};

/**
 * The strip of window crops, then the outlined picture, both SHEET_WIDTH wide, scaled down to the size a model looks
 * at. marks: the subject's box on each crop (pixels of the crop) and on the picture, drawn in cyan.
 */
const compose = async (rt: Runtime, crops: string[], cropBoxes: readonly Rect[], picture: string, outline: Rect, out: string, marks: { crops: (Rect | undefined)[]; picture?: Rect } = { crops: [] }): Promise<void> => {
  const strip = crops.map((_f, i) => {
    // One crop a moment: a window that moves is cut out where it is then (all are scaled to one height and set side by side).
    const [cx, cy, cw, ch] = (cropBoxes[i] ?? cropBoxes[0] ?? [0, 0, 2, 2]).map(Math.round) as Rect;
    const m = marks.crops[i];
    return '[' + i + ':v]crop=' + even(cw) + ':' + even(ch) + ':' + cx + ':' + cy + ',' + (m ? boxFilter(m, 'cyan@0.95', Math.max(cw, ch)) + ',' : '') + 'scale=-2:480[c' + i + ']';
  }).join(';');
  const row = crops.length > 1 ? crops.map((_f, i) => '[c' + i + ']').join('') + 'hstack=inputs=' + crops.length + ',scale=1440:-2[top]' : '[c0]scale=1440:-2[top]';
  const big = Math.max(outline[2], outline[3]);
  const below = '[' + crops.length + ':v]' + boxFilter(outline, 'yellow@0.95', big) + ',' + (marks.picture ? boxFilter(marks.picture, 'cyan@0.95', big) + ',' : '') + 'scale=1440:-2[bottom]';
  const fit = "scale='if(gt(iw*ih," + LOOK_MAX_PIXELS + "),2*trunc(sqrt(" + LOOK_MAX_PIXELS + "*iw/ih)/2),iw)':-2:flags=area";
  await runFfmpegOk(rt, ['-y', '-loglevel', 'error', ...[...crops, picture].flatMap((f) => ['-i', f]), '-filter_complex', strip + ';' + row + ';' + below + ';[top][bottom]vstack=inputs=2,' + fit, '-frames:v', '1', ...LOOK_JPEG, out]);
};

/** The box round several boxes (fractions), or undefined for none. */
const around = (boxes: readonly Box[]): Box | undefined => {
  if (!boxes.length) return undefined;
  const x0 = Math.min(...boxes.map((b) => b[0])), y0 = Math.min(...boxes.map((b) => b[1]));
  const x1 = Math.max(...boxes.map((b) => b[0] + b[2])), y1 = Math.max(...boxes.map((b) => b[1] + b[3]));
  return [x0, y0, x1 - x0, y1 - y0];
};

/**
 * Writes the sheet of the window `id` (a video or image track, or a segment whose base is a picture or footage) to out,
 * a JPEG. A segment whose overlay leaves an opening over its footage (render/openings.ts) is shown through that
 * opening: the strip is the opening, the outline the part of the picture it shows. projectDir and out: as the user
 * typed them.
 */
export const windowSheet = async (rt: Runtime, o: { projectDir: string; id: string; out: string; count?: number }): Promise<WindowSheet> => {
  const session = await openSession(rt, o.projectDir, { reuse: false });
  try {
    const r = session.resolved;
    const win = windowOf(r, o.id);
    if (!win) throw new Error('There is no video or image track, and no segment with a picture or footage base, with the id "' + o.id + '". Give the id of a track or a segment of video.json.');
    const root = rt.path.resolve(rt.cwd, o.projectDir), file = rt.path.resolve(root, win.src);
    const spread = windowMoments(win.start, win.end, Math.max(1, Math.min(8, o.count ?? 6)));
    // A window that moves is also shown under way: the middle of each move, as many as the strip has room for.
    const under = (win.moves ?? []).map((m) => Math.round((m.from + m.to) / 2)).filter((n) => n >= win.start && n < win.end && !spread.includes(n)).slice(0, Math.max(0, 8 - spread.length));
    const frames = [...spread, ...under].sort((a, b) => a - b);
    const p = await probe(rt, file);
    const size = { width: p.width, height: p.height };
    // An overlay over the base may frame it: the opening it leaves at these moments is the window.
    const opening = win.segment !== undefined ? (await overlayOpenings(rt, root, session.project, r, { frames: new Map([[win.segment, frames]]) })).get(win.segment) : undefined;
    const through = opening && opens(opening) ? opening : undefined;
    const views = through ? openingViews(r, through, size) : frames.map((n) => viewAt(r, win, n, size));
    const sx = session.width / r.canvas.width, sy = session.height / r.canvas.height;
    const through1 = through ? around(views.flatMap((v) => (v.place ? [v.place] : []))) : undefined;
    // The part of the canvas cut out at each moment: the opening's reach, else the window's box on that frame, kept on the canvas.
    const cropBoxes = frames.map((n): Rect => {
      const b = through1 ?? windowBox(win, n);
      const x0 = Math.max(0, b[0]), y0 = Math.max(0, b[1]), x1 = Math.min(1, b[0] + b[2]), y1 = Math.min(1, b[1] + b[3]);
      return [x0 * r.canvas.width * sx, y0 * r.canvas.height * sy, Math.max(0, x1 - x0) * r.canvas.width * sx, Math.max(0, y1 - y0) * r.canvas.height * sy];
    });
    const middle = frames[Math.floor(frames.length / 2)] ?? win.start;
    const view = views.find((v) => v.frame === middle) ?? views[Math.floor(views.length / 2)];
    const kept: Box = view?.kept ?? [0, 0, 0, 0];
    const outline: [number, number, number, number] = [kept[0] * size.width, kept[1] * size.height, kept[2] * size.width, kept[3] * size.height];
    const footage = win.play ? r.footage?.[win.play.material] : undefined;
    const source = win.play && footage ? sourceFrame(win.play, footage, r.canvas.fps, middle) : undefined;
    // The subject the use names: its box at each moment on the crop, and at the middle one on the picture.
    const subject = subjectOf(session.project, win);
    const at = (n: number): Box | undefined => (subject ? subjectAt(subject, clipSecond(r, win, n)) : undefined);
    const W = r.canvas.width * sx, H = r.canvas.height * sy;
    const marks = {
      crops: frames.map((n, i): Rect | undefined => {
        const b = at(n), v = views.find((x) => x.frame === n) ?? viewAt(r, win, n, size);
        const crop = cropBoxes[i];
        if (!b || !crop) return undefined;
        const c = onCanvas(v, b);
        return [c[0] * W - crop[0], c[1] * H - crop[1], c[2] * W, c[3] * H];
      }),
      ...(at(middle) ? { picture: ((b: Box): Rect => [b[0] * size.width, b[1] * size.height, b[2] * size.width, b[3] * size.height])(at(middle) as Box) } : {}),
    };
    return await withTempDir(rt, 'popost-video-window-', async (dir) => {
      const crops: string[] = [];
      for (const [i, n] of frames.entries()) {
        const f = rt.path.join(dir, 'w' + i + '.png');
        await rt.fs.writeFile(f, await session.frame(n, 'png'));
        crops.push(f);
      }
      const picture = source === undefined ? file : ((await extractFrames(rt, file, [source], rt.path.join(dir, 'src'))).get(source) as string);
      const out = rt.path.resolve(rt.cwd, o.out);
      await compose(rt, crops, cropBoxes, picture, outline, out, marks);
      const r3 = (v: number): number => Math.round(v * 1000) / 1000;
      return {
        out: o.out, frames, ...(source === undefined ? {} : { sourceFrame: source }), kept: [r3(kept[2]), r3(kept[3])], outline: outline.map(Math.round) as [number, number, number, number], size,
        ...(through ? { opening: through.at.map((a) => ({ frame: a.frame, ...(a.box ? { box: a.box } : {}) })) } : {}),
        ...(subject ? { subject: { what: subject.what, box: (at(middle) as Box).map(r3) as Box } } : {}),
      };
    });
  } finally {
    await session.close();
  }
};
