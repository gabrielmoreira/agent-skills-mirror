/**
 * The books of a strict replication, kept by the CLI instead of by hand: an evidence entry made from a file (copied
 * into the directory when it lies outside it, its SHA-256 and media kind read from its bytes) and put where it belongs
 * in replication.json, the plan or the review. What a file shows (the detail) and every verdict stay the agent's.
 */
import { sha256File } from '../../core/util';
import type { Runtime } from '../../runtime';
import { isOutside } from '../project/check';
import { REPLICATION_FILE, REVIEW_FILE, type ReplicationEvidence } from './contract';
import { PLAN_FILE } from './production';

type Media = NonNullable<ReplicationEvidence['media']>;
type Kind = ReplicationEvidence['kind'];
type Json = Record<string, unknown>;

/** A mistake in what was asked (a file, a place), said to the user as it is. */
export class BooksError extends Error {
  override name = 'BooksError';
}

const MEDIA: Readonly<Record<string, Media>> = {
  '.mp4': 'video', '.mov': 'video', '.webm': 'video', '.mkv': 'video', '.m4v': 'video',
  '.jpg': 'frame', '.jpeg': 'frame', '.png': 'frame', '.webp': 'frame',
  '.wav': 'audio', '.mp3': 'audio', '.m4a': 'audio', '.aac': 'audio', '.flac': 'audio', '.ogg': 'audio', '.opus': 'audio',
};

/** The media kind of a file by its extension: a video, a picture (frame), a sound, or data (JSON, HTML, text …). */
export const mediaOf = (rt: Runtime, file: string): Media => MEDIA[rt.path.extname(file).toLowerCase()] ?? 'data';

/** Where in a directory a file is, with forward slashes, or undefined when it is outside the directory. */
const inside = (rt: Runtime, root: string, file: string): string | undefined => {
  const rel = rt.path.relative(root, file).split(rt.path.sep).join('/');
  return rel && !isOutside(rel) ? rel : undefined;
};

export interface BoundEvidence { evidence: ReplicationEvidence; copied?: string }

/**
 * The evidence entry of a file for dir (a reference, template or project directory): its path in dir, or a copy at
 * replication-evidence/<sha256><ext> when it is outside (as template copies keep theirs); its SHA-256; its media kind.
 * frame: a frame of a video; at: seconds of a video or a sound.
 */
export const bindEvidence = async (rt: Runtime, dir: string, file: string, o: { detail: string; kind?: Kind; frame?: number; at?: [number, number] }): Promise<BoundEvidence> => {
  const root = rt.path.resolve(rt.cwd, dir), abs = rt.path.resolve(rt.cwd, file);
  if (!(await rt.fs.stat(abs))?.isFile) throw new BooksError('There is no file at ' + file + '. Give the file that was looked at or listened to.');
  const media = mediaOf(rt, abs);
  if (o.frame !== undefined && media !== 'video') throw new BooksError('--frame names a frame of a video, and ' + file + ' is not a video (' + media + '). A picture is its own frame: leave --frame out.');
  if (o.at && media !== 'video' && media !== 'audio') throw new BooksError('--at names seconds of a video or a sound, and ' + file + ' is neither (' + media + ').');
  const sha256 = await sha256File(rt, abs);
  const here = inside(rt, root, abs);
  const ext = rt.path.extname(abs).replace(/[^.a-z0-9]/gi, '').toLowerCase() || '.bin';
  const rel = here ?? 'replication-evidence/' + sha256 + ext;
  if (!here) {
    await rt.fs.mkdir(rt.path.join(root, 'replication-evidence'));
    await rt.fs.writeFile(rt.path.join(root, rel), await rt.fs.readFile(abs));
  }
  const evidence: ReplicationEvidence = { kind: o.kind ?? 'observed', detail: o.detail, file: rel, sha256, media, ...(o.frame === undefined ? {} : { frame: o.frame }), ...(o.at ? { at: o.at } : {}) };
  return { evidence, ...(here ? {} : { copied: rel }) };
};

/**
 * A list of evidence with e in it: an entry of the same file with other bytes (a stale hash) goes, and so does one of
 * the same file, frame and seconds (e replaces it).
 */
export const withEvidence = (list: readonly ReplicationEvidence[], e: ReplicationEvidence): ReplicationEvidence[] => [
  ...list.filter((x) => x.file !== e.file || (x.sha256 === e.sha256 && (x.frame !== e.frame || JSON.stringify(x.at) !== JSON.stringify(e.at)))),
  e,
];

