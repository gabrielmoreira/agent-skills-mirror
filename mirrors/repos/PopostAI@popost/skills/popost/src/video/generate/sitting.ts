/**
 * Sittings: the clips of a list that, in the story the video tells, were filmed in one sitting, so that viewers expect
 * the look of their people and their place to stay as it was. One thing is held by the program and cannot be turned
 * off: a role is the same person in every clip (its identity picture goes with each, cast.ts). Look and place are the
 * agent's decision, declared on the requests and never guessed here:
 *
 *   "sitting": { "id": "studio", "shares": "<what the clips share, in plain words>", "picture": "assets/looks/studio.png" }
 *   "sitting": { "id": "studio", "shares": "...", "frame": { "clip": "assets/a1.mp4", "at": 4.2 } }
 *   "sitting": { "id": "studio" }                     (the other clips of that sitting)
 *   "sitting": { "apart": "<why these clips were not filmed in one sitting>" }
 *
 * "shares" and the picture are written once per sitting (on any of its requests, or repeated as they are). The
 * picture is a look picture of the project, or a frame of one of the sitting's clips: that clip is made first and the
 * others take the frame (at "at" seconds, else its middle). Every other clip of the sitting gets the picture as a
 * reference, before the cast's pictures, with a sentence built from "shares" (sittingSentence). The first clip of a
 * sitting (its lead) is made before the rest, and the rest wait one command after it came in, so that it can be looked
 * at before they are paid for. A role in two or more clips of a list with no sitting and no "apart" is refused before
 * anything is paid (silenceProblems). The sittings of a project are recorded in production/sittings.json for the
 * review of their clips side by side (sitting-review.ts).
 */
import { readJson, writeJson } from '../../core/util';
import { isRecord } from '../../providers/base';
import type { Runtime } from '../../runtime';
import { extractFrame } from '../media/decode';
import { probe } from '../media/ffmpeg';
import { error } from '../project/check-common';
import { pl } from '../prompt-lang';
import type { Problem } from '../types';

export interface SittingFrame { clip: string; at?: number }

/** What a request says of its sitting. */
export interface SittingDeclaration { id?: string; shares?: string; picture?: string; frame?: SittingFrame; apart?: string }

/** A sitting as the list declares it: what its clips share, the picture that carries it, its files in list order. */
export interface Sitting { id: string; shares: string; picture?: string; frame?: SittingFrame; files: string[] }

/** The fields of a request this module reads; anything may be malformed before checkRequests has run. */
interface Listed { file?: unknown; cast?: unknown; sitting?: unknown; firstFrame?: unknown; lastFrame?: unknown; continues?: unknown }

export const SITTINGS_FILE = 'production/sittings.json';
const ID = /^[A-Za-z0-9_-]{1,40}$/;
const KEYS = ['id', 'shares', 'picture', 'frame', 'apart'];
/** "shares" goes into every prompt of the sitting: a sentence or two, not a script. */
export const SHARES_MAX = 400;
const VIDEO = /\.(mp4|mov|webm)$/i;
const PICTURE = /\.(png|jpe?g|webp)$/i;
const EXAMPLE = '"sitting": { "id": "studio", "shares": "<the look of each person and the place, in plain words>", "picture": "assets/looks/studio.png" }';

/** A request made from frames (it starts from a picture): it takes no reference pictures. */
export const madeFromFrames = (r: Listed): boolean => r.firstFrame !== undefined || r.lastFrame !== undefined || r.continues !== undefined;
const declared = (r: unknown): SittingDeclaration | undefined => (isRecord(r) && isRecord(r.sitting) ? (r.sitting as SittingDeclaration) : undefined);

/** The sitting a request belongs to, by id; undefined for none, for "apart" and for a malformed declaration. */
export const sittingIdOf = (r: unknown): string | undefined => {
  const d = declared(r);
  return d?.apart === undefined && typeof d?.id === 'string' && ID.test(d.id) ? d.id : undefined;
};

const oneLine = (s: string): string => s.replace(/\s+/g, ' ').trim();

/** The files of the project a request's declaration names: its picture, or the clip its frame comes from. */
export const sittingPaths = (r: unknown): string[] => {
  const s = declared(r);
  return [s?.picture, isRecord(s?.frame) ? s.frame.clip : undefined].filter((p): p is string => typeof p === 'string');
};

