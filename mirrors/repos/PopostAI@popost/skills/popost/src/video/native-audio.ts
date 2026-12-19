/** Audio ownership follows generated clips, not reference speech roles or project-wide narration requests. */
import type { Runtime } from '../runtime';
import { sha256 } from '../core/util';
import type { RetargetPlan } from './retarget/index';
import type { Project } from './types';

const POLICY = 'production/native-audio.json';
const video = (file: string): boolean => /\.(mp4|mov|webm|mkv|m4v)$/i.test(file);
const read = async (rt: Runtime, file: string): Promise<unknown> => {
  const text = await rt.fs.readText(file).catch(() => undefined);
  return text === undefined ? undefined : JSON.parse(text) as unknown;
};
const planned = async (rt: Runtime, dir: string): Promise<string[]> => {
  const raw = await read(rt, rt.path.join(dir, POLICY)) as { version?: number; files?: string[] } | undefined;
  if (!raw) return [];
  if (raw.version !== 1 || !Array.isArray(raw.files) || raw.files.some(f => typeof f !== 'string')) throw new Error('Invalid native audio policy; restore its generated clip list.');
  return raw.files;
};

/** The generated clips of a project, in the order they were first asked for (made or still being made). */
export const generatedClipFiles = (rt: Runtime, dir: string): Promise<string[]> => planned(rt, dir);

/** Persist generation intent before submission, including pending jobs that have no material receipt yet. */
export const recordNativeClips = async (rt: Runtime, dir: string, files: readonly string[]): Promise<void> => {
  const clips = files.filter(video);
  if (!clips.length) return;
  await rt.fs.writeFile(rt.path.join(dir, POLICY), JSON.stringify({ version: 1, files: [...new Set([...await planned(rt, dir), ...clips])] }, null, 2) + '\n');
};

export const generatedClip = async (rt: Runtime, dir: string, file: string): Promise<boolean> => {
  if (!video(file)) return false;
  const full = rt.path.resolve(dir, file);
  if ((await planned(rt, dir)).some(f => rt.path.resolve(dir, f) === full)) return true;
  for (const ext of ['.material.json', '.generation.json', '.speech.json']) if (await rt.fs.stat(full + ext)) return true;
  return false;
};

/** The generated clips of each shot of a fill (its footage, its clip items, the beds over it), by shot index. */
const nativeClips = async (rt: Runtime, dir: string, fill: RetargetPlan): Promise<Map<number, string[]>> => {
  const out = new Map<number, string[]>();
  const add = (i: number, file: string): void => { if (!out.get(i)?.includes(file)) out.set(i, [...(out.get(i) ?? []), file]); };
  for (const [i, shot] of fill.shots.entries()) {
    const files = [...('footage' in shot ? [shot.footage] : []), ...(shot.items ?? []).flatMap(item => 'video' in item ? [item.video] : [])];
    for (const file of files) if (await generatedClip(rt, dir, file)) add(i, file);
  }
  for (const bed of fill.beds ?? []) if (await generatedClip(rt, dir, bed.footage)) for (let i = bed.shots[0] - 1; i < bed.shots[1]; i++) add(i, bed.footage);
  return out;
};

/** Unique paths (as written in the fill) of all generated video clips used in a fill. */
export const nativeClipFiles = async (rt: Runtime, dir: string, fill: RetargetPlan): Promise<string[]> =>
  [...new Set([...(await nativeClips(rt, dir, fill)).values()].flat())];

/** The generated parts of a fill. Non-generated shots retain their existing narration workflow. */
export const nativeShots = async (rt: Runtime, dir: string, fill: RetargetPlan): Promise<Set<number>> => new Set((await nativeClips(rt, dir, fill)).keys());

/** Whether a clip is explicitly muted (audio: false) on shot k with no bed sounding it there. */
const clipMutedOnShot = (fill: RetargetPlan, k: number, file: string): boolean => {
  if ((fill.beds ?? []).some(b => b.footage === file && k >= b.shots[0] - 1 && k <= b.shots[1] - 1)) return false;
  const shot = fill.shots[k];
  if (!shot) return false;
  const uses: (false | number | undefined)[] = [
    ...('footage' in shot && shot.footage === file ? [shot.audio] : []),
    ...(shot.items ?? []).flatMap(item => 'video' in item && item.video === file ? [item.audio] : []),
  ];
  return uses.length > 0 && uses.every(a => a === false);
};

