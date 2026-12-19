/**
 * The product check: whether a clip (or the finished video) shows the user's product, decided by looking. A request
 * that carried the product's pictures is not proof: a model may still redraw the product. So for every file that
 * shows a product, a check sheet puts the user's own picture(s) (orange frame, on the left) beside frames of the file
 * from its opening, its middle and its end (or the seconds given), and the verdict is recorded against the very bytes
 * that were looked at (production/product-review.json). A new file, or a changed one, is pending again.
 *
 * passed: every frame shows the same item as the picture. failed: something differs, and the clip is made again or
 * replaced by a shot composed from the real picture; it is never delivered with a note. unseen: whoever ran the check
 * cannot look at pictures; that does not pass, and only the user's own verdict (by "user", with their words) does.
 */
import { sha256, writeJson } from '../../core/util';
import { isRecord } from '../../providers/base';
import type { Runtime } from '../../runtime';
import { withTempDir } from '../host';
import { extractFrames } from '../media/decode';
import { probe, runFfmpegOk } from '../media/ffmpeg';
import { error } from '../project/check-common';
import type { Problem } from '../types';
import { receiptFile, type ProductReceipt } from './requests';
import type { Product } from './sheet';

export const REVIEW_FILE = 'production/product-review.json';
export type Verdict = 'pending' | 'passed' | 'failed' | 'unseen';

/** What is compared, frame by frame, between the user's picture and the file. */
export const ASPECTS = ['shape and outline', 'proportions (height to width, tip or cap to body)', 'size against the hand, face or body', 'printed text, letter by letter', 'colours and where each is', 'parts (cap, tip, pump, lid) and how they move', 'count', 'how it is held and used'] as const;

export interface ReviewEntry {
  /** The bytes that were looked at. */
  sha256: string;
  products: string[];
  sheets: string[];
  /** The seconds of the file the sheets show. */
  seconds: number[];
  status: Verdict;
  by?: 'agent' | 'user';
  /** What was compared and found; for by "user", their words. */
  note?: string;
  at?: string;
}
export interface ReviewRecord { version: 1; files: Record<string, ReviewEntry> }

export const readReview = async (rt: Runtime, dir: string): Promise<ReviewRecord> => {
  const data: unknown = await rt.fs.readText(rt.path.join(dir, REVIEW_FILE)).then((t) => JSON.parse(t) as unknown, () => undefined);
  return isRecord(data) && isRecord(data.files) ? { version: 1, files: data.files as Record<string, ReviewEntry> } : { version: 1, files: {} };
};

const writeReview = async (rt: Runtime, dir: string, record: ReviewRecord): Promise<void> => {
  await rt.fs.mkdir(rt.path.join(dir, 'production'));
  await writeJson(rt, rt.path.join(dir, REVIEW_FILE), record);
};

/** A file as the record names it: its path in the project, with forward slashes; a file outside it by its full path. */
export const keyOf = (rt: Runtime, dir: string, file: string): string => {
  const rel = rt.path.relative(rt.path.resolve(dir), rt.path.resolve(dir, file));
  return rel && !rel.startsWith('..') && !rt.path.isAbsolute(rel) ? rel.split(rt.path.sep).join('/') : rt.path.resolve(dir, file);
};

/** The opening, the middle and the end of a file of `seconds`: not the very first or last frame, which a fade or a cut may own. */
export const defaultSeconds = (seconds: number): number[] => [0.08, 0.5, 0.92].map((share) => Math.round(seconds * share * 100) / 100);

/** How high a tile of the sheet is, the width of its frame, and how many frames of the file one sheet holds beside the pictures. */
const TILE = 560;
const EDGE = 8;
export const FRAMES_A_SHEET = 4;
const PRODUCT_EDGE = '0xE8A020';
const FRAME_EDGE = '0x1A1A1A';

/** One sheet: the product's pictures in an orange frame, then the frames in a dark one, side by side at one height. */
const compose = async (rt: Runtime, pictures: readonly string[], frames: readonly string[], out: string): Promise<void> => {
  const files = [...pictures, ...frames];
  const tile = (i: number): string => '[' + i + ':v]scale=-2:' + TILE + ':flags=area,pad=iw+' + 2 * EDGE + ':ih+' + 2 * EDGE + ':' + EDGE + ':' + EDGE + ':color=' + (i < pictures.length ? PRODUCT_EDGE : FRAME_EDGE) + ',setsar=1[t' + i + ']';
  const graph = files.map((_f, i) => tile(i)).join(';') + ';' + files.map((_f, i) => '[t' + i + ']').join('') + 'hstack=inputs=' + files.length;
  await rt.fs.mkdir(rt.path.dirname(out));
  await runFfmpegOk(rt, ['-y', '-loglevel', 'error', ...files.flatMap((f) => ['-i', f]), '-filter_complex', graph, '-frames:v', '1', '-q:v', '3', out]);
};

