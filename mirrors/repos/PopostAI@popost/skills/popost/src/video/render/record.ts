/**
 * The record of renders and reviews: one small JSON file per project under reviews/ of the work directory (work.ts).
 * Each `popost video render` adds what it wrote, with its shots and transitions and the state of each one's picture
 * (render/units.ts); each `popost video compare` of a render adds which render it compared and its worst shots; each
 * `popost video look` at a render marks the states its pictures showed as seen (render/seen.ts). From it compare
 * counts the review rounds and names the shots that stayed worst, render says when the render before it was never
 * compared, and render, compare, look and readback say what of the render was never looked at and whether it can be
 * delivered. A rule in a document gets skipped once a video seems good enough; a count the tools keep, printed where
 * the agent reads, does not.
 *
 * A round is one state of the project's picture that was compared: renders whose picture files hash the same are one
 * state, so rendering again without a change (at another scale, say) and comparing does not make a new round. The
 * record is best effort: a record that is missing or cannot be read is an empty one, a render whose file was deleted
 * since is only a path in it, and only the latest entries are kept. A render made with --draft while speaking clips
 * had no measured speech keeps that mark (sound/speech-gate.ts): readback and compare say it is not deliverable. So
 * does a render with windows that must say more of what they show (render/window-units.ts).
 */
import { isFile, isInside, relPosix, sha256, walkFiles, writeAtomic } from '../../core/util';
import type { Runtime } from '../../runtime';
import { reviewsDir } from '../work';
import { lastCompareOf, leftSentences, seenState, unitsOfEntry, unplacedOf, withSeen, worstShown, type RecordedUnit, type SeenState } from './seen';
import { unitEntry, unitsShowing, type PictureUnit } from './units';
import { roundsOf, type RoundReview } from './rounds';

export { ROUNDS, roundNext, roundsOf, SIMILAR, type RoundReview, type StillWorst } from './rounds';

/** Entries kept per project: a video is reviewed in a handful of rounds, so this holds many sessions. */
const KEEP = 40;
/** Hex digits kept of a hash: enough to tell a project's renders apart, short enough to keep the record small. */
const HASH = 16;
/** Sound only: a voice spoken again rewrites these and changes nothing in the picture. */
const SOUND = /\.(m4a|mp3|wav|aac|ogg|oga|opus|flac)$/i;
const SOUND_KINDS = new Set(['audio', 'voice', 'speech']);
/** Where the pictures of a project come from besides video.json: its materials, its scenes and the scripts they load. */
const PICTURE_DIRS = ['assets', 'scenes', 'lib'];

export interface RenderEntry {
  /** The video written (absolute), a hash of its bytes, the hash of the project's picture files, when (ISO). */
  out: string;
  video: string;
  picture: string;
  at: string;
  /**
   * A render made with --draft while these speaking clips had no measured speech (sound/speech-gate.ts), or while the
   * video played no sound at all (SOUNDLESS, project/check-soundless.ts): never delivered.
   */
  draft?: string[];
  /** The render's frame rate, and its shots and transitions with their states (a shot's kind is left out), and its person windows. */
  fps?: number;
  units?: StoredUnit[];
  /** Windows that must say more of what they show (render/window-units.ts): the render is not delivered. */
  unplaced?: string[];
}

/** A unit as the record keeps it: kind only for a transition or a window. */
export type StoredUnit = Omit<RecordedUnit, 'kind'> & { kind?: 'transition' | 'window' };

export interface WorstShot {
  shot: number;
  score: number;
  by: string;
  /** The seconds of the render its look command shows, and the command (compare prints both). */
  at?: number[];
  look?: string;
}

export interface CompareEntry {
  at: string;
  /** The worst shots a look showed since this compare, at a moment of their look commands. */
  seen?: number[];
  /** The render compared: the hash of its bytes as it was rendered, and the state of the project it shows. */
  video: string;
  picture: string;
  /** The file given to compare, the reference and a hash of it, the text files when given (all absolute). */
  file: string;
  reference: string;
  referenceHash: string;
  referenceText?: string;
  otherText?: string;
  worst: WorstShot[];
  /** The mean score of all shots: worst always names a few shots, and one above the mean is not a difference to chase. */
  mean?: number;
}

