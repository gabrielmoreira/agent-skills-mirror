/**
 * What `replication init` writes into a new contract's audio from the reading beside it (popost video describe wrote
 * speech.json and sound.json into the same directory), when that reading is of the same video (its measure.json has
 * the source's frames and fps). Only facts the reading established, each with evidence that points at the reading file
 * it came from; the file's SHA-256 binds it, so a reading written again makes that evidence stale for replication check.
 *
 * - Speech, from confirmed speech kinds: none (a video without sound, or a transcription that heard no word) means
 *   sourceSpeech absent and narration forbid. Phrases mean present; narration preserve when one kind is narration,
 *   forbid otherwise; and the roles of the kinds: narration, dialogue (on-camera), music (sung). Fragments name no
 *   role. Unconfirmed kinds, or unknown ones (nothing was transcribed), leave speech to the agent.
 * - Sound, from what a listener heard: music, effects and ambience that were heard are the roles music, effects and
 *   ambient. What was not heard, or a reading nobody listened to, adds nothing.
 */
import { sha256 } from '../../core/util';
import type { Runtime } from '../../runtime';
import { isSpeechFile, PHRASE_KINDS, SPEECH_FILE, type PhraseKind, type SpeechFile } from '../describe/speech-kind';
import { isSoundFile, SOUND_FILE, type SoundFile } from '../sound/reading';
import { AUDIO_ROLES, type ReplicationContract, type ReplicationEvidence } from './contract';

type Audio = ReplicationContract['audio'];
type Role = Audio['sourceRoles'][number];

/** A reading file as it was read: its name in the directory, the SHA-256 of its bytes, its contents. */
export interface ReadingFile<T> { readonly file: string; readonly sha256: string; readonly data: T }
export interface Reading { readonly speech?: ReadingFile<SpeechFile>; readonly sound?: ReadingFile<SoundFile> }
/** The audio with what the reading established, and those fields by their paths. */
export interface Prefill { readonly audio: Audio; readonly prefilled: Readonly<Record<string, unknown>> }

interface Patch { readonly sourceSpeech?: Audio['sourceSpeech']; readonly narration?: Audio['narration']; readonly roles: readonly Role[]; readonly evidence?: ReplicationEvidence }
const NOTHING: Patch = { roles: [] };
const KIND_ROLE: Readonly<Partial<Record<PhraseKind, Role>>> = { narration: 'narration', 'on-camera': 'dialogue', sung: 'music' };

const evidenceOf = (r: ReadingFile<unknown>, kind: 'observed' | 'measured', detail: string): ReplicationEvidence => ({ kind, detail, file: r.file, sha256: r.sha256, media: 'data' });
const isPhraseKind = (k: string): k is PhraseKind => (PHRASE_KINDS as readonly string[]).includes(k);

const speechPatch = (r: ReadingFile<SpeechFile> | undefined): Patch => {
  const f = r?.data;
  if (!r || !f?.confirmed || f.kinds.includes('unknown')) return NOTHING;
  if (f.kinds.includes('none'))
    return { sourceSpeech: 'absent', narration: 'forbid', roles: [], evidence: evidenceOf(r, 'measured', f.status === 'silent' ? 'The reading: the video has no sound, so nothing is said.' : 'The reading: the transcription of the sound heard no words.') };
  const kinds = f.kinds.filter(isPhraseKind);
  if (!kinds.length) return NOTHING;
  const how = f.from === 'sound-analysis' ? 'given by what the listener heard in the music' : 'confirmed on the frames';
  return {
    sourceSpeech: 'present', narration: kinds.includes('narration') ? 'preserve' : 'forbid',
    roles: kinds.flatMap((k) => KIND_ROLE[k] ?? []),
    evidence: evidenceOf(r, f.from === 'sound-analysis' ? 'measured' : 'observed', 'The reading: the speech is ' + kinds.join(', ') + ' (' + how + ').'),
  };
};