/** The sittings of a list by id, read leniently: the first "shares" and picture or frame written for each, and its files. */
export const sittingsOf = (requests: unknown): Map<string, Sitting> => {
  const out = new Map<string, Sitting>();
  for (const r of Array.isArray(requests) ? requests : []) {
    const id = sittingIdOf(r);
    const s = declared(r);
    if (!id || !s || !isRecord(r) || typeof r.file !== 'string') continue;
    const was = out.get(id) ?? { id, shares: '', files: [] };
    const frame = isRecord(s.frame) && typeof s.frame.clip === 'string' ? { clip: s.frame.clip, ...(typeof s.frame.at === 'number' ? { at: s.frame.at } : {}) } : undefined;
    out.set(id, {
      ...was, files: [...was.files, r.file],
      shares: was.shares || (typeof s.shares === 'string' ? oneLine(s.shares) : ''),
      ...(!was.picture && !was.frame && typeof s.picture === 'string' ? { picture: s.picture } : {}),
      ...(!was.picture && !was.frame && !(typeof s.picture === 'string') && frame ? { frame } : {}),
    });
  }
  return out;
};

/**
 * The clip a sitting makes first: the clip its frame is taken from, else its first file in the list. undefined when the
 * frame comes from a clip outside the list (it is there already, nothing waits).
 */
export const leadOf = (s: Sitting): string | undefined => (s.frame ? (s.files.includes(s.frame.clip) ? s.frame.clip : undefined) : s.files[0]);

/** What is wrong with one request's declaration. found: referenced files that exist; clips: the list's clips by file. */
const declarationProblems = (r: Listed, at: string, found: ReadonlySet<string>, clips: ReadonlySet<string>): Problem[] => {
  const s = r.sitting;
  if (!isRecord(s)) return [error(at, '"sitting" is an object; it is ' + JSON.stringify(s) + '.', 'Write ' + EXAMPLE + ' on one clip of the sitting and "sitting": { "id": "studio" } on its others, or "sitting": { "apart": "<why>" }.')];
  const out: Problem[] = [];
  const unknown = Object.keys(s).filter((k) => !KEYS.includes(k));
  if (unknown.length) out.push(error(at, '"sitting" has no field ' + unknown.map((k) => JSON.stringify(k)).join(', ') + '.', 'Use "id", "shares", "picture" or "frame", or "apart" alone.', KEYS));
  if (s.apart !== undefined) {
    if (typeof s.apart !== 'string' || !s.apart.trim()) out.push(error(at + '.apart', '"apart" says, in words, why these clips were not filmed in one sitting; it is ' + JSON.stringify(s.apart) + '.', 'Write "apart": "<why>", or declare the sitting.'));
    if (Object.keys(s).some((k) => k !== 'apart')) out.push(error(at, 'A clip either belongs to a sitting ("id") or says why there is none ("apart"), not both.', 'Keep one of them.'));
    return out;
  }
  if (typeof s.id !== 'string' || !ID.test(s.id)) return [...out, error(at + '.id', '"id" names the sitting: letters, digits, "-" or "_", at most 40; it is ' + JSON.stringify(s.id) + '.', 'Write "id": "studio" on every clip filmed in that sitting.')];
  if (madeFromFrames(r)) out.push(error(at, 'A clip made from frames ("firstFrame", "lastFrame", "continues") takes no reference pictures: it keeps what the frame it starts from shows, and a sitting\'s picture cannot go with it.', 'Remove "sitting" from this request; the clip it starts from carries the look and the place.'));
  if (s.shares !== undefined && (typeof s.shares !== 'string' || !s.shares.trim() || s.shares.length > SHARES_MAX)) out.push(error(at + '.shares', '"shares" says in plain words what the clips of the sitting share (the look of each person, the place), in at most ' + SHARES_MAX + ' characters; it is ' + (typeof s.shares === 'string' ? s.shares.length + ' characters' : JSON.stringify(s.shares)) + '.', 'Write one or two sentences; the pose, the action and the words stay in each clip\'s prompt.'));
  if (s.picture !== undefined && s.frame !== undefined) out.push(error(at, 'A sitting is carried by one picture: "picture" or "frame", not both.', 'Keep one.'));
  if (s.picture !== undefined && (typeof s.picture !== 'string' || !PICTURE.test(s.picture) || !found.has(s.picture))) out.push(error(at + '.picture', '"picture" is a picture of the project (.png, .jpg or .webp) that exists; ' + JSON.stringify(s.picture) + ' is not.', 'Make the look picture, look at it, put it into the project and write its path; or use "frame".'));
  if (s.frame !== undefined) {
    const f = s.frame;
    if (!isRecord(f) || typeof f.clip !== 'string' || !VIDEO.test(f.clip) || !(clips.has(f.clip) || found.has(f.clip))) out.push(error(at + '.frame', '"frame" is { "clip": <a clip of this sitting in the list, or a clip already in the project>, "at"?: <seconds> }; it is ' + JSON.stringify(f) + '.', 'Write "frame": { "clip": "assets/<a clip of this sitting>.mp4" }.'));
    else if (f.at !== undefined && !(typeof f.at === 'number' && Number.isFinite(f.at) && f.at >= 0)) out.push(error(at + '.frame.at', '"at" is the second of the clip the frame is taken at; it is ' + JSON.stringify(f.at) + '.', 'Write seconds from 0, or leave "at" out for the middle of the clip.'));
  }
  return out;
};