/**
 * What a generated clip's speech receipt says of the beats: `named`, the beats its lines name, when every line names
 * one (the clip then says those beats and no other); undefined when it does not tell (no receipt, speech over the
 * whole clip, a line without a beat). `mute`: the clip is made and has no speech receipt, so it says nothing.
 */
const clipBeats = async (rt: Runtime, dir: string, file: string): Promise<{ named?: Set<number>; mute: boolean }> => {
  const full = rt.path.resolve(dir, file);
  const receipt = await read(rt, full + '.speech.json').catch(() => undefined) as { lines?: { beat?: unknown }[] } | undefined;
  if (!receipt) return { mute: Boolean(await rt.fs.stat(full)) };
  const lines = Array.isArray(receipt.lines) ? receipt.lines : [];
  const named = lines.length > 0 && lines.every(l => Number.isInteger(l?.beat));
  return { ...(named ? { named: new Set(lines.map(l => l.beat as number)) } : {}), mute: false };
};

export interface NativeBeats {
  /** The beats a separate narration leaves alone: the generated clips say them, or generated pictures hold most of them. */
  native: number[];
  /** Those of them that fall on generated clips made without speech (or muted in the fill): their lines are shown and nobody says them. */
  silent: number[];
}

/**
 * The beats that belong to the generated clips, which a separate narration never reads. A clip whose receipt names the
 * beat of each of its lines owns exactly those beats: a line beside them in its shot (before a picture-in-picture
 * speaks, after it has finished) is left to the narration. Any other generated clip owns the beats that lie mostly in
 * its shots: a beat that only touches such a shot at a cut is not its line.
 */
export const nativeBeatFacts = async (rt: Runtime, dir: string, fill: RetargetPlan, starts: readonly number[], frames: number, beats: readonly { start: number; end: number }[]): Promise<NativeBeats> => {
  const said = new Set<number>(), mutedNamed = new Set<number>(), audibleNamed = new Set<number>(), open = new Map<number, boolean>();
  const facts = new Map<string, { named?: Set<number>; mute: boolean }>();
  for (const [k, files] of await nativeClips(rt, dir, fill)) {
    for (const file of files) {
      const f = facts.get(file) ?? await clipBeats(rt, dir, file);
      facts.set(file, f);
      const muted = f.mute || clipMutedOnShot(fill, k, file);
      if (f.named) {
        f.named.forEach(i => {
          said.add(i);
          if (muted) mutedNamed.add(i);
          else audibleNamed.add(i);
        });
      } else open.set(k, (open.get(k) ?? true) && muted);
    }
  }
  const held = (b: { start: number; end: number }, shots: readonly number[]): number =>
    shots.reduce((sum, k) => sum + Math.max(0, Math.min(b.end, starts[k + 1] ?? frames) - Math.max(b.start, starts[k] ?? 0)), 0);
  const out: NativeBeats = { native: [], silent: [] };
  beats.forEach((b, i) => {
    const mostly = held(b, [...open.keys()]) * 2 > b.end - b.start;
    if (!said.has(i) && !mostly) return;
    out.native.push(i);
    if ((said.has(i) && mutedNamed.has(i) && !audibleNamed.has(i)) || (!said.has(i) && held(b, [...open].filter(([, mute]) => mute).map(([k]) => k)) * 2 > b.end - b.start)) out.silent.push(i);
  });
  return out;
};

export const nativeBeats = async (rt: Runtime, dir: string, fill: RetargetPlan, starts: readonly number[], frames: number, beats: readonly { start: number; end: number }[]): Promise<number[]> =>
  (await nativeBeatFacts(rt, dir, fill, starts, frames, beats)).native;

/** An upload receipt binds the exception to actual bytes; a music plan or a text request is insufficient. */
export const uploadedSound = async (rt: Runtime, file: string): Promise<boolean> => {
  const receipt = await read(rt, file + '.sound.json') as { source?: string; given?: string; audioSha256?: string; generated?: boolean } | undefined;
  if (receipt?.source !== 'user' || receipt.generated || !receipt.given?.trim() || await rt.fs.stat(file + '.voice.json') || await rt.fs.stat(file + '.music.json')) return false;
  return receipt.audioSha256 === await rt.fs.readFile(file).then(sha256, () => undefined);
};