interface ProjectRecord {
  project: string;
  renders: RenderEntry[];
  compares: CompareEntry[];
  /** Renders, compares and looks written so far; the states looks showed, each with the count of its latest look. */
  seq?: number;
  seen?: Record<string, number>;
}

const isString = (v: unknown): v is string => typeof v === 'string';
const isRender = (v: unknown): v is RenderEntry => {
  const r = v as Partial<RenderEntry> | null;
  return !!r && isString(r.out) && isString(r.video) && isString(r.picture) && isString(r.at);
};
const isCompare = (v: unknown): v is CompareEntry => {
  const c = v as Partial<CompareEntry> | null;
  return !!c && isString(c.at) && isString(c.video) && isString(c.picture) && isString(c.reference) && isString(c.referenceHash) && Array.isArray(c.worst);
};

/** A record file as it was written, or undefined when it is missing or is not one (it is then started again). */
const readRecord = async (rt: Runtime, file: string): Promise<ProjectRecord | undefined> => {
  try {
    const v = JSON.parse(await rt.fs.readText(file)) as Partial<ProjectRecord>;
    if (!isString(v.project) || !Array.isArray(v.renders) || !Array.isArray(v.compares)) return undefined;
    const seen = v.seen && typeof v.seen === 'object' ? Object.fromEntries(Object.entries(v.seen).filter(([, n]) => typeof n === 'number')) : {};
    return { project: v.project, renders: v.renders.filter(isRender), compares: v.compares.filter(isCompare), seq: typeof v.seq === 'number' ? v.seq : 0, seen };
  } catch {
    return undefined;
  }
};

const writeRecord = (rt: Runtime, file: string, r: ProjectRecord): Promise<void> =>
  writeAtomic(rt, file, JSON.stringify({ project: r.project, renders: r.renders.slice(-KEEP), compares: r.compares.slice(-KEEP), seq: r.seq ?? 0, seen: r.seen ?? {} }) + '\n');

/** A path with its links resolved where the file system has them, so that two ways to name a file are one. */
const real = async (rt: Runtime, p: string): Promise<string> => {
  const abs = rt.path.resolve(rt.cwd, p);
  return rt.fs.realpath ? rt.fs.realpath(abs).catch(() => abs) : abs;
};

/** One file per project, named so that a person can tell which: the folder's name and a hash of its whole path. */
const recordName = (rt: Runtime, project: string): string =>
  (rt.path.basename(project).replace(/[^\w.-]+/g, '-').slice(0, 40) || 'project') + '-' + sha256(project).slice(0, 12) + '.json';
const recordFile = (rt: Runtime, project: string): string => rt.path.join(reviewsDir(rt), recordName(rt, project));

/**
 * The renders recorded for a project in a work directory (absolute; work.ts): oldest first, as written. A reader that
 * does not run where the renders ran (a problem report) looks in the work directories the renders may have used.
 */
export const recordedRenders = async (rt: Runtime, work: string, projectDir: string): Promise<RenderEntry[]> => {
  const project = await real(rt, projectDir);
  const found = await readRecord(rt, rt.path.join(work, 'reviews', recordName(rt, project)));
  return found?.project === project ? found.renders : [];
};

const fileHash = async (rt: Runtime, file: string): Promise<string> => sha256(await rt.fs.readFile(file)).slice(0, HASH);

/** The files video.json names that show something: materials that are not sound only (with words files) and scenes. */
const namedPictureFiles = async (rt: Runtime, root: string): Promise<string[]> => {
  try {
    const p = JSON.parse(await rt.fs.readText(rt.path.join(root, 'video.json'))) as { materials?: { kind?: string; file?: unknown; words?: unknown }[]; segments?: { base?: { scene?: unknown } }[] };
    const materials = (p.materials ?? []).flatMap((m) => [...(SOUND_KINDS.has(m.kind ?? '') ? [] : [m.file]), m.words]);
    const scenes = (p.segments ?? []).map((s) => s.base?.scene);
    return [...materials, ...scenes].filter(isString).filter((f) => isInside(rt, root, f)).map((f) => relPosix(rt, root, rt.path.resolve(root, f)));
  } catch {
    return [];
  }
};

/**
 * A hash of the project's files that change the picture: video.json, the files it names, and every file under assets/,
 * scenes/ and lib/ (a scene loads pictures and scripts by its own paths), sound files left out. The frame cache, the
 * project's notes and renders written into it do not count.
 */