/** What is wrong with the sittings of a whole list: one "shares" and one picture per sitting, and a frame from one of its clips. */
const listProblems = (requests: readonly Listed[], clips: ReadonlySet<string>): Problem[] => {
  const out: Problem[] = [];
  const at = new Map<string, number[]>();
  requests.forEach((r, i) => { const id = sittingIdOf(r); if (id) at.set(id, [...(at.get(id) ?? []), i]); });
  for (const [id, where] of at) {
    const decl = where.map((i) => declared(requests[i]) as SittingDeclaration);
    const first = '[' + where[0] + '].sitting';
    const shares = [...new Set(decl.flatMap((d) => (typeof d.shares === 'string' && d.shares.trim() ? [oneLine(d.shares)] : [])))];
    if (!shares.length) out.push(error(first + '.shares', 'Sitting "' + id + '" does not say what its clips share.', 'Write "shares" once for the sitting: the look of each person and the place, as the clips must keep them (' + EXAMPLE + ').'));
    if (shares.length > 1) out.push(error(first + '.shares', 'Sitting "' + id + '" says two different things it shares.', 'Write "shares" once, or the same text on every clip.'));
    const refs = [...new Set(decl.flatMap((d) => (d.picture !== undefined ? ['picture:' + JSON.stringify(d.picture)] : d.frame !== undefined ? ['frame:' + JSON.stringify(d.frame)] : [])))];
    if (!refs.length) out.push(error(first, 'Sitting "' + id + '" names no picture that carries what its clips share: words alone do not hold a look.', 'Add "picture": a look picture you made and looked at (preferred), or "frame": { "clip": "<one of its clips>" } to take a frame of that clip once it is made.'));
    if (refs.length > 1) out.push(error(first, 'Sitting "' + id + '" names more than one picture.', 'Write one "picture" or one "frame" for the sitting.'));
    const files = where.map((i) => requests[i]?.file);
    const frame = decl.find((d) => isRecord(d.frame))?.frame;
    if (frame && typeof frame.clip === 'string' && clips.has(frame.clip) && !files.includes(frame.clip)) out.push(error(first + '.frame', 'The frame of sitting "' + id + '" comes from ' + frame.clip + ', which is not one of its clips: a clip of one sitting never takes another sitting\'s picture.', 'Name a clip of this sitting, or give that clip "sitting": { "id": "' + id + '" }.'));
    if (frame && files.length === 1 && files[0] === frame.clip) out.push(error(first + '.frame', 'Sitting "' + id + '" has one clip, and its frame would go to no other clip.', 'Give it a "picture", or leave the sitting out.'));
  }
  return out;
};

/** What is wrong with the sittings of a list: each declaration, then each sitting as a whole. */
export const sittingProblems = (requests: readonly unknown[], found: ReadonlySet<string>, clips: ReadonlySet<string>): Problem[] => {
  const listed = requests.map((r) => (isRecord(r) ? (r as Listed) : {}));
  return [...listed.flatMap((r, i) => (r.sitting === undefined ? [] : declarationProblems(r, '[' + i + '].sitting', found, clips))), ...listProblems(listed, clips)];
};

