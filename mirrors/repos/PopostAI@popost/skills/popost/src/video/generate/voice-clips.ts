/**
 * One voice per speaker through the generated clips of a video when nobody gave the speaker a voice. The first clip in
 * which a speaker speaks natively, alone, is the speaker's voice clip: it is made before the speaker's other clips, its
 * speech becomes the speaker's registered voice (native-reference, cut from the clip: voice/sample.ts), and every later
 * clip of theirs that is made from references takes that sample as its reference sound. So a host, on camera or heard
 * over the pictures, keeps the voice the model gave them in the first clip instead of a new one in each clip, and no
 * separate speech service is added. Frame modes that cannot carry a registered voice stop before generation.
 * A voice the user gave (an upload) or named (a catalog voice registered with the user's words) is the reference of
 * every speaking clip of that speaker instead; a catalog voice the agent picked is refused here. The narration of a
 * video's other spans speaks with the same voice (voice/narration.ts).
 */
import type { Runtime } from '../../runtime';
import { conditionsClips, readVoices, registerVoice, voiceProfile, type VoiceProfile } from '../voice/profile';
import { cutSample } from '../voice/sample';
import { speakersOf, type SentSpeech, type VisibleSpeech } from './speech';

interface Speaking { file: string; speech?: VisibleSpeech | SentSpeech }

export interface VoiceClips {
  /** speaker -> the clip whose voice becomes theirs */
  readonly clipOf: ReadonlyMap<string, string>;
  /** request file -> the speakers whose voice clip it waits for */
  readonly waits: ReadonlyMap<string, readonly string[]>;
}

const nativeSpeakers = (r: Speaking): string[] => (r.speech?.mode === 'native' ? speakersOf(r.speech) : []);

/**
 * The voice clips of a list of requests in the order they are made. canCarry tells a request that can take a reference
 * sound (a clip made from references, not from frames): a speaker gets a voice clip only when a later clip of theirs
 * can carry its voice. Speakers in `registered` already have a voice and need none.
 */
export const planVoiceClips = <R extends Speaking>(order: readonly R[], registered: ReadonlySet<string>, canCarry: (r: R) => boolean): VoiceClips => {
  const clipOf = new Map<string, string>(), waits = new Map<string, string[]>();
  const speakers = [...new Set(order.flatMap(nativeSpeakers))].filter((s) => !registered.has(s));
  for (const speaker of speakers) {
    const at = order.findIndex((r) => { const who = nativeSpeakers(r); return who.length === 1 && who[0] === speaker; });
    if (at < 0) continue;
    const later = order.slice(at + 1).filter((r) => nativeSpeakers(r).includes(speaker) && canCarry(r));
    if (!later.length) continue;
    clipOf.set(speaker, (order[at] as R).file);
    for (const r of later) waits.set(r.file, [...(waits.get(r.file) ?? []), speaker]);
  }
  return { clipOf, waits };
};

/**
 * The registered voices a natively speaking clip takes as reference sounds, in the order its speakers speak. A person
 * who speaks in a clip speaks natively whatever voice the project registered: the registered voice is the reference of
 * the voice where it can be one (a clip made from references); a clip made from frames takes no reference sounds and
 * must carry the registered reference; unsupported frame modes are reported before paid generation. The registered
 * voice is an upload, a native take or a catalog voice the user named (its preview is the reference sound); a catalog
 * voice registered without the user's words is refused, because AI clips keep the model's own voice by default.
 */
export const clipVoices = async (rt: Runtime, dir: string, r: Speaking, fromFrames: boolean, notes: string[]): Promise<{ id: string; profile: VoiceProfile }[]> => {
  const refs: { id: string; profile: VoiceProfile }[] = [];
  const registered = await readVoices(rt, dir);
  for (const id of nativeSpeakers(r)) {
    if (!registered.speakers.some(v => v.id === id)) continue;
    const profile = await voiceProfile(rt, dir, id);
    if (!profile) continue;
    if (!conditionsClips(profile))
      throw new Error('The catalog voice registered for ' + id + ' was not named by the user, and AI clips speak with the model\'s own voice unless the user names or uploads one. If the user named this voice, register it with their words: popost video voice use <project> --speaker ' + id + ' --voice <id> --asked "<the user\'s words>". Otherwise remove ' + id + ' from voices.json before any clip of theirs is made: their first clip then gives them their voice. Never ask the user for a voice to get past this.');
    refs.push({ id, profile });
  }
  if (!refs.length || !fromFrames) return refs;
  notes.push(r.file + ': the selected frame mode cannot carry the registered voice reference.');
  throw new Error(r.file + ': cannot preserve the registered voice in frame mode. Keep existing clips and use a model/mode that carries the voice reference; do not drop the reference or substitute TTS.');
};

/** The voice clips a request still waits for: those of its speakers whose voice clip was not reached yet (settled). */
export const voiceClipsAwaited = (plan: VoiceClips, file: string, settled: ReadonlySet<string>): string[] =>
  [...new Set((plan.waits.get(file) ?? []).filter((s) => !settled.has(s)).map((s) => plan.clipOf.get(s) as string))];

/**
 * Makes the voice of a made clip the registered voice of the speakers it is the voice clip of, and returns them: they
 * are settled, with a voice or without. A clip without usable speech (no sound, under two seconds of it) gives no
 * voice: retain the paid clip and report the gap before any dependent clip is submitted.
 */
export const adoptClipVoice = async (rt: Runtime, dir: string, plan: VoiceClips, file: string, notes: string[]): Promise<string[]> => {
  const registered = new Set((await readVoices(rt, dir)).speakers.map((v) => v.id));
  const speakers = [...plan.clipOf].filter(([s, f]) => f === file && !registered.has(s)).map(([s]) => s);
  for (const speaker of speakers) {
    const clip = rt.path.resolve(dir, file);
    try {
      const profile = await registerVoice(rt, dir, speaker, clip, 'native-reference', undefined, 'native');
      await cutSample(rt, dir, profile, { file: clip, from: 'clip' });
      notes.push(file + ': the voice ' + speaker + ' speaks with here is now theirs: a sample of it (assets/voices/' + speaker + '.sample.wav) goes to their later clips as the reference sound, so they keep one voice.');
    } catch (e) {
      throw new Error(file + ': the paid clip is retained, but a shared native voice sample could not be established for ' + speaker + ' (' + (e instanceof Error ? e.message : String(e)) + '). Later clips were not submitted with a new voice. Register a usable uploaded/native reference and resume; do not synthesize a replacement.');
    }
  }
  return speakers;
};