export const pictureHash = async (rt: Runtime, projectDir: string): Promise<string> => {
  const root = rt.path.resolve(rt.cwd, projectDir);
  const walked = (await Promise.all(PICTURE_DIRS.map((d) => walkFiles(rt, rt.path.join(root, d))))).flat().map((f) => relPosix(rt, root, f));
  const files = [...new Set(['video.json', ...(await namedPictureFiles(rt, root)), ...walked])].filter((f) => !SOUND.test(f)).sort();
  const lines = await Promise.all(files.map(async (f) => f + ' ' + (await fileHash(rt, rt.path.join(root, f)).catch(() => '-'))));
  return sha256(lines.join('\n')).slice(0, HASH);
};

/** A path as short as it can be told: against the working directory when it lies inside it. */
const shown = (rt: Runtime, abs: string): string => (isInside(rt, rt.cwd, abs) ? relPosix(rt, rt.cwd, abs) || '.' : abs);

/** "17:03": when a render was written, in the clock of the machine. */
const clock = (iso: string): string => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
};

/** The compare to run on a render: with the reference (and text files) the last compare of the project used. */
const compareCommand = async (rt: Runtime, out: string, last: CompareEntry | undefined): Promise<string> => {
  // Before the first compare: the name references/video-step-1-read.md gives the reference, when it is there.
  const fallback = rt.path.join(rt.cwd, 'reference.mp4');
  const reference = last && (await isFile(rt, last.reference)) ? shown(rt, last.reference) : (await isFile(rt, fallback)) ? 'reference.mp4' : '<reference video>';
  const compare = 'popost video compare ' + reference + ' ' + out;
  if (!last?.referenceText || !last.otherText || !(await isFile(rt, last.referenceText))) return 'Compare it with the reference: ' + compare;
  const otherText = shown(rt, last.otherText);
  return 'Read its text, then compare it with the reference: popost video text ' + out + ' --out ' + otherText + ', then ' + compare + ' --reference-text ' + shown(rt, last.referenceText) + ' --other-text ' + otherText;
};

/** What a render lacks before it can be delivered, as render, compare, look and readback print it. */
export interface Delivery {
  review: { unseen: Record<string, unknown>[]; worstUnseen: { shot: number; look?: string }[]; compared?: boolean; unplaced?: string[] };
  /** Every shot, transition and person window seen, every worst shot of the last compare seen since it, compared when the project was, no draft, every person window with its subject. */
  deliverable: boolean;
  /** The sentences of next that say what is left (none when nothing is). */
  left: string[];
}

/** The describe directory of the reference, for a look that draws its pictures again: beside the text compare was given, else ref/. */
const describeDir = async (rt: Runtime, last: CompareEntry | undefined): Promise<string | undefined> => {
  const dirs = [...(last?.referenceText ? [rt.path.dirname(last.referenceText)] : []), rt.path.join(rt.cwd, 'ref')];
  for (const d of dirs) if (await isFile(rt, rt.path.join(d, 'measure.json'))) return shown(rt, d);
  return undefined;
};

/**
 * The look that covers what is unseen of a render: when nothing of it was seen and the reference was described, the
 * reference's pictures drawn again of it (step 7's first look), else a sheet of every unseen shot and transition,
 * beside the reference when there is one.
 */
const unseenLook = async (rt: Runtime, render: RenderEntry, s: SeenState, last: CompareEntry | undefined): Promise<string> => {
  const out = shown(rt, render.out);
  const reference = last && (await isFile(rt, last.reference)) ? shown(rt, last.reference) : (await isFile(rt, rt.path.join(rt.cwd, 'reference.mp4'))) ? 'reference.mp4' : undefined;
  const like = reference && s.unseen.length === unitsOfEntry(render).length ? await describeDir(rt, last) : undefined;
  return like ? 'popost video look ' + out + ' --shots-like ' + like + ' --out review/frames'
    : 'popost video look ' + out + ' --unseen' + (reference ? ' --against ' + reference : '') + ' --out review/unseen-' + render.video.slice(0, 6);
};