/**
 * The guard against silence: a role in two or more clips of the list, at least one of them still to make, and none of
 * them says a sitting or why there is none. The identity picture keeps only the face; the look and the place would
 * follow each prompt's words, which models do not hold to. Clips made from frames carry the look of their frame, and
 * pictures (a look picture of the role, made before its clips) are not counted. exists: the files of the list that are
 * there already.
 */
export const silenceProblems = (requests: readonly unknown[], exists: ReadonlySet<string>): Problem[] => {
  const byRole = new Map<string, number[]>();
  requests.forEach((r, i) => {
    if (!isRecord(r) || typeof r.file !== 'string' || !VIDEO.test(r.file) || !Array.isArray(r.cast) || madeFromFrames(r)) return;
    for (const id of new Set(r.cast)) if (typeof id === 'string' && id) byRole.set(id, [...(byRole.get(id) ?? []), i]);
  });
  return [...byRole].flatMap(([role, where]) => {
    const files = where.map((i) => (requests[i] as Listed).file as string);
    if (where.length < 2 || files.every((f) => exists.has(f)) || where.some((i) => declared(requests[i]) !== undefined)) return [];
    return [error('[' + where[0] + '].sitting', '"' + role + '" is in ' + where.length + ' clips of this list (' + files.join(', ') + ') and none of them says which were filmed in one sitting. The identity picture keeps the face only: the clothes, what the person wears or holds and the place would follow each prompt\'s words, and a model does not hold to words from clip to clip.',
      'Ask of these clips: would they have been filmed in one sitting? Give those that would one sitting: ' + EXAMPLE + ' on one of them (or "frame": { "clip": "<one of them>" } instead of "picture"), and "sitting": { "id": "studio" } on the others. A clip filmed apart gets a sitting of its own, or none. When none of them were filmed together, say why on one of them: "sitting": { "apart": "<why>" }. Clips that exist already are kept as they are (video-performers.md, "Look and place: one sitting").')];
  });
};

/**
 * The sentence that points a clip at its sitting's picture @image<n>. It takes what "shares" names, as the picture
 * shows it, and leaves pose, action, framing and words to the clip's own description: a reference picture otherwise
 * pulls every clip towards its own pose and framing. cast: the clip has identity pictures, which keep the faces.
 */
export const sittingSentence = (n: number, shares: string, cast: boolean, product = false): string => {
  const what = oneLine(shares).replace(/[.。]+$/, '');
  const img = '@image' + n;
  return pl(
    img + ' shows the sitting this clip was filmed in: ' + what + '. Take what is named there (how each person looks, the place) from ' + img + ' as it shows it' + (cast ? ', even where the cast pictures show other clothes or hair; the faces stay those of the cast pictures' : '') + '. The pose, the action, the framing and the words follow this clip\'s own description, not ' + img + ', and nothing else is taken from it.' + (product ? ' The product follows its own pictures named above, not ' + img + '.' : ''),
    img + ' 是本片段所属的同一场拍摄：' + what + '。其中提到的内容（每个人的造型、场所）按 ' + img + ' 中的样子保持' + (cast ? '，出镜人物图中的服装或发型不同时也以 ' + img + ' 为准；人物的脸以出镜人物图为准' : '') + '。姿势、动作、景别和台词按本片段自己的描述，不按 ' + img + '，图中的其他内容不要添加。' + (product ? '商品以上面指明的商品图片为准，不以 ' + img + ' 为准。' : ''),
  );
};

/** Where the frame of a sitting is kept, beside the clip it is taken from: "assets/a1.mp4" -> "assets/a1.sitting-studio.png". */
export const sittingFrameFile = (s: Sitting & { frame: SittingFrame }): string => s.frame.clip.replace(/\.[^./\\]+$/, '') + '.sitting-' + s.id + '.png';

/**
 * Takes the frame of a sitting from its clip, at its "at" or the middle, as a picture beside the clip. Taken again on
 * every call: a clip made again, or another "at", never leaves a stale picture behind. Returns its path in the project.
 */
