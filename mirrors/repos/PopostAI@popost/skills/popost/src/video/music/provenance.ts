/**
 * Where a video's sound comes from, on record. A fill's "sound" is one of three things: a file the user gave, taken into
 * the project by `popost video music own` (which writes <file>.sound.json: the user's words that gave it, and the
 * file's hash), the music `popost video music make` wrote (<file>.music.json, music/hosted.ts), or the reference's own
 * soundtrack kept as agreed, `popost video replication sound` (<file>.replication-sound.json, verified against the
 * reference; never a soundtrack with spoken words). Anything else has no record and is refused where a sound enters a
 * project: a narration put together with other tools, a track mixed by hand, the sound cut out of the reference by hand. The music plan agreed with the user (music-plan.json in the project) says
 * before any clip is made whether the video gets a music track of its own.
 */
import { sha256 } from '../../core/util';
import type { Runtime } from '../../runtime';
import { error } from '../project/check-common';
import type { Problem } from '../types';
import { replicationSoundSource, REFERENCE_SOUND_RECEIPT } from '../replication/audio-provenance';
import type { MusicBreak } from '../sound/breaks';
import { isClipMusicBasis, type ClipMusicBasis } from '../sound/modes';

export const MUSIC_PLAN_FILE = 'music-plan.json';
/**
 * A recorded exception to "clips carry no music" (video-sound.md, R4): which exception, the clip it is for (a path in
 * the project, or "all" for the whole video), and what it rests on, in the words of the reference reading or of the
 * user. It is shown to the user with the plan and its price (music plan, materials).
 */
export interface ClipMusicException { basis: ClipMusicBasis; clip: string; why: string }
/**
 * generated: one track made for the whole video; own: the user's file; reference: the reference's own music, its
 * soundtrack kept as it is (popost video replication sound); none: no music. style: the agreed style of a
 * generated track. asked: the user's words, always there with generated (their request for it), and where none departs
 * from the reading (R5). clipMusic: the recorded
 * exceptions under which clips carry music. unavailable: why a planned bed could not be generated (no account, the
 * generator off): said with the plan and in the notes of materials. silentEnd: the video ends without music on purpose
 * (the words of the reading or of the user): the check that the music lasts to the end is then not made. breaks: the
 * reference's music breaks the bed follows (sound/breaks.ts; seconds of the reference), recorded from the reading with
 * a bed; breaksOff: the bed plays straight through them (music plan --breaks none).
 */
export interface MusicPlan { version: 1; music: 'generated' | 'own' | 'reference' | 'none'; style?: string; basis?: string; asked?: string; clipMusic?: ClipMusicException[]; unavailable?: string; silentEnd?: string; breaks?: MusicBreak[]; breaksOff?: true }

const text = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() ? v.trim() : undefined);

const exceptionOf = (c: unknown): ClipMusicException[] => {
  const r = c as { basis?: unknown; clip?: unknown; why?: unknown } | null;
  const why = text(r?.why);
  return r && isClipMusicBasis(r.basis) && why ? [{ basis: r.basis, clip: text(r.clip) ?? 'all', why }] : [];
};

const breakOf = (b: unknown): MusicBreak[] => {
  const r = b as Partial<MusicBreak> | null;
  const time = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
  return r && time(r.from) && time(r.to) && r.to > r.from ? [{ from: r.from, to: r.to, kind: r.kind === 'dip' ? 'dip' : 'silence', depthDb: typeof r.depthDb === 'number' ? r.depthDb : 0 }] : [];
};

/** The breaks a plan records and whether it turns them off. */
const breaksPart = (raw: Partial<MusicPlan>): Pick<MusicPlan, 'breaks' | 'breaksOff'> => {
  if (raw.breaksOff === true) return { breaksOff: true };
  const breaks = (Array.isArray(raw.breaks) ? raw.breaks : []).flatMap(breakOf);
  return breaks.length ? { breaks } : {};
};

export const readMusicPlan = async (rt: Runtime, project: string): Promise<MusicPlan | undefined> => {
  const raw = await rt.fs.readText(rt.path.join(project, MUSIC_PLAN_FILE)).then((t) => JSON.parse(t) as Partial<MusicPlan>, () => undefined);
  if (!raw || !(raw.music === 'generated' || raw.music === 'own' || raw.music === 'reference' || raw.music === 'none')) return undefined;
  const clipMusic = (Array.isArray(raw.clipMusic) ? raw.clipMusic : []).flatMap(exceptionOf);
  const [style, basis, asked, unavailable, silentEnd] = [text(raw.style), text(raw.basis), text(raw.asked), text(raw.unavailable), text(raw.silentEnd)];
  return {
    version: 1, music: raw.music, ...(style ? { style } : {}), ...(basis ? { basis } : {}), ...(asked ? { asked } : {}), ...(clipMusic.length ? { clipMusic } : {}), ...(unavailable ? { unavailable } : {}), ...(silentEnd ? { silentEnd } : {}),
    ...(raw.music === 'generated' || raw.music === 'own' ? breaksPart(raw) : {}),
  };
};