/** What the record says of a render's review; compare: whether next names the compare of a state never compared (render names it anyway). */
const deliveryOf = async (rt: Runtime, record: ProjectRecord, render: RenderEntry, o: { compare: boolean }): Promise<Delivery | undefined> => {
  const s = seenState(record, render);
  if (!s) return undefined;
  const last = s.last ?? record.compares.at(-1);
  const compare = o.compare && s.compared === false ? await compareCommand(rt, shown(rt, render.out), last) : undefined;
  const fps = render.fps ?? 30;
  const unplaced = unplacedOf(render);
  const look = await unseenLook(rt, render, s, last);
  return {
    review: { unseen: s.unseen.map((u) => unitEntry(u, fps)), worstUnseen: s.worstUnseen.map((w) => ({ shot: w.shot, ...(w.look ? { look: w.look } : {}) })), ...(s.compared === undefined ? {} : { compared: s.compared }), ...(unplaced.length ? { unplaced } : {}) },
    deliverable: !render.draft?.length && !s.unseen.length && !s.worstUnseen.length && s.compared !== false && !unplaced.length,
    left: leftSentences(s, { unseenLook: look, ...(look.includes(' --unseen') ? {} : { windowLook: 'popost video look ' + shown(rt, render.out) + ' --unseen --out review/unseen-' + render.video.slice(0, 6) }), ...(compare ? { compare } : {}), ...(unplaced.length ? { unplaced } : {}) }),
  };
};

export interface RenderReview {
  /** Set when the render before this one, of the same project, showed another state and was never compared. */
  warning?: string;
  next: string;
  /** What the new render lacks before it can be delivered (nothing of a new picture was looked at yet). */
  delivery?: Delivery;
}

/** A unit as the record keeps it; a unit without a state gets one of this render's own, so that only a look at this render covers it. */
const storedUnit = (u: PictureUnit, video: string): StoredUnit => {
  const { kind, state, ...rest } = u;
  return { ...rest, ...(kind !== 'shot' ? { kind } : {}), state: state ?? 'v' + video.slice(0, 8) + '-' + kind.charAt(0) + (kind === 'window' ? u.id : u.n) };
};

/**
 * Records a render of the project into out (as the user typed both) and says what comes next. draft: the speaking
 * clips without measured speech of a render made with --draft, kept with it so that no later step delivers it. units
 * and fps: its shots and transitions (render/units.ts), what a look at it covers.
 */
export const reviewRender = async (rt: Runtime, projectDir: string, out: string, o: { draft?: readonly string[]; units?: readonly PictureUnit[]; fps?: number; unplaced?: readonly string[] } = {}): Promise<RenderReview> => {
  const project = await real(rt, projectDir);
  const file = recordFile(rt, project);
  const found = await readRecord(rt, file);
  const record: ProjectRecord = found?.project === project ? found : { project, renders: [], compares: [] };
  const outAbs = await real(rt, out);
  const video = await fileHash(rt, outAbs);
  const units = (o.units ?? []).map((u) => storedUnit(u, video));
  const entry: RenderEntry = {
    out: outAbs, video, picture: await pictureHash(rt, projectDir), at: rt.now().toISOString(), ...(o.draft?.length ? { draft: [...o.draft] } : {}),
    ...(o.fps ? { fps: o.fps } : {}), ...(units.length ? { units } : {}), ...(o.unplaced?.length ? { unplaced: [...o.unplaced] } : {}),
  };
  const before = record.renders.at(-1);
  const uncompared = before && before.picture !== entry.picture && !record.compares.some((c) => c.video === before.video) ? before : undefined;
  const written: ProjectRecord = { ...record, renders: [...record.renders, entry], seq: (record.seq ?? 0) + 1 };
  await writeRecord(rt, file, written);
  const next = await compareCommand(rt, out, record.compares.at(-1));
  const delivery = await deliveryOf(rt, written, entry, { compare: false });
  return { ...(uncompared ? { warning: 'the last render (' + shown(rt, uncompared.out) + ' at ' + clock(uncompared.at) + ') was not compared with the reference: run compare before changing more' } : {}), next, ...(delivery ? { delivery } : {}) };
};

/** In RenderEntry.draft, beside or instead of clips: the render was made although the video plays no sound. */
export const SOUNDLESS = '(no sound)';

/** Why a draft is one, for a sentence: "<this> , so it is not the video to deliver". */
export const draftWhy = (draft: readonly string[]): string => {
  const clips = draft.filter((d) => d !== SOUNDLESS);
  return [...(clips.length ? [clips.join(', ') + ' had no measured speech'] : []), ...(draft.includes(SOUNDLESS) ? ['the video played no sound at all'] : [])].join(' and ');
};