/** The places --add knows, for messages. */
export const PLACES = 'audio, visual, inventory, music, scope, event:<id> (replication.json); plan:visual, plan:event:<id> (replication.plan.json); review:audio, review:visual, review:join-<frame>, review:event:<id> (replication.review.json)';

const object = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);
const list = (v: unknown): ReplicationEvidence[] => (Array.isArray(v) ? (v as ReplicationEvidence[]) : []);

/** The object an event id names in a list of events, or a message saying which ids there are. */
const eventIn = (events: unknown, id: string, file: string): Json => {
  const all = Array.isArray(events) ? events.filter(object) : [];
  const found = all.find((e) => e.id === id);
  if (!found) throw new BooksError('There is no event "' + id + '" in ' + file + (all.length ? ' (its events: ' + all.map((e) => String(e.id)).join(', ') + ').' : ' (it has no events yet).'));
  return found;
};

/** The file a place is in, and the object and key of its evidence list (created empty where the format allows). */
const placeOf = (data: Json, where: string): { holder: Json; key: string } => {
  const [file, rest] = where.startsWith('plan:') ? [PLAN_FILE, where.slice(5)] : where.startsWith('review:') ? [REVIEW_FILE, where.slice(7)] : [REPLICATION_FILE, where];
  if (file === REVIEW_FILE && rest.startsWith('join-')) {
    const joins = Array.isArray(data.joins) ? data.joins.filter(object) : [];
    const holder = joins.find(join => 'join-' + join.at === rest);
    if (!holder) throw new BooksError('This cut has no bound review. Run replication review and inspect its join preview first.');
    return { holder, key: 'evidence' };
  }
  if (rest.startsWith('event:')) {
    if (file === REVIEW_FILE) {
      const events = Array.isArray(data.events) ? data.events : (data.events = []);
      const id = rest.slice(6);
      const found = (events as unknown[]).filter(object).find((e) => e.id === id);
      const holder = found ?? { id, status: 'pending', evidence: [] };
      if (!found) (events as unknown[]).push(holder);
      return { holder, key: 'evidence' };
    }
    return { holder: eventIn(data.events, rest.slice(6), file), key: 'evidence' };
  }
  if (file === REVIEW_FILE && (rest === 'audio' || rest === 'visual')) {
    const holder = object(data[rest]) ? (data[rest] as Json) : (data[rest] = { status: 'pending', evidence: [] });
    return { holder: holder as Json, key: 'evidence' };
  }
  if (file === PLAN_FILE && rest === 'visual' && object(data.visual)) return { holder: data.visual, key: 'evidence' };
  if (file === REPLICATION_FILE) {
    if ((rest === 'audio' || rest === 'music') && object(data.audio)) return { holder: data.audio, key: rest === 'music' ? 'musicEvidence' : 'evidence' };
    if (rest === 'visual' && object(data.visual)) return { holder: data.visual, key: 'evidence' };
    if (rest === 'inventory') return { holder: object(data.inventory) ? data.inventory : (data.inventory = { status: 'unknown', evidence: [] }), key: 'evidence' };
    if (rest === 'scope' && object(data.scope)) return { holder: data.scope, key: 'evidence' };
  }
  throw new BooksError('Evidence cannot be added at "' + where + '": the places are ' + PLACES + '.');
};

/** The contract of dir as raw JSON (the books write it back as it is), or a message saying how to make one. */
const rawContract = async (rt: Runtime, root: string, dir: string): Promise<Json> => {
  let data: unknown;
  try { data = JSON.parse(await rt.fs.readText(rt.path.join(root, REPLICATION_FILE))); }
  catch { throw new BooksError('There is no readable ' + REPLICATION_FILE + ' in ' + dir + '. Run popost video replication init first.'); }
  if (!object(data)) throw new BooksError(REPLICATION_FILE + ' in ' + dir + ' is not a JSON object.');
  return data;
};

export interface BoundReference { file: string; sha256: string; fps: number; frames: number }

/**
 * The copy of the bound reference that replication init keeps in the directory (replication-evidence/source-<sha>…),
 * found by the contract's fingerprint among its evidence and that folder and checked against its bytes, with the
 * contract's clock.
 */
