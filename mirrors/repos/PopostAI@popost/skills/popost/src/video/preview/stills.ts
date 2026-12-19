import { sha256 } from '../../core/util';
import type { Runtime } from '../../runtime';
import { frameFileName, openRenderer, type Renderer } from '../render/index';
import type { Resolved } from '../types';

/**
 * The pictures a saved project is shown by where nothing can draw it: a cover, and one still for every shot. They are
 * drawn here, on the machine that has the browser, when the project is saved to the cloud, and travel with its files;
 * the web page that lists projects and the hosted Studio's timeline show them as they are.
 *
 * `.studio/stills/cover.jpg` is the frame a few seconds in (the first frame is often black or a title card still
 * fading in). `.studio/stills/f000045.jpg` is the middle frame of a shot, named as `popost video frame` names frames:
 * the very frame the Studio asks `/api/thumbnail?frame=45` for, so a host finds a shot's still by its frame number.
 */
export const STILLS_DIR = '.studio/stills';
export const COVER_FILE = 'cover.jpg';
/** The long edge of the cover and of a shot's still, in pixels; a smaller canvas is drawn as it is. */
export const COVER_EDGE = 1280;
export const SHOT_EDGE = 320;
/** A project with more shots than this gets stills for the first ones only: a save must stay a matter of seconds. */
export const MAX_SHOT_STILLS = 200;
const STATE_FILE = 'state.json';

export interface StillFile { path: string; hash: string; bytes: number; absolute: string }
type Open = (rt: Runtime, dir: string, opts: { scale?: number; lazyScenes?: boolean }) => Promise<Renderer>;
interface Saved { fingerprint: string; files: string[] }

/** The cover's frame: three seconds in, or a tenth of the way for a video shorter than half a minute. */
export const coverFrame = (resolved: Pick<Resolved, 'frames' | 'canvas'>): number =>
  Math.max(0, Math.min(resolved.frames - 1, Math.round(Math.min(3, resolved.frames / resolved.canvas.fps / 10) * resolved.canvas.fps)));

/** The middle frame of every shot, each once, in order: what the Studio's timeline and shot list ask for. */
export const shotFrames = (resolved: Pick<Resolved, 'frames' | 'segments'>): number[] =>
  [...new Set(resolved.segments.map((s) => Math.max(0, Math.min(resolved.frames - 1, Math.floor((s.start + s.end) / 2)))))].sort((a, b) => a - b).slice(0, MAX_SHOT_STILLS);

const scaleFor = (resolved: Pick<Resolved, 'canvas'>, edge: number): number => Math.min(1, edge / Math.max(resolved.canvas.width, resolved.canvas.height));

const fileOf = async (rt: Runtime, dir: string, name: string): Promise<StillFile | undefined> => {
  const absolute = rt.path.join(dir, STILLS_DIR, name);
  const stat = await rt.fs.stat(absolute);
  if (!stat?.isFile) return undefined;
  return { path: STILLS_DIR + '/' + name, hash: sha256(await rt.fs.readFile(absolute)), bytes: stat.size, absolute };
};

/** The stills drawn for this very state of the project, when they are all still on disk. */
const kept = async (rt: Runtime, dir: string, fingerprint: string): Promise<StillFile[] | undefined> => {
  const saved = await rt.fs.readText(rt.path.join(dir, STILLS_DIR, STATE_FILE)).then((t) => JSON.parse(t) as Saved, () => undefined);
  if (saved?.fingerprint !== fingerprint || !Array.isArray(saved.files)) return undefined;
  const files = await Promise.all(saved.files.map((name) => fileOf(rt, dir, String(name))));
  return files.every((f): f is StillFile => f !== undefined) ? files : undefined;
};

const draw = async (rt: Runtime, dir: string, open: Open, scale: number, frames: readonly number[], name: (n: number) => string): Promise<string[]> => {
  if (!frames.length) return [];
  const renderer = await open(rt, dir, { scale, lazyScenes: true });
  try {
    const names: string[] = [];
    for (const n of frames) {
      await rt.fs.writeFile(rt.path.join(dir, STILLS_DIR, name(n)), await renderer.frame(Math.min(n, renderer.frames - 1), 'jpeg'));
      names.push(name(n));
    }
    return names;
  } finally {
    await renderer.close();
  }
};

/**
 * The project's cover and shot stills as files to save with it, drawn only when the project changed since they were
 * last drawn (`fingerprint`: the source and the content of its files). Never throws: a machine without a browser, or a
 * project that cannot be drawn, saves without stills, and `problem` says why.
 */
export const projectStills = async (rt: Runtime, dir: string, resolved: Resolved, fingerprint: string, open: Open = openRenderer): Promise<{ files: StillFile[]; problem?: string }> => {
  try {
    const known = await kept(rt, dir, fingerprint);
    if (known) return { files: known };
    const folder = rt.path.join(dir, STILLS_DIR);
    // Stills of an earlier state would be saved along as if they showed this one.
    await rt.fs.rm(folder).catch(() => undefined);
    await rt.fs.mkdir(folder);
    const names = [
      ...await draw(rt, dir, open, scaleFor(resolved, COVER_EDGE), [coverFrame(resolved)], () => COVER_FILE),
      ...await draw(rt, dir, open, scaleFor(resolved, SHOT_EDGE), shotFrames(resolved), (n) => frameFileName(n, 'jpeg')),
    ];
    await rt.fs.writeFile(rt.path.join(folder, STATE_FILE), JSON.stringify({ fingerprint, files: names } satisfies Saved));
    const files = await Promise.all(names.map((name) => fileOf(rt, dir, name)));
    return { files: files.filter((f): f is StillFile => f !== undefined) };
  } catch (error) {
    return { files: [], problem: error instanceof Error ? error.message : String(error) };
  }
};