/** What to do about it before the render that is delivered. */
export const draftFix = (draft: readonly string[], projectDir: string): string =>
  [...(draft.some((d) => d !== SOUNDLESS) ? ['run popost video speech-check ' + projectDir] : []), ...(draft.includes(SOUNDLESS) ? ['give the video its sound (popost video preflight ' + projectDir + ' says how)'] : [])].join(' and ');

export interface CompareReview extends RoundReview {
  /** The render compared was a draft (RenderEntry.draft): these clips had no measured speech, so it is never delivered. */
  draft?: string[];
  /** What the render compared lacks before it can be delivered: its unseen units and the worst shots just named. */
  delivery?: Delivery;
}

/** The render of a project that a file is: by its bytes (it may have moved), else the latest render written there. */
const findRender = async (rt: Runtime, video: string, path: string): Promise<{ file: string; record: ProjectRecord; render: RenderEntry } | undefined> => {
  const dir = reviewsDir(rt);
  const names = (await rt.fs.readdir(dir).catch(() => [] as string[])).filter((n) => n.endsWith('.json'));
  const records = (await Promise.all(names.map(async (n) => {
    const record = await readRecord(rt, rt.path.join(dir, n));
    return record ? [{ file: rt.path.join(dir, n), record }] : [];
  }))).flat();
  const latest = (test: (r: RenderEntry) => boolean) =>
    records.flatMap(({ file, record }) => record.renders.filter(test).map((render) => ({ file, record, render }))).sort((a, b) => a.render.at.localeCompare(b.render.at)).at(-1);
  return latest((r) => r.video === video) ?? latest((r) => r.out === path);
};

/** The project directory a render was made from, when the file is a render the record knows. */
export const projectOf = async (rt: Runtime, file: string): Promise<string | undefined> => {
  const real_ = await real(rt, file);
  return (await findRender(rt, await fileHash(rt, real_), real_))?.record.project;
};

/** The clips without measured speech of a file that is a draft render (--draft), by its bytes; undefined for any other file. */
export const draftOf = async (rt: Runtime, file: string): Promise<string[] | undefined> => {
  const real_ = await real(rt, file);
  const video = await fileHash(rt, real_).catch(() => undefined);
  const found = video ? await findRender(rt, video, real_) : undefined;
  const draft = found && found.render.video === video ? found.render.draft : undefined;
  return Array.isArray(draft) && draft.length ? draft : undefined;
};

export interface CompareInput {
  /** The video compared and the reference, absolute; the text files when given. */
  file: string;
  reference: string;
  referenceText?: string;
  otherText?: string;
  /** With the seconds of the render each one's look command shows, and the command. */
  worst: readonly WorstShot[];
  /** The mean score of all shots of the compare. */
  mean: number;
}

/** Records a compare of a render and says which round it is; undefined when the file is no render in the record. */
export const reviewCompare = async (rt: Runtime, c: CompareInput): Promise<CompareReview | undefined> => {
  const file = await real(rt, c.file);
  const [video, referenceHash] = await Promise.all([fileHash(rt, file), fileHash(rt, c.reference)]);
  const found = await findRender(rt, video, file);
  if (!found) return undefined;
  const seq = (found.record.seq ?? 0) + 1;
  const entry: CompareEntry = {
    at: rt.now().toISOString(), video: found.render.video, picture: found.render.picture, file, reference: await real(rt, c.reference), referenceHash,
    ...(c.referenceText && c.otherText ? { referenceText: await real(rt, c.referenceText), otherText: await real(rt, c.otherText) } : {}),
    worst: c.worst.map((w) => ({ shot: w.shot, score: w.score, by: w.by, ...(w.at?.length ? { at: [...w.at] } : {}), ...(w.look ? { look: w.look } : {}) })), mean: c.mean,
  };
  const compares = [...found.record.compares, entry];
  const record: ProjectRecord = { ...found.record, compares, seq };
  await writeRecord(rt, found.file, record);
  const mine = found.render.video === video;
  const draft = mine ? found.render.draft : undefined;
  const delivery = mine ? await deliveryOf(rt, record, found.render, { compare: false }) : undefined;
  return { ...roundsOf(compares), ...(Array.isArray(draft) && draft.length ? { draft } : {}), ...(delivery ? { delivery } : {}) };
};

