/**
 * One voice per speaker through the generated clips of a video. A video model gives a speaker a new voice in every clip
 * unless the clip is told whose voice to use, so a speaker who speaks in more than one clip has a voice of their own
 * before any clip is made: a recording the user gave (voice add), a catalog voice the user named (voice use --asked),
 * or a voice designed from a description of the character (voice design: voice/design.ts). A short sample of it, one
 * person and nothing else in it, goes to every clip in which the speaker speaks, the first included, as a reference
 * sound named in the prompt: each speaker of a dialogue has their own. The speakers are known before any clip is made
 * (the lines name them), so a list with a speaker who still owes a voice is refused before anything is paid
 * (voicesOwed); no voice is taken out of a made clip, and no clip waits for another to get one.
 * A clip made from frames takes no reference sounds: with a registered voice it is refused, not made with another
 * voice. A catalog voice the agent picked is refused here. The narration of a video's other spans speaks with the
 * same voice (voice/narration.ts).
 */
import type { Runtime } from '../../runtime';
import { conditionsClips, readVoices, voiceProfile, type VoiceProfile } from '../voice/profile';
import { speakersOf, type SentSpeech, type VisibleSpeech } from './speech';

interface Speaking { file: string; speech?: VisibleSpeech | SentSpeech }

const nativeSpeakers = (r: Speaking): string[] => (r.speech?.mode === 'native' ? speakersOf(r.speech) : []);

/** A speaker who speaks in several clips and has no voice of their own yet, with those clips. */
export interface OwedVoice { speaker: string; clips: string[] }

/**
 * The speakers of a list of requests who owe a voice: they speak natively in two clips or more, one of which at least
 * can take a reference sound (canCarry: a clip made from references, not from frames), and nobody registered a voice
 * for them. `made` are the files of the list that are there already: a speaker with a made clip is left as they are
 * (the clips were made before this rule, and a voice set now would not be the one heard in them) and named in `late`.
 */
export const voicesOwed = <R extends Speaking>(order: readonly R[], registered: ReadonlySet<string>, canCarry: (r: R) => boolean, made: ReadonlySet<string> = new Set()): { owed: OwedVoice[]; late: OwedVoice[] } => {
  const owed: OwedVoice[] = [], late: OwedVoice[] = [];
  for (const speaker of [...new Set(order.flatMap(nativeSpeakers))].filter((s) => !registered.has(s))) {
    const theirs = order.filter((r) => nativeSpeakers(r).includes(speaker));
    if (theirs.length < 2 || !theirs.some(canCarry)) continue;
    const done = theirs.filter((r) => made.has(r.file));
    if (done.length === theirs.length) continue;
    (done.length ? late : owed).push({ speaker, clips: (done.length ? done : theirs).map((r) => r.file) });
  }
  return { owed, late };
};

const few = (files: readonly string[]): string => files.slice(0, 4).join(', ') + (files.length > 4 ? ', …' : '');

/** What to do about speakers who owe a voice: said before anything is made or paid. */
export const VOICE_FIRST = (owed: readonly OwedVoice[], project = '<project>'): string =>
  owed.map((o) => o.speaker + ' speaks in ' + o.clips.length + ' AI clips (' + few(o.clips) + ')').join('; ') + ', and ' + (owed.length === 1 ? 'has no voice yet' : 'none of them has a voice yet') + ': a video model gives a speaker another voice in every clip unless each clip is told whose voice to use. '
  + 'Give ' + (owed.length === 1 ? 'them' : 'each of them') + ' one voice before any clip is made: popost video voice design ' + project + ' --speaker <id> --describe "<the voice in words: gender, age, pitch, timbre, pace, manner, accent>" --line "<one or two full sentences of theirs, about 8 s of speech, in the language they speak>" (it prints its price first; run it once for each speaker), '
  + 'or, when the user gave a recording of the voice, popost video voice add ' + project + ' --speaker <id> --file <recording> --mode native-reference. Then run this again: every clip in which they speak takes their sample. Nothing was made or charged.';

/** What the run says about speakers whose clips were partly made before they had a voice. */
export const VOICE_LATE = (late: readonly OwedVoice[]): string[] =>
  late.map((o) => o.speaker + ' has no voice of their own and ' + few(o.clips) + (o.clips.length === 1 ? ' is' : ' are') + ' made already, so their remaining clips are made as these were, each with the voice the model gives it. Listen across the cuts; for one voice the made clips would have to be made again with a voice set first (popost video voice design), which costs their price again: only on the user\'s word.');

/**
 * The registered voices a natively speaking clip takes as reference sounds, in the order its speakers speak. A person
 * who speaks in a clip speaks natively whatever voice the project registered: the registered voice is the reference of
 * the voice where it can be one (a clip made from references); a clip made from frames takes no reference sounds and
 * must carry the registered reference; unsupported frame modes are reported before paid generation. The registered
 * voice is an upload, a designed voice, a native take or a catalog voice the user named (its preview is the reference sound); a catalog
 * voice registered without the user's words is refused: the agent does not pick a catalog voice for a character.
 */
export const clipVoices = async (rt: Runtime, dir: string, r: Speaking, fromFrames: boolean, notes: string[]): Promise<{ id: string; profile: VoiceProfile }[]> => {
  const refs: { id: string; profile: VoiceProfile }[] = [];
  const registered = await readVoices(rt, dir);
  for (const id of nativeSpeakers(r)) {
    if (!registered.speakers.some(v => v.id === id)) continue;
    const profile = await voiceProfile(rt, dir, id);
    if (!profile) continue;
    if (!conditionsClips(profile))
      throw new Error('The catalog voice registered for ' + id + ' was not named by the user, and the agent does not pick a catalog voice for a character of AI clips. If the user named this voice, register it with their words: popost video voice use <project> --speaker ' + id + ' --voice <id> --asked "<the user\'s words>". Otherwise give ' + id + ' a voice designed for the character instead (popost video voice design <project> --speaker ' + id + ' --describe "…" --line "…": it replaces this one). Never ask the user for a voice to get past this.');
    refs.push({ id, profile });
  }
  if (!refs.length || !fromFrames) return refs;
  notes.push(r.file + ': the selected frame mode cannot carry the registered voice reference.');
  throw new Error(r.file + ': cannot preserve the registered voice in frame mode. Keep existing clips and use a model/mode that carries the voice reference (a clip made from references: no firstFrame, lastFrame or continues); do not drop the reference or substitute TTS.');
};