export interface CheckSheet { file: string; pictures: string[]; seconds: number[] }

/**
 * Writes the check sheets of a file for the products it shows and sets its review to pending for these bytes.
 * seconds: the moments to show (default: opening, middle, end); out: the sheets' folder (default review/product).
 */
export const buildCheckSheets = async (rt: Runtime, o: { dir: string; file: string; products: readonly Product[]; seconds?: readonly number[]; out?: string }): Promise<{ key: string; sheets: CheckSheet[]; entry: ReviewEntry }> => {
  const video = rt.path.resolve(o.dir, o.file);
  const bytes = await rt.fs.readFile(video);
  const p = await probe(rt, video);
  const fps = p.fps > 0 ? p.fps : 30;
  const length = p.frames / fps;
  const seconds = [...new Set((o.seconds?.length ? o.seconds : defaultSeconds(length)).map((s) => Math.min(Math.max(0, s), Math.max(0, length - 1 / fps))))].sort((a, b) => a - b);
  const frames = seconds.map((s) => Math.min(Math.max(0, p.frames - 1), Math.round(s * fps)));
  const pictures = o.products.flatMap((x) => x.pictures.map((f) => f.file));
  const key = keyOf(rt, o.dir, o.file);
  const outDir = o.out ?? rt.path.join(o.dir, 'review', 'product');
  const name = key.replace(/\.[^./\\]+$/, '').replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(-80) || 'file';
  const sheets: CheckSheet[] = [];
  await withTempDir(rt, 'popost-product-check-', async (tmp) => {
    const got = await extractFrames(rt, video, frames, tmp);
    for (let k = 0; k * FRAMES_A_SHEET < frames.length; k++) {
      const part = frames.slice(k * FRAMES_A_SHEET, (k + 1) * FRAMES_A_SHEET);
      const file = rt.path.join(outDir, name + (frames.length > FRAMES_A_SHEET ? '-' + (k + 1) : '') + '.jpg');
      await compose(rt, pictures.map((f) => rt.path.resolve(o.dir, f)), part.map((f) => got.get(f) as string), file);
      sheets.push({ file, pictures, seconds: seconds.slice(k * FRAMES_A_SHEET, (k + 1) * FRAMES_A_SHEET) });
    }
  });
  const entry: ReviewEntry = { sha256: sha256(bytes), products: o.products.map((x) => x.id), sheets: sheets.map((s) => s.file), seconds, status: 'pending' };
  const record = await readReview(rt, o.dir);
  await writeReview(rt, o.dir, { version: 1, files: { ...record.files, [key]: entry } });
  return { key, sheets, entry };
};

/** Records the verdict for a file whose sheets were built from these very bytes. */
export const recordVerdict = async (rt: Runtime, o: { dir: string; file: string; status: Exclude<Verdict, 'pending'>; by: 'agent' | 'user'; note: string }): Promise<ReviewEntry> => {
  const key = keyOf(rt, o.dir, o.file);
  const record = await readReview(rt, o.dir);
  const entry = record.files[key];
  const bytes = await rt.fs.readFile(rt.path.resolve(o.dir, o.file)).catch(() => undefined);
  if (!bytes) throw new Error('"' + o.file + '" does not exist: the verdict is about a file of the project.');
  if (!entry || entry.sha256 !== sha256(bytes)) throw new Error('No check sheet was built for "' + key + '" as it is now. Run popost video product sheet <project> --file ' + key + ', open every sheet it writes, then give the verdict.');
  if (!o.note.trim()) throw new Error('A verdict says what was compared and found (--note): for --failed, what differs and in which frame.');
  if (o.status === 'unseen' && o.by === 'user') throw new Error('--unseen is for an agent that cannot look at pictures; the user\'s verdict is --passed or --failed.');
  const next: ReviewEntry = { ...entry, status: o.status, by: o.by, note: o.note.replace(/\s+/g, ' ').trim(), at: rt.now().toISOString() };
  await writeReview(rt, o.dir, { version: 1, files: { ...record.files, [key]: next } });
  return next;
};

