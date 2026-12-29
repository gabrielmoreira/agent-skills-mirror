/**
 * One voice for a video's AI clips and its narration (references/video-sound.md, "One voice for clips and narration").
 * AI clips speak with their own voice: the model's (the first clip of a speaker sets it, generate/voice-clips.ts), or
 * the voice the user uploaded or named. When the video also has spans that are not AI clips (a screen recording, a
 * designed scene) and a narrator speaks over them, that narration speaks with the same voice: the fill names the
 * speaker, "voice": "speaker:host", and template fill or retarget speaks it with the speaker's narration voice:
 * - the model's own voice, or a catalog voice the user named (voice use --asked) that conditions AI clips: a personal
 *   voice cloned from the speaker's actual speech in their generated clips, so the narration matches the video model's
 *   rendered timbre and room tone rather than drifting against studio-clean catalog TTS. A video model made that speech
 *   for this user's project; it is no real person's voice, so the program makes the consent statement itself, and only
 *   for speech of clips this project generated;
 * - a catalog voice for a speaker who is in no AI clip of the video: that catalog voice directly;
 * - an upload (voice add): a personal voice cloned from it, with the user's statement (--consent, voice/create.ts).
 * The clone needs the speaker's clips first (clips, then `popost video voice narrator`, then the fill with --speak) and
 * is recorded in production/narration-voice.json. When it cannot be made (no account, too little speech, the platform
 * refuses) the narration speaks with one catalog voice (the user's named catalog voice if any, else --fallback),
 * recorded with the reason, and every fill that speaks it says so for the delivery notes: a video never has two
 * unrelated voices silently.
 */
import { writeJson } from '../../core/util';
import type { Runtime } from '../../runtime';
import type { Problem } from '../types';
import { error } from '../project/check-common';
import type { RetargetPlan } from '../retarget/index';
import { generatedClip, generatedClipFiles } from '../native-audio';
import { readVoices, type VoiceProfile } from './profile';

export const NARRATION_FILE = 'production/narration-voice.json';
/** A fill's "voice" that names a speaker instead of a voice: "speaker:host". */
export const SPEAKER_VOICE = 'speaker:';

/**
 * The voice a speaker's narration is spoken with, and where it comes from: chosen (a catalog voice the user named),
 * clone (of an upload, or of the speaker's speech in their AI clips), given (a voice id registered with the upload),
 * catalog (a catalog voice the agent registered for a narrator who is in no AI clip), fallback (cloning was not
 * possible: reason says why).
 */
export interface NarrationVoice { speaker: string; voice: string; from: 'chosen' | 'clone' | 'given' | 'catalog' | 'fallback'; reason?: string; sources?: string[]; seconds?: number; name?: string }
interface NarrationRecord { version: 1; voices: NarrationVoice[] }

/** The speaker a fill's voice names ("speaker:host" -> host), or undefined for a voice. */
export const speakerOfVoice = (voice: string | undefined): string | undefined =>
  voice?.startsWith(SPEAKER_VOICE) ? voice.slice(SPEAKER_VOICE.length).trim() || undefined : undefined;

const readRecord = async (rt: Runtime, dir: string): Promise<NarrationRecord> => {
  const data = await rt.fs.readText(rt.path.join(dir, NARRATION_FILE)).then((t) => JSON.parse(t) as NarrationRecord, () => undefined);
  return data?.version === 1 && Array.isArray(data.voices) ? data : { version: 1, voices: [] };
};

/** Keeps a speaker's narration voice (one per speaker; the newest wins). */
export const recordNarration = async (rt: Runtime, dir: string, v: NarrationVoice): Promise<void> => {
  const kept = await readRecord(rt, dir);
  await rt.fs.mkdir(rt.path.join(dir, 'production'));
  await writeJson(rt, rt.path.join(dir, NARRATION_FILE), { version: 1, voices: [...kept.voices.filter((x) => x.speaker !== v.speaker), v] });
};