export const uploadedMusic = async (rt: Runtime, dir: string): Promise<boolean> => {
  const visited = new Set<string>();
  const walk = async (folder: string): Promise<boolean> => {
    if (!(await rt.fs.stat(folder))?.isDirectory) return false;
    const canonical = rt.fs.realpath ? await rt.fs.realpath(folder) : folder;
    if (visited.has(canonical)) return false;
    visited.add(canonical);
    for (const name of await rt.fs.readdir(folder)) {
      const file = rt.path.join(folder, name);
      if (name.endsWith('.sound.json') && await uploadedSound(rt, file.slice(0, -11))) return true;
      if ((await rt.fs.stat(file))?.isDirectory && await walk(file)) return true;
    }
    return false;
  };
  return walk(rt.path.join(dir, 'assets'));
};

/**
 * Whether the project's music plan records generated music with the user's own words that asked for it. Nothing else
 * brings a generated track into a video: not a reading of the reference, not an old plan without those words.
 */
export const requestedMusic = async (rt: Runtime, dir: string): Promise<boolean> => {
  const plan = await read(rt, rt.path.join(dir, 'music-plan.json')) as { music?: unknown; asked?: unknown } | undefined;
  return plan?.music === 'generated' && typeof plan.asked === 'string' && plan.asked.trim() !== '';
};

/** Whether a sound file is the track the user asked for: the plan of `project` records the request, and the file is as `music make` wrote it. */
export const requestedSound = async (rt: Runtime, project: string, file: string): Promise<boolean> => {
  if (!(await requestedMusic(rt, project))) return false;
  const receipt = await read(rt, file + '.music.json') as { audioSha256?: unknown } | undefined;
  return typeof receipt?.audioSha256 === 'string' && receipt.audioSha256 === await rt.fs.readFile(file).then(sha256, () => undefined);
};

/** Unscoped independent services are refused for a wholly generated project, including before clips return. */
export const nativeOnly = async (rt: Runtime, dir: string): Promise<boolean> => {
  const p = await read(rt, rt.path.join(dir, 'video.json')) as Project | undefined;
  if (p?.segments?.length && Array.isArray(p.materials)) {
    let native = false, other = false;
    for (const s of p.segments) {
      const id = s.base && 'material' in s.base ? s.base.material : undefined;
      const file = p.materials.find(m => m.id === id)?.file;
      if (file && await generatedClip(rt, dir, file)) native = true;
      else other = true;
    }
    return native && !other;
  }
  if ((await planned(rt, dir)).length) return true;
  const plan = await read(rt, rt.path.join(dir, 'music-plan.json')) as { clipMusic?: { basis?: string }[] } | undefined;
  return plan?.clipMusic?.some(c => c.basis === 'model-native') ?? false;
};

const nonAiSpeech = new WeakMap<Runtime, number>();
/** Internal scope for already filtered non-AI narration lines; no CLI option bypasses ownership. */
export const withNonAiSpeech = async <T>(rt: Runtime, run: () => Promise<T>): Promise<T> => {
  nonAiSpeech.set(rt, (nonAiSpeech.get(rt) ?? 0) + 1);
  try { return await run(); } finally { nonAiSpeech.set(rt, (nonAiSpeech.get(rt) ?? 1) - 1); }
};
export const assertSeparateAudio = async (rt: Runtime, dir: string | undefined, service: 'speech' | 'music' = 'speech'): Promise<void> => {
  if (service === 'speech' && (nonAiSpeech.get(rt) ?? 0) > 0) return;
  if (service === 'music' && dir && await requestedMusic(rt, dir)) return;
  if (dir && await nativeOnly(rt, dir)) throw new Error('AI video clips generate their own speech and music. Do not call TTS or the standalone music service. A voice the user uploaded or named is the clips\' voice reference (native speech), and uploaded music is used directly. Narration requests and --voice-asked do not change this route.' + (service === 'music' ? ' Only when the user asked for generated music: record their words first (popost video music plan --project <dir> --music generated --asked "<their words>").' : ''));
};
