/**
 * Words laid over a picture that is handed to a video model. A frame taken from a finished video brings its captions
 * along, and the model re-draws what it is shown: the clip comes back with captions nobody wrote, baked into its
 * pixels. With a text reader the pictures of the clips still to be made are read, and one with a caption-like line is
 * named with its words. Without one nothing is claimed: the pictures nobody read are named, to be opened. Warnings
 * only: a sign or a label that belongs to the place is no mistake, and only whoever looks can tell.
 *
 * The pictures of a list are all that go out with its clips: the request's own, the picture of its sitting, the
 * identity images of its cast and the anchor picture. The check of a list (materials --check) always says what it
 * finds; a run that makes clips says it once for the same pictures, not again at every poll. Nothing here can stop a
 * run: a reader that fails or writes something odd leaves the pictures unread.
 */
import { sha256 } from '../../core/util';
import type { Runtime } from '../../runtime';
import { warning } from '../project/check-common';
import { commandTextReader } from '../text/reader-command';
import type { TextLine } from '../text/types';
import type { Problem } from '../types';
import { readCast } from './cast';
import { readMaterialReceipt } from './provenance';
import { sittingIdOf, sittingsOf } from './sitting';

/** A caption or a title: read with some certainty, two characters or more, this high, this wide and this near the middle (fractions of the picture). */
const LINE = { confidence: 0.6, height: 0.02, width: 0.12, offCentre: 0.2 } as const;
/** Pictures named in one message. */
const NAMED = 6;

const FIX = 'Open the picture. When the words were laid over it (a caption, a title, a watermark), take a frame without them, or crop to the person or thing above or below them; never send it as it is and ask the model to leave the words out. When they belong to what is shown (a shop sign, a label), leave it (video-performers.md, "A clean clip").';

export const captionLike = (l: TextLine): boolean =>
  typeof l?.text === 'string' && Array.isArray(l.box) && l.box.length === 4 && l.confidence >= LINE.confidence && [...l.text.replace(/\s+/g, '')].length >= 2 && l.box[3] >= LINE.height && l.box[2] >= LINE.width && Math.abs(l.box[0] + l.box[2] / 2 - 0.5) <= LINE.offCentre;

export interface PictureWords { file: string; words: string[] }

/** The caption-like words of each picture (absolute paths); undefined when nothing here reads text, or the reader failed. */
export const wordsOnPictures = async (rt: Runtime, files: readonly string[]): Promise<PictureWords[] | undefined> => {
  const reader = commandTextReader(rt);
  if (!reader) return undefined;
  const samples = await reader.read(files.map((file, frame) => ({ frame, file }))).catch(() => undefined);
  return samples?.flatMap((s) => {
    const words = s.lines.filter(captionLike).map((l) => l.text.trim()), file = files[s.frame];
    return words.length && file !== undefined ? [{ file, words }] : [];
  });
};

const named = (files: readonly string[]): string => files.slice(0, NAMED).join(', ') + (files.length > NAMED ? ' and ' + (files.length - NAMED) + ' more' : '');

/** What is said of the pictures of clips not made yet. shown: how the message names a file; absolute paths go in. */
export const pictureTextProblems = async (rt: Runtime, files: readonly string[], shown: (file: string) => string): Promise<Problem[]> => {
  if (!files.length) return [];
  const found = await wordsOnPictures(rt, files);
  if (!found) return [warning('images', 'Nothing here reads text, so nobody has checked these reference pictures for words laid over them: ' + named(files.map(shown)) + '. A video model re-draws a caption it is shown, and the clip then has captions nobody wrote.', FIX)];
  return found.map((p) => warning(shown(p.file), 'This reference picture has words on it: ' + p.words.slice(0, 3).map((w) => JSON.stringify(w)).join(', ') + '. A video model re-draws a caption it is shown, and the clip then has captions nobody wrote.', FIX));
};

interface Asked { file?: unknown; images?: unknown; firstFrame?: unknown; lastFrame?: unknown; cast?: unknown; sitting?: unknown }

/**
 * The pictures the clips of a list are sent with, each once: the request's own, its sitting's, its cast's identity
 * images and the anchor (also). Clips that exist are left out, and so are pictures made here from a prompt and the product's.
 */
const picturesOf = async (rt: Runtime, requests: readonly (Asked | null)[], dir: string, products: ReadonlySet<string>, also: readonly string[]): Promise<string[]> => {
  const files = new Set<string>();
  const sittings = sittingsOf(requests);
  const roles = new Map((await readCast(rt, dir).catch(() => undefined))?.roles.map((role) => [role.id, role.image] as const) ?? []);
  let clips = 0;
  for (const r of requests) {
    if (typeof r?.file !== 'string' || !/\.(mp4|mov|webm)$/i.test(r.file) || (await rt.fs.stat(rt.path.resolve(dir, r.file)))) continue;
    clips++;
    const cast = (Array.isArray(r.cast) ? r.cast : []).map((id) => (typeof id === 'string' ? roles.get(id) : undefined));
    for (const p of [...(Array.isArray(r.images) ? r.images : []), r.firstFrame, r.lastFrame, sittings.get(sittingIdOf(r) ?? '')?.picture, ...cast]) if (typeof p === 'string' && !products.has(p)) files.add(p);
  }
  if (clips) for (const p of also) files.add(p);
  const out: string[] = [];
  for (const p of files) {
    const full = rt.path.resolve(dir, p);
    if ((await rt.fs.stat(full))?.isFile && !(await readMaterialReceipt(rt, full))) out.push(full);
  }
  return out;
};

/** Where a project keeps which pictures it was already told about. */
const SAID_FILE = '.cache/picture-text.json';

/**
 * The warnings a list of requests earns for the words on its pictures. products: the pictures of the product sheet.
 * also: pictures every clip gets besides (the anchor). once: say it only the first time for these very pictures (a run
 * that makes clips, called again at every poll); the check of a list leaves it out and always says it.
 */
export const pictureTextAdvice = async (rt: Runtime, requests: unknown, dir: string, products: readonly string[] = [], o: { also?: readonly string[]; once?: boolean } = {}): Promise<Problem[]> => {
  if (!Array.isArray(requests)) return [];
  try {
    const files = await picturesOf(rt, requests as (Asked | null)[], dir, new Set(products), o.also ?? []);
    if (!files.length) return [];
    const record = rt.path.join(dir, SAID_FILE);
    const stats = await Promise.all(files.map(async (file) => { const s = await rt.fs.stat(file); return [file, s?.size ?? 0, s?.mtimeMs ?? 0]; }));
    const key = sha256(JSON.stringify([stats, commandTextReader(rt) !== undefined]));
    const said = o.once ? await rt.fs.readText(record).then((t) => (JSON.parse(t) as { said?: unknown }).said, () => undefined) : undefined;
    const before = Array.isArray(said) ? said.filter((x): x is string => typeof x === 'string') : [];
    if (before.includes(key)) return [];
    const problems = await pictureTextProblems(rt, files, (file) => rt.path.relative(dir, file).split(rt.path.sep).join('/'));
    if (o.once) await rt.fs.writeFile(record, JSON.stringify({ said: [...before.slice(-20), key] })).catch(() => undefined);
    return problems;
  } catch {
    return [];
  }
};