export interface ReviewLine { file: string; products: string[]; status: Verdict | 'unchecked'; used: boolean; sheets?: string[]; note?: string }

const usedFiles = async (rt: Runtime, dir: string): Promise<Set<string> | undefined> => {
  const data: unknown = await rt.fs.readText(rt.path.join(dir, 'video.json')).then((t) => JSON.parse(t) as unknown, () => undefined);
  if (!isRecord(data) || !Array.isArray(data.materials)) return undefined;
  return new Set(data.materials.flatMap((m) => (isRecord(m) && typeof m.file === 'string' ? [m.file.replace(/^\.\//, '')] : [])));
};

/**
 * How the product check stands: every file materials made with a product (its receipt is beside it), and the final
 * video when one is named, with the verdict for its bytes as they are. used: the project's video.json shows the file
 * (every file counts while there is no video.json yet).
 */
export const reviewStatus = async (rt: Runtime, dir: string, final?: string): Promise<ReviewLine[]> => {
  const notes: unknown = await rt.fs.readText(rt.path.join(dir, 'materials.json')).then((t) => JSON.parse(t) as unknown, () => undefined);
  const record = await readReview(rt, dir);
  const used = await usedFiles(rt, dir);
  const lines: ReviewLine[] = [];
  const lineOf = async (file: string, products: string[], isUsed: boolean): Promise<ReviewLine> => {
    const entry = record.files[keyOf(rt, dir, file)];
    const bytes = await rt.fs.readFile(rt.path.resolve(dir, file)).catch(() => undefined);
    const current = entry !== undefined && bytes !== undefined && entry.sha256 === sha256(bytes);
    return { file, products: current ? entry.products : products, status: current ? entry.status : 'unchecked', used: isUsed, ...(current ? { sheets: entry.sheets, ...(entry.note ? { note: entry.note } : {}) } : {}) };
  };
  for (const file of isRecord(notes) ? Object.keys(notes) : []) {
    const receipt: unknown = await rt.fs.readText(receiptFile(rt.path.resolve(dir, file))).then((t) => JSON.parse(t) as unknown, () => undefined);
    if (!isRecord(receipt) || !Array.isArray(receipt.products) || !(await rt.fs.stat(rt.path.resolve(dir, file)))) continue;
    lines.push(await lineOf(file, (receipt as unknown as ProductReceipt).products.map((x) => x.id), used ? used.has(file) : true));
  }
  if (final !== undefined) lines.push(await lineOf(final, [], true));
  return lines;
};

/** What stands between the project and its delivery: every used file that shows the product, and the final video, passed for its bytes. */
export const deliveryProblems = (lines: readonly ReviewLine[]): Problem[] =>
  lines.filter((l) => l.used && l.status !== 'passed').map((l) => {
    if (l.status === 'failed')
      return error(l.file, 'The product check failed for this file' + (l.note ? ' (' + l.note + ')' : '') + ', and the video still uses it. A product that differs from the user\'s picture is not delivered, with or without a note.', 'Make the clip again within the agreed repair allowance (a changed request under a new file name: one product action, a simpler move or a closer framing, the same product block; --approve-unplanned once covered), or replace the shot with one composed from the real picture (a scene that moves the user\'s picture, or a clip whose first frame is it). Then build its sheet and check again.');
    if (l.status === 'unseen')
      return error(l.file, 'The product check of this file was not done by eye: whoever ran it cannot look at pictures. It has not passed.', 'Tell the user so in plain words, give them the sheet(s) (' + (l.sheets ?? []).join(', ') + ') and ask whether the product is theirs in every frame; record their answer with popost video product review <project> --file ' + l.file + ' --passed|--failed --by user --note "<their words>". Do not present the video as checked before that.');
    return error(l.file, l.status === 'pending' ? 'The check sheet of this file was built and no verdict was given.' : 'This file shows the product and has no product check for its bytes as they are.', 'popost video product sheet <project> --file ' + l.file + (l.products.length ? '' : ' --product <id> --at <seconds of each product shot: opening, middle, end>') + ', open every sheet, compare the user\'s picture (orange frame) with each frame, then popost video product review <project> --file ' + l.file + ' --passed|--failed --note "<what was compared and found>".');
  });
