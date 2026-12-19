/**
 * The length a video made from a reference is held to. A re-make is as long as its reference (the end card and the
 * platform's mark the template left out stay out), unless the user asked for another length: then their words and
 * the seconds are kept in the project (production/length-asked.json, written by --length-seconds with
 * --length-asked), and the checks of the clips ordered (generate/reference-budget.ts) and of the finished video
 * (check-length.ts) hold the video to that. Nothing else changes the length a video is held to: not a timing table,
 * not a note.
 */
import type { Runtime } from '../../runtime';

export const LENGTH_ASKED_FILE = 'production/length-asked.json';

/** How far a video may run from the length it is held to, as a share of it. */
export const LENGTH_TOLERANCE = 0.1;

export interface LengthAsked { seconds: number; asked: string }

/** The length the user asked for, as the project keeps it; undefined when it keeps none. */
export const readLengthAsked = async (rt: Runtime, dir: string): Promise<LengthAsked | undefined> => {
  const raw = await rt.fs.readText(rt.path.join(dir, LENGTH_ASKED_FILE)).then((t) => JSON.parse(t) as Partial<LengthAsked> | null, () => undefined);
  return raw && typeof raw.seconds === 'number' && raw.seconds > 0 && typeof raw.asked === 'string' && raw.asked.trim() ? { seconds: raw.seconds, asked: raw.asked.trim() } : undefined;
};

/** What --length-seconds and --length-asked give: both or neither, a positive length and the user's words. */
export const lengthAskedOf = (seconds: number | undefined, asked: string | undefined): { length?: LengthAsked; error?: string } => {
  if (seconds === undefined && asked === undefined) return {};
  if (seconds === undefined || !(seconds > 0) || !asked?.trim())
    return { error: '--length-seconds and --length-asked go together: the length the user asked for, in seconds, and the user\'s own words that asked for it. Leave both out for a video as long as its reference.' };
  return { length: { seconds, asked: asked.trim() } };
};

export const recordLengthAsked = async (rt: Runtime, dir: string, length: LengthAsked): Promise<void> => {
  await rt.fs.mkdir(rt.path.join(dir, 'production'));
  await rt.fs.writeFile(rt.path.join(dir, LENGTH_ASKED_FILE), JSON.stringify({ version: 1, seconds: length.seconds, asked: length.asked }, null, 2) + '\n');
};

/** The files a project made from a reference has (as project/check-sound.ts tells one). */
const MEASURE_FILE = 'reference.measure.json';
const FACTS_FILE = 'reference.facts.json';

/**
 * The seconds of the reference a project was made from: the shots the template kept (reference.facts.json, on its
 * clock), else the measured file (reference.measure.json). Undefined for a project made from no reference.
 */
export const referenceSeconds = async (rt: Runtime, dir: string): Promise<number | undefined> => {
  const read = (file: string): Promise<Record<string, unknown> | undefined> =>
    rt.fs.readText(rt.path.join(dir, file)).then((t) => JSON.parse(t) as Record<string, unknown>, () => undefined);
  const facts = await read(FACTS_FILE) as { canvas?: { fps?: unknown }; shots?: { frames?: unknown }[] } | undefined;
  const fps = facts?.canvas?.fps;
  if (typeof fps === 'number' && fps > 0 && Array.isArray(facts?.shots) && facts.shots.length) {
    const frames = facts.shots.reduce((n, s) => n + (typeof s?.frames === 'number' ? s.frames : 0), 0);
    if (frames > 0) return frames / fps;
  }
  const source = (await read(MEASURE_FILE))?.source as { frames?: unknown; fps?: unknown; duration?: unknown } | undefined;
  if (typeof source?.duration === 'number' && source.duration > 0) return source.duration;
  return typeof source?.frames === 'number' && typeof source.fps === 'number' && source.fps > 0 && source.frames > 0 ? source.frames / source.fps : undefined;
};
