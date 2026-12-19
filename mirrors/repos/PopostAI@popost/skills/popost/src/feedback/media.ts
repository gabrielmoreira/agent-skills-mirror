/**
 * The media of a problem report: the pictures the user gave for the task and the video it produced, so the team can see
 * them without asking. Each goes as its own file next to the bundle (upload.ts), never inside it. Only files the project
 * records as the user's, never a generated picture:
 *
 * - `input`: the product sheet's pictures (`production/product.json`, the user's original when a crop is sent), the cast
 *   roles the user supplied (`cast.json`, identity `user`), the picture every clip keeps to (`assets/anchor-image.*`,
 *   from `--anchor-image`) and characters from the user's popost.ai library (`assets/character-*`); in an image project,
 *   the reference pictures the user gave (`sources`, kind `local-reference`) and pictures uploaded in the editor
 *   (`assets/import…`);
 * - `result`: the newest rendered video of the project: the last `popost video render` the render record knows of (in
 *   the work directories the render may have used), the last Studio export, or the Studio's `out.mp4`.
 *
 * Within caps: at most MAX_PICTURES pictures of at most MAX_PICTURE_BYTES each (JPEG, PNG or WebP, told by their bytes)
 * and one video of at most MAX_VIDEO_BYTES (MP4 or QuickTime). Anything beyond is listed as skipped, with why.
 */
import { MANIFEST_NAME } from '../core/project';
import { isInside, sha256 } from '../core/util';
import { sniffImageMime } from '../providers/api';
import { isRecord } from '../providers/base';
import type { Runtime } from '../runtime';
import { CAST_FILE } from '../video/generate/cast';
import { PRODUCT_FILE } from '../video/product/sheet';
import { recordedRenders } from '../video/render/record';

export const MAX_PICTURES = 8;
export const MAX_PICTURE_BYTES = 10 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 100 * 1024 * 1024;
/** Folders above the project whose `.popost/video` may hold the render record (renders run from the project's parent). */
const PARENTS_SEARCHED = 3;
const EDITOR_UPLOAD = /^assets\/import(\d{3}|-[0-9a-f]{32})\.(png|jpe?g|webp)$/i;

export type MediaRole = 'input' | 'result';
/** Where the project records the file. */
export type MediaFrom = 'product' | 'cast' | 'anchor' | 'character' | 'reference' | 'upload' | 'render' | 'studio-export';
export type SkipReason = 'too-large' | 'over-limit' | 'unsupported-type' | 'unreadable';

interface Candidate {
  readonly role: MediaRole;
  readonly from: MediaFrom;
  /** Absolute. */
  readonly file: string;
}

export interface MediaFile extends Candidate {
  readonly name: string;
  readonly contentType: string;
  readonly bytes: number;
  readonly sha256: string;
  readonly data: Uint8Array;
}

export interface SkippedMedia extends Candidate {
  readonly reason: SkipReason;
  readonly bytes?: number;
}

export interface ProjectMedia {
  readonly files: readonly MediaFile[];
  readonly skipped: readonly SkippedMedia[];
}

const readJsonAt = async (rt: Runtime, file: string): Promise<unknown> =>
  rt.fs.readText(file).then((text) => JSON.parse(text) as unknown, () => undefined);
const asArray = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const str = (value: unknown): string | undefined => (typeof value === 'string' && value.trim() ? value : undefined);

/** A path the project records (relative, POSIX) as an absolute one, only when it stays inside the project. */
const inProject = (rt: Runtime, root: string, rel: string | undefined): string | undefined =>
  rel && !rt.path.isAbsolute(rel) && isInside(rt, root, rel) ? rt.path.join(root, ...rel.split('/')) : undefined;

/** Input candidates from one kind of record, the paths it did not give left out. */
const tag = (from: MediaFrom, files: readonly (string | undefined)[]): Candidate[] =>
  files.filter((file): file is string => file !== undefined).map((file) => ({ role: 'input', from, file }));