export const takeSittingFrame = async (rt: Runtime, dir: string, s: Sitting & { frame: SittingFrame }): Promise<string> => {
  const from = rt.path.resolve(dir, s.frame.clip);
  const p = await probe(rt, from);
  const fps = p.fps > 0 ? p.fps : 30;
  const index = s.frame.at === undefined ? Math.floor(p.frames / 2) : Math.round(s.frame.at * fps);
  if (index >= p.frames) throw new Error('The frame of sitting "' + s.id + '" at ' + s.frame.at + ' s lies past the end of ' + s.frame.clip + ' (' + (p.frames / fps).toFixed(2) + ' s). Nothing was sent.');
  const file = sittingFrameFile(s);
  await extractFrame(rt, from, index, rt.path.resolve(dir, file));
  return file;
};

/** The sittings of a project and the reasons recorded for clips filmed apart: production/sittings.json. */
export interface SittingsRecord { version: 1; sittings: Record<string, Omit<Sitting, 'id'>>; apart?: { files: string[]; why: string }[] }

export const readSittings = async (rt: Runtime, dir: string): Promise<SittingsRecord> => {
  const data = await readJson<unknown>(rt, rt.path.join(dir, SITTINGS_FILE)).catch(() => undefined);
  return isRecord(data) && isRecord(data.sittings) ? { version: 1, sittings: data.sittings as SittingsRecord['sittings'], ...(Array.isArray(data.apart) ? { apart: data.apart as NonNullable<SittingsRecord['apart']> } : {}) } : { version: 1, sittings: {} };
};

/**
 * Records the sittings a list declares (and its "apart" reasons) into the project's record: a sitting takes what this
 * list says of it, with the files it had before; a file declared into a sitting leaves any other. Nothing is written
 * for a list that declares nothing.
 */
export const recordSittings = async (rt: Runtime, dir: string, requests: readonly unknown[]): Promise<void> => {
  const now = sittingsOf(requests);
  const apart = requests.flatMap((r) => { const why = declared(r)?.apart; return typeof why === 'string' && why.trim() && isRecord(r) && typeof r.file === 'string' ? [{ file: r.file, why: oneLine(why) }] : []; });
  if (!now.size && !apart.length) return;
  const was = await readSittings(rt, dir);
  const moved = new Set([...now.values()].flatMap((s) => s.files));
  const kept = Object.fromEntries(Object.entries(was.sittings).filter(([id]) => !now.has(id)).map(([id, s]) => [id, { ...s, files: (s.files ?? []).filter((f) => !moved.has(f)) }]));
  const merged = Object.fromEntries([...now.values()].map(({ id, ...s }) => [id, { ...s, files: [...new Set([...(was.sittings[id]?.files ?? []).filter((f) => !moved.has(f) || s.files.includes(f)), ...s.files])] }]));
  const whys = [...new Set(apart.map((a) => a.why))].map((why) => ({ files: apart.filter((a) => a.why === why).map((a) => a.file), why }));
  const old = (was.apart ?? []).filter((a) => !a.files.some((f) => moved.has(f) || apart.some((x) => x.file === f)));
  await rt.fs.mkdir(rt.path.join(dir, 'production'));
  await writeJson(rt, rt.path.join(dir, SITTINGS_FILE), { version: 1, sittings: { ...kept, ...merged }, ...(old.length || whys.length ? { apart: [...old, ...whys] } : {}) } satisfies SittingsRecord);
};

/** What a clip held after its sitting's first clip came in says, and what the agent looks at before the next run. */
export const heldNext = (held: readonly { file: string; waitsFor?: string; sitting?: string; look?: string }[]): string => {
  const leads = [...new Map(held.map((h) => [h.waitsFor ?? '', h])).values()];
  const frames = leads.some((h) => h.look);
  return 'The first clip of ' + (leads.length === 1 ? 'a sitting' : 'these sittings') + ' came in, and the other clips of ' + (leads.length === 1 ? 'it were' : 'them were') + ' not sent: ' + leads.map((h) => h.waitsFor + ' (sitting "' + h.sitting + '"' + (h.look ? '; the frame the others get: ' + h.look : '') + ')').join(', ') + '. Look at it now (popost video look <the clip> --at <its opening, middle and end> --out <dir>, then open the pictures): does it show what the sitting shares, as its picture does' + (frames ? ', and is the frame sharp, with open eyes' : '') + '? If so, run the same command again: the other clips are sent then. If not, change the look picture, "shares"' + (frames ? ', the frame\'s "at"' : '') + ' or the prompt first (the clip already made stays; making it again is a repair).';
};