export const boundReference = async (rt: Runtime, dir: string): Promise<BoundReference> => {
  const root = rt.path.resolve(rt.cwd, dir);
  const data = await rawContract(rt, root, dir);
  const source = object(data.source) ? data.source : {};
  const { fingerprint, fps, frames } = source as { fingerprint?: unknown; fps?: unknown; frames?: unknown };
  if (typeof fingerprint !== 'string' || typeof fps !== 'number' || typeof frames !== 'number') throw new BooksError(REPLICATION_FILE + ' in ' + dir + ' binds no reference (source.fingerprint, fps, frames). Run popost video replication init with --reference.');
  const listed = JSON.stringify(data).match(/"file":"[^"]*"/g)?.map((m) => m.slice(8, -1)) ?? [];
  const kept = (await rt.fs.readdir(rt.path.join(root, 'replication-evidence')).catch(() => [] as string[])).filter((n) => n.includes(fingerprint)).map((n) => 'replication-evidence/' + n);
  for (const rel of [...new Set([...listed.filter((f) => mediaOf(rt, f) === 'video'), ...kept])]) {
    const abs = rt.path.join(root, rel);
    if (isOutside(rel) || !(await rt.fs.stat(abs))?.isFile) continue;
    if ((await sha256File(rt, abs)) === fingerprint) return { file: rel, sha256: fingerprint, fps, frames };
  }
  throw new BooksError('There is no copy of the bound reference (SHA-256 ' + fingerprint.slice(0, 12) + '…) in ' + dir + '. Run popost video replication init there with --reference <the video>, or give the file with --file.');
};

/**
 * Binds every event of the contract that has a span and no evidence to the bound reference at those frames: the
 * agent wrote the event after watching it; the CLI writes the entry (file, SHA-256, seconds). Events without a span
 * are named with what to do.
 */
export const bindEventSpans = async (rt: Runtime, dir: string): Promise<{ bound: string[]; skipped: { id: string; why: string }[] }> => {
  const ref = await boundReference(rt, dir);
  const root = rt.path.resolve(rt.cwd, dir);
  const data = await rawContract(rt, root, dir);
  const events = Array.isArray(data.events) ? data.events.filter(object) : [];
  const bound: string[] = [], skipped: { id: string; why: string }[] = [];
  const seconds = (f: number): number => Number((f / ref.fps).toFixed(3));
  for (const e of events) {
    const id = String(e.id), span = e.span;
    if (list(e.evidence).length) continue;
    const valid = Array.isArray(span) && span.length === 2 && span.every((f) => Number.isInteger(f) && f >= 0 && f <= ref.frames) && (span[0] as number) <= (span[1] as number);
    if (!valid) { skipped.push({ id, why: 'no span [from, to] in frames of the reference (0..' + ref.frames + '): write it, or add a frame or sheet with --file … --add event:' + id }); continue; }
    const [from, to] = span as [number, number];
    const detail = typeof e.description === 'string' && e.description.trim() ? e.description.trim() : 'Event ' + id + ' as watched in the reference.';
    e.evidence = [{ kind: 'observed', detail, file: ref.file, sha256: ref.sha256, media: 'video', at: [seconds(from), seconds(to)] }];
    bound.push(id);
  }
  if (bound.length) await rt.fs.writeFile(rt.path.join(root, REPLICATION_FILE), JSON.stringify(data, null, 2) + '\n');
  return { bound, skipped };
};

/** The file of a place, relative to the directory. */
export const fileOfPlace = (where: string): string => (where.startsWith('plan:') ? PLAN_FILE : where.startsWith('review:') ? REVIEW_FILE : REPLICATION_FILE);

/**
 * Puts e at a place of one of the directory's files (PLACES) and writes the file; a stale entry of the same file goes
 * (withEvidence). The file must exist: replication init, the plan the agent wrote, or replication review make them.
 */
export const addEvidence = async (rt: Runtime, dir: string, where: string, e: ReplicationEvidence): Promise<string> => {
  const name = fileOfPlace(where), file = rt.path.join(rt.path.resolve(rt.cwd, dir), name);
  let data: unknown;
  try { data = JSON.parse(await rt.fs.readText(file)); }
  catch { throw new BooksError('There is no readable ' + name + ' in ' + dir + ' to add the evidence to. ' + (name === REVIEW_FILE ? 'Run popost video replication review first.' : name === PLAN_FILE ? 'Write the plan first.' : 'Run popost video replication init first.')); }
  if (!object(data)) throw new BooksError(name + ' in ' + dir + ' is not a JSON object.');
  const { holder, key } = placeOf(data, where);
  holder[key] = withEvidence(list(holder[key]), e);
  await rt.fs.writeFile(file, JSON.stringify(data, null, 2) + '\n');
  return name;
};