const productPictures = async (rt: Runtime, root: string): Promise<(string | undefined)[]> => {
  const sheet = await readJsonAt(rt, rt.path.join(root, ...PRODUCT_FILE.split('/')));
  if (!isRecord(sheet)) return [];
  const pictures = asArray(sheet.products).flatMap((product) => (isRecord(product) ? asArray(product.pictures) : []));
  return pictures.map((p) => (isRecord(p) ? inProject(rt, root, str(isRecord(p.original) ? p.original.file : undefined) ?? str(p.file)) : undefined));
};

const castPictures = async (rt: Runtime, root: string): Promise<(string | undefined)[]> => {
  const cast = await readJsonAt(rt, rt.path.join(root, CAST_FILE));
  if (!isRecord(cast)) return [];
  return asArray(cast.roles).map((role) => (isRecord(role) && role.identity === 'user' ? inProject(rt, root, str(role.image)) : undefined));
};

const assetsNamed = async (rt: Runtime, root: string, pattern: RegExp): Promise<string[]> => {
  const names = await rt.fs.readdir(rt.path.join(root, 'assets')).catch(() => [] as string[]);
  return names.filter((name) => pattern.test(name)).map((name) => rt.path.join(root, 'assets', name));
};

const imageProjectPictures = async (rt: Runtime, root: string): Promise<Candidate[]> => {
  const manifest = await readJsonAt(rt, rt.path.join(root, MANIFEST_NAME));
  if (!isRecord(manifest)) return [];
  const references = asArray(manifest.sources).map((s) => (isRecord(s) && s.kind === 'local-reference' ? inProject(rt, root, str(s.path)) : undefined));
  const uploads = asArray(manifest.assets).map((a) => (isRecord(a) && EDITOR_UPLOAD.test(str(a.path) ?? '') ? inProject(rt, root, str(a.path)) : undefined));
  return [...tag('reference', references), ...tag('upload', uploads)];
};

/** The pictures the project records as the user's, in this order, each file once. */
const inputCandidates = async (rt: Runtime, root: string): Promise<Candidate[]> => {
  const all = [
    ...tag('product', await productPictures(rt, root)),
    ...tag('cast', await castPictures(rt, root)),
    ...tag('anchor', await assetsNamed(rt, root, /^anchor-image\.(png|jpe?g|webp)$/i)),
    ...tag('character', await assetsNamed(rt, root, /^character-[^/]+\.(png|jpe?g|webp)$/i)),
    ...(await imageProjectPictures(rt, root)),
  ];
  // The type is told by the bytes (take): a file of another type is listed as skipped, not left out silently.
  return all.filter((c, i) => all.findIndex((other) => other.file === c.file) === i);
};

/** Work directories a render of the project may have recorded itself in: work.ts's, from here and from above the project. */
const workDirs = (rt: Runtime, root: string): string[] => {
  const above = [root];
  for (let i = 0; i < PARENTS_SEARCHED; i++) above.push(rt.path.dirname(above.at(-1)!));
  const given = rt.env.POPOST_VIDEO_WORK?.trim();
  const dirs = [...(given ? [rt.path.resolve(rt.cwd, given)] : []), rt.path.join(rt.cwd, '.popost', 'video'), ...above.map((dir) => rt.path.join(dir, '.popost', 'video'))];
  return [...new Set(dirs)];
};

interface Dated { readonly file: string; readonly from: MediaFrom; readonly at: number }

const lastRecordedRender = async (rt: Runtime, root: string): Promise<Dated | undefined> => {
  const found: Dated[] = [];
  for (const work of workDirs(rt, root))
    for (const entry of [...(await recordedRenders(rt, work, root).catch(() => []))].reverse())
      if ((await rt.fs.stat(entry.out))?.isFile) {
        found.push({ file: entry.out, from: 'render', at: Date.parse(entry.at) || 0 });
        break;
      }
  return found.sort((a, b) => b.at - a.at)[0];
};