const soundPatch = (r: ReadingFile<SoundFile> | undefined): Patch => {
  const facts = r?.data.facts;
  if (!r || !facts) return NOTHING;
  const heard: readonly (readonly [Role, string])[] = [
    ...(facts.music === 'yes' ? [['music', 'music' + (facts.style ? ' (' + facts.style + ')' : '')] as const] : []),
    ...(facts.sfx === 'yes' ? [['effects', 'sound effects (' + facts.effects.length + ' named)'] as const] : []),
    ...(facts.ambience === 'yes' ? [['ambient', 'ambience' + (facts.ambienceWhat ? ' (' + facts.ambienceWhat + ')' : '')] as const] : []),
  ];
  if (!heard.length) return NOTHING;
  return { roles: heard.map(([role]) => role), evidence: evidenceOf(r, 'measured', 'The reading: a listener heard ' + heard.map(([, what]) => what).join(', ') + '.') };
};

/** The audio of a new contract with what the reading established (see the file header). */
export const prefillAudio = (audio: Audio, reading: Reading): Prefill => {
  const speech = speechPatch(reading.speech), sound = soundPatch(reading.sound);
  const added = [...speech.roles, ...sound.roles];
  const roles = AUDIO_ROLES.filter((r) => audio.sourceRoles.includes(r) || added.includes(r));
  const evidence = [speech.evidence, sound.evidence].flatMap((e) => (e ? [e] : []));
  const said = speech.sourceSpeech && speech.narration ? { sourceSpeech: speech.sourceSpeech, narration: speech.narration } : {};
  return {
    audio: { ...audio, ...said, sourceRoles: roles, evidence: [...audio.evidence, ...evidence] },
    prefilled: {
      ...Object.fromEntries(Object.entries(said).map(([k, v]) => ['audio.' + k, v])),
      ...(added.length ? { 'audio.sourceRoles': roles } : {}),
      ...(evidence.length ? { from: evidence.map((e) => e.file) } : {}),
    },
  };
};

const readingFile = async <T>(rt: Runtime, dir: string, name: string, is: (v: unknown) => v is T): Promise<ReadingFile<T> | undefined> => {
  const bytes = await rt.fs.readFile(rt.path.join(dir, name)).catch(() => undefined);
  if (!bytes) return undefined;
  try {
    const data: unknown = JSON.parse(new TextDecoder().decode(bytes));
    return is(data) ? { file: name, sha256: sha256(bytes), data } : undefined;
  } catch {
    return undefined;
  }
};

const measuredSource = async (rt: Runtime, dir: string): Promise<{ fps?: unknown; frames?: unknown } | undefined> => {
  const text = await rt.fs.readText(rt.path.join(dir, 'measure.json')).catch(() => undefined);
  try {
    const m = text === undefined ? undefined : (JSON.parse(text) as { source?: { fps?: unknown; frames?: unknown } } | null);
    return m?.source ?? undefined;
  } catch {
    return undefined;
  }
};

/**
 * The reading in `dir` when it is of the video whose clock is `source`; else no reading, and why (undefined when the
 * directory has no reading at all).
 */
export const readingIn = async (rt: Runtime, dir: string, source: { fps: number; frames: number }): Promise<{ reading: Reading; why?: string }> => {
  const speech = await readingFile(rt, dir, SPEECH_FILE, isSpeechFile), sound = await readingFile(rt, dir, SOUND_FILE, isSoundFile);
  if (!speech && !sound) return { reading: {} };
  const m = await measuredSource(rt, dir);
  const same = typeof m?.fps === 'number' && m.frames === source.frames && Math.abs(m.fps - source.fps) <= 0.005 + 1e-9;
  if (!same) return { reading: {}, why: 'The reading in this directory (measure.json) is not of this reference video (another frame count or fps, or none), so nothing was taken from it.' };
  return { reading: { ...(speech ? { speech } : {}), ...(sound ? { sound } : {}) } };
};