/**
 * The music breaks a fill gives its bed: the ones the project's music plan records; none when it turns them off or has
 * no music; the reading's (reading: the template's facts) when no plan records any.
 */
export const breaksToFollow = async (rt: Runtime, project: string, reading: readonly MusicBreak[] | undefined): Promise<MusicBreak[]> => {
  const plan = await readMusicPlan(rt, project);
  if (plan?.breaksOff || plan?.music === 'none' || plan?.music === 'reference') return [];
  return plan?.breaks ?? [...(reading ?? [])];
};

/** The exceptions a project records for music inside its clips. */
export const clipMusicExceptions = async (rt: Runtime, project: string): Promise<ClipMusicException[]> => (await readMusicPlan(rt, project))?.clipMusic ?? [];

export const writeMusicPlan = async (rt: Runtime, project: string, plan: MusicPlan): Promise<void> => {
  await rt.fs.mkdir(project);
  await rt.fs.writeFile(rt.path.join(project, MUSIC_PLAN_FILE), JSON.stringify(plan, null, 2) + '\n');
};

const USER_RECEIPT = '.sound.json';
const MUSIC_RECEIPT = '.music.json';
/** A video is not a sound file: the sound of a reference or of another video is never taken as a video's music. */
const VIDEO_FILES = ['.mp4', '.mov', '.webm', '.mkv', '.avi', '.m4v'];

export interface UserSound { version: 1; source: 'user'; given: string; from: string; audioSha256: string; generated?: true }

/** Takes a sound file the user gave into the project, with the record that says so. given: the user's words that gave it. */
export const ownSound = async (rt: Runtime, o: { file: string; out: string; given: string }): Promise<UserSound> => {
  if (!o.given.trim()) throw new Error('--given quotes the user\'s words that gave this file (their message, or what they called it).');
  if (VIDEO_FILES.includes(rt.path.extname(o.file).toLowerCase())) throw new Error(rt.path.basename(o.file) + ' is a video, not a sound file. The sound of a reference or of another video is never taken as this video\'s sound: use a sound file the user gave, generated music (popost video music make), or none.');
  if (await rt.fs.stat(o.file + '.voice.json')) throw new Error(rt.path.basename(o.file) + ' is speech made by a voice tool, not a sound file of the user\'s. A voice-over is the fill\'s "voice", spoken by template fill --speak.');
  const bytes = await rt.fs.readFile(o.file);
  const prior = await rt.fs.readText(o.file + USER_RECEIPT).then(t => JSON.parse(t) as { generated?: boolean }, () => undefined);
  const generated = !!await rt.fs.stat(o.file + MUSIC_RECEIPT) || prior?.generated === true;
  const receipt: UserSound = { ...(generated ? { generated: true as const } : {}), version: 1, source: 'user', given: o.given.trim(), from: rt.path.basename(o.file), audioSha256: sha256(bytes) };
  await rt.fs.mkdir(rt.path.dirname(o.out));
  if (rt.path.resolve(o.file) !== rt.path.resolve(o.out)) await rt.fs.writeFile(o.out, bytes);
  await rt.fs.writeFile(o.out + USER_RECEIPT, JSON.stringify(receipt, null, 2) + '\n');
  return receipt;
};

/** Where a sound file of a project comes from by its record, or undefined when it has none (or the file changed since). */
export const soundSource = async (rt: Runtime, file: string, project?: string): Promise<'user' | 'generated' | 'reference' | undefined> => {
  const hash = await rt.fs.readFile(file).then(sha256, () => undefined);
  if (hash === undefined) return undefined;
  const read = (ext: string): Promise<{ audioSha256?: unknown } | undefined> => rt.fs.readText(file + ext).then((t) => JSON.parse(t) as { audioSha256?: unknown }, () => undefined);
  if ((await read(MUSIC_RECEIPT))?.audioSha256 === hash) return 'generated';
  if ((await read(USER_RECEIPT))?.audioSha256 === hash) return 'user';
  const strict = project && await replicationSoundSource(rt, project, rt.path.relative(project, file));
  if (strict === 'reference' || strict === 'reference-stem') return 'reference';
  return undefined;
};