/** Forgets a speaker's narration voice: a voice registered for them anew (voice use, voice add) is the one to follow. */
export const forgetNarration = async (rt: Runtime, dir: string, speaker: string): Promise<void> => {
  const kept = await readRecord(rt, dir);
  if (kept.voices.some((x) => x.speaker === speaker)) await writeJson(rt, rt.path.join(dir, NARRATION_FILE), { version: 1, voices: kept.voices.filter((x) => x.speaker !== speaker) });
};

const fromProfile = (p: VoiceProfile): NarrationVoice['from'] => (p.origin === 'preset' ? (p.chosenByUser ? 'chosen' : 'catalog') : 'given');

/**
 * Whether `speaker` speaks natively in any generated clip of the project, or the project still has planned generated
 * clips not yet on disk (which may carry this speaker's voice once made).
 */
export const speakerHasAiClips = async (rt: Runtime, dir: string, speaker: string): Promise<boolean> => {
  let pending = false;
  for (const file of await generatedClipFiles(rt, dir)) {
    const full = rt.path.resolve(dir, file);
    if (!(await rt.fs.stat(full))) { pending = true; continue; }
    if ((await clipSpeakers(rt, full))?.speakers.includes(speaker)) return true;
  }
  return pending;
};

/**
 * A speaker's narration voice as it stands, without making one: the recorded one, else the voice their profile names
 * when they do not speak in AI clips. A user-named catalog voice (`preset` with `chosenByUser`) conditions AI clips as
 * a reference sound and the video model renders its own timbre and room tone, so whenever that speaker speaks in AI
 * clips (`inAiClip`, or detected from the project's generated clips) narration must be cloned from those clips via
 * `popost video voice narrator` instead of mixing raw catalog TTS against AI clips.
 */
export const narrationOf = async (rt: Runtime, dir: string, speaker: string, inAiClip?: boolean): Promise<NarrationVoice | undefined> => {
  const kept = (await readRecord(rt, dir)).voices.find((v) => v.speaker === speaker);
  if (kept) return kept;
  const profile = (await readVoices(rt, dir).catch(() => undefined))?.speakers.find((v) => v.id === speaker);
  if (!profile?.providerVoice) return undefined;
  if (profile.origin === 'preset' && profile.chosenByUser) {
    const speaksInClips = inAiClip ?? await speakerHasAiClips(rt, dir, speaker);
    if (speaksInClips) return undefined;
  }
  return { speaker, voice: profile.providerVoice, from: fromProfile(profile) };
};

const WHOSE: Record<NarrationVoice['from'], (n: NarrationVoice) => string> = {
  clone: (n) => 'the voice ' + n.speaker + ' has in the AI clips (' + n.voice + ', a personal voice cloned from ' + (n.sources?.join(', ') ?? 'it') + ')',
  chosen: (n) => 'the voice the user named for ' + n.speaker + ' (' + n.voice + ')',
  given: (n) => 'the voice registered for ' + n.speaker + ' (' + n.voice + ')',
  catalog: (n) => 'the catalog voice registered for ' + n.speaker + ' (' + n.voice + ')',
  fallback: (n) => n.voice + ', not with the voice ' + n.speaker + ' has in the AI clips: ' + (n.reason ?? 'it could not be cloned'),
};
/** What a fill that speaks with this voice says for the delivery notes. */
export const narrationNote = (n: NarrationVoice): string => 'The narration speaks with ' + WHOSE[n.from](n) + '. Say so in the delivery notes.';

/** Who speaks in a generated clip, from its speech receipt (generate/speech.ts): undefined when it has no native speech with sound. */
export const clipSpeakers = async (rt: Runtime, file: string): Promise<{ speakers: string[]; language?: string } | undefined> => {
  const r = await rt.fs.readText(file + '.speech.json').then((t) => JSON.parse(t) as { mode?: string; speaker?: unknown; lines?: { speaker?: unknown }[]; language?: unknown; hasAudio?: boolean }, () => undefined);
  if (r?.mode !== 'native' || r.hasAudio === false) return undefined;
  const named = Array.isArray(r.lines) ? r.lines.map((l) => String(l.speaker ?? '')) : String(r.speaker ?? '').split(', ');
  return { speakers: [...new Set(named.filter(Boolean))], ...(typeof r.language === 'string' ? { language: r.language } : {}) };
};