/** The render a file is, by its bytes only: a look counts for the picture it drew, not for a file written at that path since. */
const renderOfBytes = async (rt: Runtime, file: string): Promise<{ file: string; record: ProjectRecord; render: RenderEntry } | undefined> => {
  const abs = await real(rt, file);
  const video = await fileHash(rt, abs).catch(() => undefined);
  const found = video ? await findRender(rt, video, abs) : undefined;
  return found && found.render.video === video ? found : undefined;
};

/** Tries to add a look's states when looks run side by side: one write in each round of tries wins, so this many looks at once all count. */
const SEEN_TRIES = 8;

/** A look at frames of a render: the states it showed, and the worst shots of the last compare of that state it showed. */
interface Look { render: RenderEntry; states: readonly string[]; frames: readonly number[] }

/** The record with a look added: its states seen at seq, and the worst shots it showed marked on the last compare of the render's state. */
const withLook = (r: ProjectRecord, look: Look, seq: number): ProjectRecord => {
  const last = lastCompareOf(r.compares, look.render);
  const shown = last ? worstShown(last.worst, look.render.fps ?? 30, look.frames) : [];
  const compares = last && shown.length ? r.compares.map((c) => (c === last ? { ...c, seen: [...new Set([...(c.seen ?? []), ...shown])] } : c)) : r.compares;
  return { ...r, compares, seq, seen: withSeen(r.seen, look.states, seq) };
};

/** Whether a record holds a look: its states, and the worst shots it showed. */
const holds = (r: ProjectRecord, look: Look): boolean => {
  const last = lastCompareOf(r.compares, look.render);
  const shown = last ? worstShown(last.worst, look.render.fps ?? 30, look.frames) : [];
  return look.states.every((s) => r.seen?.[s] !== undefined) && shown.every((n) => last?.seen?.includes(n));
};

/**
 * Adds a look to a project's record. Looks run side by side (the worst shots, say) each read, add and write; a look
 * that another's write lost waits a moment (a few to some tens of milliseconds, so that the looks part) and adds itself
 * again.
 */
const markSeen = async (rt: Runtime, file: string, project: string, look: Look): Promise<ProjectRecord | undefined> => {
  for (let tries = 0; tries < SEEN_TRIES; tries++) {
    const now = await readRecord(rt, file);
    if (now?.project !== project) return undefined;
    await writeRecord(rt, file, withLook(now, look, (now.seq ?? 0) + 1)).catch(() => undefined);
    const after = await readRecord(rt, file);
    if (after && holds(after, look)) return after;
    await rt.sleep?.(5 + (parseInt(rt.randomUUID().slice(0, 2), 16) % 50));
  }
  return undefined;
};

/**
 * Records a look at a file: when it is a recorded render, the states of the shots and transitions its pictures showed
 * (frames of the render) are seen from now on, and of the person windows it showed close up at all their moments
 * (close: frames drawn cut to a window's box). Says what the render still lacks; undefined for a file no render wrote.
 */
export const recordLook = async (rt: Runtime, file: string, frames: readonly number[], close: readonly number[] = []): Promise<Delivery | undefined> => {
  const found = await renderOfBytes(rt, file);
  if (!found) return undefined;
  const states = [...new Set(unitsShowing(unitsOfEntry(found.render), frames, close).map((u) => u.state))];
  const record = (states.length ? await markSeen(rt, found.file, found.record.project, { render: found.render, states, frames }) : undefined) ?? found.record;
  return deliveryOf(rt, record, found.render, { compare: true });
};

/** What a recorded render lacks before it can be delivered (readback); undefined for a file no render wrote. */
export const deliveryFor = async (rt: Runtime, file: string): Promise<Delivery | undefined> => {
  const found = await renderOfBytes(rt, file);
  return found ? deliveryOf(rt, found.record, found.render, { compare: true }) : undefined;
};

/** The unseen shots and transitions of a recorded render with its frame rate (look --unseen); undefined for a file no render wrote. */
export const unseenOf = async (rt: Runtime, file: string): Promise<{ units: RecordedUnit[]; fps: number } | undefined> => {
  const found = await renderOfBytes(rt, file);
  const s = found ? seenState(found.record, found.render) : undefined;
  return found && s ? { units: s.unseen, fps: found.render.fps ?? 30 } : undefined;
};
