/**
 * Which pictures and clips of a project show a person of its cast (cast.json): what the generation request of the
 * file said ("cast": role ids, [] for no one), kept beside the file as <file>.cast.json by popost video materials;
 * for a file made before that receipt, the request list the inputs record names (production/inputs.json) when it is
 * still there, else the visible speaker its speech receipt names (<file>.speech.json: a clip in which someone speaks
 * on camera shows them).
 *
 * A file none of these speak of (footage the user gave, most often) is not known to show anyone. A clip of it may
 * still show someone who speaks: heardOf says so when its facts carry speech, or when it has audible sound (no model
 * hears whether that sound is a voice: sound is enough to ask). Its windows then say whether a person is seen
 * (types.ts Subject, "person"); see also the reference's on-camera speech that the fill recorded (template/facts.ts).
 */
import { isRecord } from '../../providers/base';
import type { Runtime } from '../../runtime';
import type { FootageInfo } from '../types';
import { integratedLoudness } from '../sound/pcm';

export const CAST_RECEIPT = '.cast.json';

/** Writes the cast a request named beside its file (absolute), when it is not there already as it is. */
export const writeCastReceipt = async (rt: Runtime, file: string, cast: readonly string[]): Promise<void> => {
  const text = JSON.stringify({ version: 1, cast: [...cast] }) + '\n';
  if ((await rt.fs.readText(file + CAST_RECEIPT).catch(() => '')) !== text) await rt.fs.writeFile(file + CAST_RECEIPT, text);
};

const readObject = async (rt: Runtime, file: string): Promise<Record<string, unknown> | undefined> => {
  try {
    const v: unknown = JSON.parse(await rt.fs.readText(file));
    return isRecord(v) ? v : undefined;
  } catch {
    return undefined;
  }
};

const roles = (v: unknown): string[] | undefined => (Array.isArray(v) && v.every((x) => typeof x === 'string') ? [...new Set(v as string[])] : undefined);

/** The cast of every file the request list of the inputs record names, by file as the requests write it. */
const listedCast = async (rt: Runtime, root: string): Promise<Map<string, string[]>> => {
  const inputs = await readObject(rt, rt.path.join(root, 'production', 'inputs.json'));
  const shown = isRecord(inputs?.shown) ? inputs.shown : undefined;
  const list = typeof shown?.requests === 'string' ? shown.requests : undefined;
  const out = new Map<string, string[]>();
  if (!list) return out;
  try {
    const v: unknown = JSON.parse(await rt.fs.readText(rt.path.resolve(root, list)));
    for (const r of Array.isArray(v) ? v : []) {
      const cast = isRecord(r) ? roles(r.cast) : undefined;
      if (isRecord(r) && typeof r.file === 'string' && cast) out.set(rt.path.normalize(r.file), cast);
    }
  } catch { /* the list was moved or removed: the receipts speak */ }
  return out;
};

/** The cast roles each of these files (paths in the project) shows ([] when a record says no one); a file no record speaks of is left out. root: absolute. */
export const castOf = async (rt: Runtime, root: string, files: readonly string[]): Promise<Map<string, string[]>> => {
  const listed = await listedCast(rt, root);
  const out = new Map<string, string[]>();
  for (const f of new Set(files)) {
    const full = rt.path.resolve(root, f);
    const receipt = roles((await readObject(rt, full + CAST_RECEIPT))?.cast);
    const speech = await readObject(rt, full + '.speech.json');
    const speakers = typeof speech?.speaker === 'string' ? speech.speaker.split(',').map((s) => s.trim()).filter(Boolean) : undefined;
    const cast = receipt ?? listed.get(rt.path.normalize(f)) ?? (speakers?.length ? speakers : undefined);
    if (cast) out.set(f, cast);
  }
  return out;
};

/** Integrated loudness (LUFS) at or above which a clip's sound is audible: quieter is room tone or nothing. */
export const AUDIBLE_LUFS = -50;

/**
 * Why each of these clips (paths in the project, with the facts of their material) may show someone who speaks: its
 * facts carry speech (a speech receipt or an observation), or its sound is audible, with its loudness. A clip without
 * either is left out. Measured with ffmpeg's loudness meter: a few hundredths of a second a clip.
 */
export const heardOf = async (rt: Runtime, root: string, clips: readonly { file: string; facts?: FootageInfo }[]): Promise<Map<string, string>> => {
  const out = new Map<string, string>();
  for (const { file, facts } of clips) {
    if (out.has(file) || (facts && 'error' in facts)) continue;
    if (facts?.speech?.length) { out.set(file, 'its speech receipt says words are spoken in it'); continue; }
    if (facts && !facts.hasAudio) continue;
    const lufs = await integratedLoudness(rt, rt.path.resolve(root, file)).catch(() => undefined);
    if (lufs !== undefined && lufs >= AUDIBLE_LUFS) out.set(file, 'the clip has sound (' + lufs + ' LUFS), which may be someone speaking');
  }
  return out;
};