const fillFiles = (fill: RetargetPlan): string[] => [...new Set([
  ...fill.shots.flatMap((shot) => [...('footage' in shot ? [shot.footage] : []), ...(shot.items ?? []).flatMap((item) => ('video' in item ? [item.video] : []))]),
  ...(fill.beds ?? []).map((b) => b.footage),
])];

/** The speakers heard in the generated clips a fill uses. */
const aiSpeakersOf = async (rt: Runtime, dir: string, fill: RetargetPlan): Promise<string[]> => {
  const out = new Set<string>();
  for (const file of fillFiles(fill)) {
    if (!(await generatedClip(rt, dir, file))) continue;
    for (const s of (await clipSpeakers(rt, rt.path.resolve(dir, file)))?.speakers ?? []) out.add(s);
  }
  return [...out];
};

/** Whether a voice is the narration voice of a registered or recorded speaker. */
const voiceOfASpeaker = async (rt: Runtime, dir: string, voice: string | undefined, ai: readonly string[]): Promise<boolean> => {
  if (!voice) return false;
  const ids = new Set([...(await readRecord(rt, dir)).voices.map((v) => v.speaker), ...((await readVoices(rt, dir).catch(() => undefined))?.speakers ?? []).map((v) => v.id)]);
  for (const id of ids) if ((await narrationOf(rt, dir, id, ai.includes(id)))?.voice === voice) return true;
  return false;
};

const MAKE_IT = (speaker: string): string => 'Make the clips in which ' + speaker + ' speaks first, then run popost video voice narrator <project> --speaker ' + speaker + ' (it clones the voice of those clips, or records a --fallback catalog voice when that is not possible), then run this again.';

/**
 * The plan as it is spoken (with --speak): a "speaker:<id>" voice becomes that speaker's narration voice, with a note
 * for the delivery notes. Refused: a speaker voice that has no narration voice yet, and a narration whose voice belongs
 * to nobody while people speak in the AI clips the fill uses (the video would have two unrelated voices).
 */
export const narrationPlan = async <P extends RetargetPlan>(rt: Runtime, dir: string, plan: P, speak: boolean): Promise<{ plan: P; problems: Problem[]; notes: string[] }> => {
  if (!speak) return { plan, problems: [], notes: [] };
  const ai = await aiSpeakersOf(rt, dir, plan);
  const speaker = speakerOfVoice(plan.voice);
  if (speaker !== undefined) {
    const n = await narrationOf(rt, dir, speaker, ai.includes(speaker));
    if (!n) return { plan, problems: [error('"voice"', 'The narration speaks with the voice of ' + speaker + ', who has no narration voice yet.', MAKE_IT(speaker))], notes: [] };
    return { plan: { ...plan, voice: n.voice }, problems: [], notes: [narrationNote(n)] };
  }
  if (!ai.length || (await voiceOfASpeaker(rt, dir, plan.voice, ai))) return { plan, problems: [], notes: [] };
  return { plan, problems: [error('"voice"',
    'The narration would speak with ' + (plan.voice ?? 'the default voice') + ', while ' + ai.join(', ') + ' speak' + (ai.length === 1 ? 's' : '') + ' in the AI clips with another voice: the video would have two unrelated voices.',
    'Write "voice": "' + SPEAKER_VOICE + ai[0] + '" in the fill: the narration then speaks with the voice of the clips. ' + MAKE_IT(ai[0] as string) + ' Only a narrator who is another person than everyone in the clips gets a voice of their own: popost video voice use <project> --speaker narrator --voice <voice>, then "voice": "speaker:narrator".')], notes: [] };
};