/** The length of generated music as `music make` measured the file it wrote (its receipt's fileSeconds), when the receipt is that file's. */
export const recordedMusicSeconds = async (rt: Runtime, file: string): Promise<number | undefined> => {
  const receipt = await rt.fs.readText(file + MUSIC_RECEIPT).then((t) => JSON.parse(t) as { fileSeconds?: unknown; audioSha256?: unknown } | null, () => undefined);
  const seconds = receipt?.fileSeconds;
  if (typeof seconds !== 'number' || !(seconds > 0) || typeof receipt?.audioSha256 !== 'string') return undefined;
  return (await rt.fs.readFile(file).then(sha256, () => undefined)) === receipt.audioSha256 ? seconds : undefined;
};

/**
 * The record beside a sound effect's file (<file>.sfx.json), written by the command that brought the effect into the
 * project: where it came from (source, e.g. "catalogue" with the catalogue id) and the file's hash. An audio track of
 * role "sfx" plays only a file with such a record in a project made from a reference (project/check-sound.ts).
 */
export const EFFECT_RECEIPT = '.sfx.json';
export interface EffectRecord { version: 1; source: string; id?: string; audioSha256: string }

export const writeEffectRecord = async (rt: Runtime, file: string, r: { source: string; id?: string }): Promise<EffectRecord> => {
  const record: EffectRecord = { version: 1, source: r.source, ...(r.id ? { id: r.id } : {}), audioSha256: sha256(await rt.fs.readFile(file)) };
  await rt.fs.writeFile(file + EFFECT_RECEIPT, JSON.stringify(record, null, 2) + '\n');
  return record;
};

/** Whether an effect's file has its record, and is the file the record was written for. */
export const effectRecorded = async (rt: Runtime, file: string): Promise<boolean> => {
  const record = await rt.fs.readText(file + EFFECT_RECEIPT).then((t) => JSON.parse(t) as Partial<EffectRecord> | null, () => undefined);
  if (!record || typeof record.source !== 'string' || !record.source) return false;
  return record.audioSha256 === (await rt.fs.readFile(file).then(sha256, () => undefined));
};

export const SOUND_FIX =
  'Remove it. A video\'s sound is a file the user gave (take it in with: popost video music own --file <their file> --out <project>/assets/<name> --given "<their words that gave it>") '
  + 'or generated music the user agreed to (popost video music make). Never put a narration together with other tools, never mix a track by hand, and never take the sound out of the reference: '
  + 'a voice-over is the fill\'s "voice" (template fill --speak), and only when the reference has narration or the user asked for one. '
  + 'An explicitly approved strict reference soundtrack uses video replication sound, which verifies the actual source and decoded audio instead of calling it a user upload.';

/** A sound a fill or a project names that has no record of where it came from. at: the place to report; file: its path in dir. */
export const soundProblems = async (rt: Runtime, dir: string, file: string, at: string): Promise<Problem[]> => {
  const full = rt.path.resolve(dir, file);
  // A missing file is the file check's to report.
  if (!(await rt.fs.stat(full)) || (await soundSource(rt, full, dir))) return [];
  return [error(at, '"' + file + '" has no record of where it came from (no ' + rt.path.basename(file) + USER_RECEIPT + ' of a file the user gave, no ' + rt.path.basename(file) + MUSIC_RECEIPT + ' of generated music, or the file changed after its record was written).', SOUND_FIX)];
};

/** Whether the video gets a music track of its own: the plan says generated or own, or a recorded sound is already in assets/. */
export const hasMusicTrack = async (rt: Runtime, project: string): Promise<boolean> => {
  const assets = rt.path.join(project, 'assets');
  const names = (await rt.fs.stat(assets))?.isDirectory ? await rt.fs.readdir(assets) : [];
  for (const name of names.filter(n => n.endsWith(REFERENCE_SOUND_RECEIPT))) {
    const file = rt.path.join(assets, name.slice(0, -REFERENCE_SOUND_RECEIPT.length));
    if (await soundSource(rt, file, project) === 'reference') return true;
  }
  const plan = await readMusicPlan(rt, project);
  if (plan) return plan.music !== 'none';
  return names.some((n) => n.endsWith(MUSIC_RECEIPT) || n.endsWith(USER_RECEIPT));
};