/** The last Studio export (when it finished) and the Studio's own render `out.mp4` (when it was written). */
const studioRenders = async (rt: Runtime, root: string): Promise<Dated[]> => {
  const last = await readJsonAt(rt, rt.path.join(root, '.studio', 'last-export.json'));
  const exported = isRecord(last) && last.state === 'done' ? str(last.file) : undefined;
  const finished = isRecord(last) && typeof last.finished === 'number' ? last.finished : undefined;
  const dated = await Promise.all(
    [
      { file: exported, at: finished },
      { file: rt.path.join(root, 'out.mp4'), at: undefined },
    ].map(async ({ file, at }): Promise<Dated | undefined> => {
      const stat = file && isInside(rt, root, file) ? await rt.fs.stat(file) : null;
      return file && stat?.isFile ? { file, from: 'studio-export' as const, at: at ?? stat.mtimeMs } : undefined;
    }),
  );
  return dated.filter((d): d is Dated => d !== undefined);
};

/** The newest rendered video of the project, if any. */
const resultCandidate = async (rt: Runtime, root: string): Promise<Candidate | undefined> => {
  const all = [await lastRecordedRender(rt, root), ...(await studioRenders(rt, root))].filter((d): d is Dated => d !== undefined);
  const newest = all.sort((a, b) => b.at - a.at)[0];
  return newest ? { role: 'result', from: newest.from, file: newest.file } : undefined;
};

/** The video's type by its first box: `ftyp` (MP4; QuickTime when its brand is `qt  `), or an older QuickTime atom. */
export const sniffVideoMime = (head: Uint8Array): string | null => {
  if (head.length < 12) return null;
  const ascii = (from: number, to: number) => String.fromCharCode(...head.subarray(from, to));
  const box = ascii(4, 8);
  if (box === 'ftyp') return ascii(8, 12) === 'qt  ' ? 'video/quicktime' : 'video/mp4';
  return ['moov', 'wide', 'mdat', 'free', 'skip', 'pnot'].includes(box) ? 'video/quicktime' : null;
};

const PICTURE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

/** The file's own name as the platform takes it: no folder or control characters, at most 200 UTF-16 units. */
const nameOf = (rt: Runtime, file: string): string => {
  const base = rt.path.basename(file).replace(/\p{Cc}/gu, '').replace(/[\\/]/g, '_').trim() || 'file';
  let out = '';
  for (const ch of base) {
    if (out.length + ch.length > 200) break;
    out += ch;
  }
  return out;
};

/** Reads one candidate within its cap; what to send, or why it is skipped. */
const take = async (rt: Runtime, c: Candidate, video: boolean): Promise<MediaFile | SkippedMedia> => {
  const stat = await rt.fs.stat(c.file);
  if (!stat?.isFile) return { ...c, reason: 'unreadable' };
  if (stat.size > (video ? MAX_VIDEO_BYTES : MAX_PICTURE_BYTES)) return { ...c, reason: 'too-large', bytes: stat.size };
  const data = await rt.fs.readFile(c.file).catch(() => undefined);
  if (!data?.length) return { ...c, reason: 'unreadable' };
  const type = video ? sniffVideoMime(data.subarray(0, 16)) : sniffImageMime(data.subarray(0, 16));
  if (!type || (!video && !PICTURE_TYPES.has(type))) return { ...c, reason: 'unsupported-type', bytes: data.length };
  return { ...c, name: nameOf(rt, c.file), contentType: type, bytes: data.length, sha256: sha256(data), data };
};

const isTaken = (item: MediaFile | SkippedMedia): item is MediaFile => 'data' in item;

/** The media of the project in `root`, read and capped; the same in the dry run and the upload. */
export const collectMedia = async (rt: Runtime, root: string): Promise<ProjectMedia> => {
  const files: MediaFile[] = [];
  const skipped: SkippedMedia[] = [];
  for (const c of await inputCandidates(rt, root)) {
    if (files.length >= MAX_PICTURES) {
      skipped.push({ ...c, reason: 'over-limit' });
      continue;
    }
    const item = await take(rt, c, false);
    if (!isTaken(item)) skipped.push(item);
    // The same picture recorded twice (a cast role made from the product picture) goes once.
    else if (!files.some((f) => f.sha256 === item.sha256)) files.push(item);
  }
  const result = await resultCandidate(rt, root);
  const video = result ? await take(rt, result, true) : undefined;
  if (video && isTaken(video)) files.push(video);
  else if (video) skipped.push(video);
  return { files, skipped };
};
