/**
 * The music plan of a video, from the reading of its reference (references/video-sound.md, rules R2, R4 and R5). One
 * music source at any moment: by default one bed for the whole video, the user's own file first; else the reference's
 * own music (its soundtrack kept as it is, `popost video replication sound`) when the reference has music and no spoken
 * words over it; else none. A clip makes music of its own only under a stated exception (R4)
 * that the plan records with what it rests on, and that is shown to the user with the plan and its price. What the
 * reading says decides; a plan that departs from it (none where the reference's own music can be kept) rests on the
 * user's own words.
 *
 * Generated music is never proposed, whatever the reading says: it is planned, priced and made only when the user asks
 * for it, with their words on record (--asked). It can be unavailable (no account, or the platform's generator switched off: its quote answers
 * UPSTREAM_ERROR with HTTP 503 and charges nothing). The plan then has no generated bed and says so in one line; the
 * user's own file still works, and nothing waits for the generator or asks it again.
 */
import { PopostApiError } from '../../providers/errors';
import type { Runtime } from '../../runtime';
import { connected, quoteMusicTrack, type MusicQuote } from '../hosted-api';
import { BASIS_MEANS, CLIP_MUSIC_BASES, isClipMusicBasis, type ClipMusicBasis } from '../sound/modes';
import { breaksSaid, speechNote } from '../sound/breaks';
import { isSpeechFile, SPEECH_FILE } from '../describe/speech-kind';
import { factsUnderSpeech, factsWithBreaks, isSoundFile, SOUND_FILE, type SoundFacts } from '../sound/reading';
import { FACTS_FILE } from '../template/facts';
import { loadTemplate } from '../template/save';
import type { ClipMusicException, MusicPlan } from './provenance';

/** The exceptions by letter, as video-sound.md lists them: a to g. */
export const BASIS_LETTERS: Readonly<Record<string, ClipMusicBasis>> = Object.fromEntries(CLIP_MUSIC_BASES.map((b, i) => [String.fromCharCode(97 + i), b]));
/** Exceptions that hold for the whole video, not one clip: one continuous clip (a), and music that changes by segment everywhere (b for "all"). */
export const WHOLE_VIDEO = 'all';
const WHOLE_ONLY: readonly ClipMusicBasis[] = ['single-clip'];

/** A basis named by its letter (a..g) or its name; undefined for anything else. */
export const basisOf = (text: string): ClipMusicBasis | undefined => {
  const t = text.trim().toLowerCase();
  return BASIS_LETTERS[t] ?? (isClipMusicBasis(t) ? t : undefined);
};

export const letterOf = (b: ClipMusicBasis): string => String.fromCharCode(97 + CLIP_MUSIC_BASES.indexOf(b));

/** The recorded exception that lets this clip carry music: its own, else one for the whole video. */
export const exceptionFor = (list: readonly ClipMusicException[] | undefined, file: string): ClipMusicException | undefined =>
  (list ?? []).find((c) => c.clip === file) ?? (list ?? []).find((c) => c.clip === WHOLE_VIDEO);

/** Whether the video has no bed at all because of an exception: one continuous clip, or music by segment over the whole video. */
export const noBedByException = (list: readonly ClipMusicException[] | undefined): ClipMusicException | undefined =>
  (list ?? []).find((c) => c.clip === WHOLE_VIDEO && (c.basis === 'single-clip' || c.basis === 'per-segment' || c.basis === 'model-native'));

/** Why an exception cannot be recorded as asked, or undefined. */
export const exceptionProblem = (basis: ClipMusicBasis, clip: string): string | undefined =>
  WHOLE_ONLY.includes(basis) && clip !== WHOLE_VIDEO ? '(' + letterOf(basis) + ') ' + basis + ' holds for the whole video: write --clip-music ' + WHOLE_VIDEO + '.' : undefined;

/** The plan with one exception added (or replacing the one recorded for the same clip). A no-bed exception leaves the video without a bed. */
export const withException = (plan: MusicPlan, e: ClipMusicException): MusicPlan => {
  const clipMusic = [...(plan.clipMusic ?? []).filter((c) => c.clip !== e.clip), e];
  if (!noBedByException(clipMusic) || plan.music !== 'generated') return { ...plan, clipMusic };
  const { style: _style, ...rest } = plan;
  return { ...rest, music: 'none', clipMusic };
};

export const withoutException = (plan: MusicPlan, clip: string): MusicPlan => {
  const clipMusic = (plan.clipMusic ?? []).filter((c) => c.clip !== clip);
  const { clipMusic: _old, ...rest } = plan;
  return clipMusic.length ? { ...rest, clipMusic } : rest;
};

/** The plan without the exceptions of one basis. */
export const withoutBasis = (plan: MusicPlan, basis: ClipMusicBasis): MusicPlan => {
  const { clipMusic, ...rest } = plan;
  const left = (clipMusic ?? []).filter((c) => c.basis !== basis);
  return left.length ? { ...rest, clipMusic: left } : rest;
};

/** One line per exception, for the user: the clip, the basis by letter and name, what it means, what it rests on. */
export const exceptionLines = (list: readonly ClipMusicException[] | undefined): string[] =>
  (list ?? []).map((c) => (c.clip === WHOLE_VIDEO ? 'the whole video' : c.clip) + ': (' + letterOf(c.basis) + ') ' + c.basis + ', ' + BASIS_MEANS[c.basis] + '. On record: "' + c.why + '"');

/**
 * The reading of the reference's sound: its facts and where they were read, or undefined when none is at hand. speech:
 * the confirmed kinds of its speech (describe's speech.json, or the template's), absent when they are not confirmed.
 */
export interface Reading { facts: SoundFacts; from: string; seconds?: number; speech?: readonly string[] }

/** Kinds of speech whose words belong to the reference's subject: kept in its soundtrack, they would come into the new video. */
const SPOKEN = ['narration', 'on-camera'];

/** The spoken kinds the reference has (narration, on-camera); sung words and fragments are part of the music or noise. */
export const spokenKinds = (r: Reading | undefined): string[] => (r?.speech ?? []).filter((k) => SPOKEN.includes(k));

/**
 * Music nobody listened to but the measurement finds (a steady pulse through the sound), in a reference whose speech
 * was heard and confirmed to have no spoken words: enough to keep its soundtrack, which needs no listener.
 */
export const measuredOnly = (r: Reading | undefined): boolean => r?.facts.music === 'likely' && r.speech !== undefined && !r.speech.includes('unknown') && spokenKinds(r).length === 0;

/** Whether the reference's own music can be kept as the bed: music heard (or measured, above), and nobody speaks over it. */
export const keepable = (r: Reading | undefined): boolean => (r?.facts.music === 'yes' && spokenKinds(r).length === 0) || measuredOnly(r);

/** The confirmed kinds of the speech describe recorded beside a sound.json (speech.json), when they are confirmed. */
const confirmedKinds = async (rt: Runtime, dir: string): Promise<string[] | undefined> => {
  const data = await rt.fs.readText(rt.path.join(dir, SPEECH_FILE)).then((t) => JSON.parse(t) as unknown, () => undefined);
  return isSpeechFile(data) && data.confirmed ? data.kinds : undefined;
};

const fromDescribe = async (rt: Runtime, dir: string): Promise<Reading | undefined> => {
  const file = dir.endsWith('.json') ? dir : rt.path.join(dir, SOUND_FILE);
  const data = await rt.fs.readText(file).then((t) => JSON.parse(t) as unknown, () => undefined);
  if (!isSoundFile(data)) return undefined;
  const kinds = await confirmedKinds(rt, rt.path.dirname(file));
  const facts = factsUnderSpeech(factsWithBreaks(data), kinds);
  return { facts, from: file, ...(data.measured ? { seconds: data.measured.seconds } : {}), ...(kinds ? { speech: kinds } : {}) };
};

const fromTemplate = async (rt: Runtime, dir: string): Promise<Reading | undefined> => {
  const pkg = await loadTemplate(rt, dir).catch(() => undefined);
  const t = pkg?.template;
  return t?.sound ? { facts: factsUnderSpeech(t.sound, t.speech?.kinds), from: rt.path.join(dir, 'template.json'), seconds: t.frames / t.canvas.fps, ...(t.speech?.kinds ? { speech: t.speech.kinds } : {}) } : undefined;
};

/**
 * The reading for a project: the directory or file given (what describe wrote, a sound.json, or a template), else the
 * template the project was filled from (reference.facts.json names it).
 */
export const readingFor = async (rt: Runtime, project: string, given?: string): Promise<Reading | undefined> => {
  if (given !== undefined) return (await fromDescribe(rt, given)) ?? (await fromTemplate(rt, given));
  const facts = await rt.fs.readText(rt.path.join(project, FACTS_FILE)).then((t) => JSON.parse(t) as { template?: { dir?: unknown } }, () => undefined);
  const dir = typeof facts?.template?.dir === 'string' ? rt.path.resolve(project, facts.template.dir) : undefined;
  return dir ? fromTemplate(rt, dir) : undefined;
};

/** Generated music: its quote for a length, or why there is none now (no account; the generator is off or failed: HTTP 503). */
export type MusicOffer = { available: true; quote: MusicQuote } | { available: false; why: string };

export const UNAVAILABLE_NOW = 'Generated music is not available on popost.ai right now (nothing was charged): the plan has no generated bed. The user\'s own music file still works (popost video music own).';
export const NO_ACCOUNT = 'Generated music needs a connected popost.ai account (popost auth login): without one the plan has no generated bed. The user\'s own music file still works (popost video music own).';

/**
 * Whether an error of the music quote means the generator is off or out of reach. The quote never calls the generator,
 * so any UPSTREAM_ERROR on it (the platform answers 503 when music is switched off) says so, and so does a gateway's own
 * error page in front of the platform (a 502, 503 or 504 that is not the platform's envelope).
 */
export const musicUnavailable = (e: unknown): boolean =>
  e instanceof PopostApiError &&
  (e.code === 'UPSTREAM_ERROR' || (e.code === 'BAD_RESPONSE' && [502, 503, 504].includes(e.status ?? 0)));

/** Asks once for the price of `seconds` of music; a 503 is an answer (unavailable), never retried. Other refusals are thrown. */
export const musicOffer = async (rt: Runtime, seconds: number): Promise<MusicOffer> => {
  if (!connected(rt)) return { available: false, why: NO_ACCOUNT };
  try {
    return { available: true, quote: await quoteMusicTrack(rt, seconds) };
  } catch (e) {
    if (musicUnavailable(e)) return { available: false, why: UNAVAILABLE_NOW };
    throw e;
  }
};

/** What the reading proposes: a bed (the user's file, or the reference's own music), none, or ask (it cannot tell). Never generated music. */
export interface Proposal { music: 'own' | 'reference' | 'none' | 'ask'; says: string }

/** The lines for the user about keeping the reference's own music: what it is, that their own file goes first, and whose music it is. */
export const KEPT_SAYS = 'Music: the reference\'s own music, kept as the one bed of the video (its soundtrack has no spoken words, so nothing of its old words comes along); every clip is asked for without music. Free. If the user gives a music file of their own, it goes first instead.';
export const RIGHTS_SAYS = 'It is the original\'s music: post the video where that music may be used (the platforms\' sound libraries often have it), or give a file of your own.';

/**
 * The default plan (R2, R5): the user's own file first; else the reference's own music when it can be kept (music, no
 * spoken words over it); else none. Generated music is not among the choices: it follows only from the user's own
 * request. A reading that cannot tell (likely, unknown) proposes nothing until someone listens or the user says.
 */
export const proposal = (o: { reading?: Reading; ownFile: boolean }): Proposal => {
  const music = o.reading?.facts.music;
  if (o.ownFile) return { music: 'own', says: 'Music: the user\'s own file, as the one bed of the video.' };
  if (music === 'no') return { music: 'none', says: 'Music: none, as in the reference. A track is added only when the user gives a file of their own or asks for one.' };
  if (measuredOnly(o.reading)) return { music: 'reference', says: KEPT_SAYS + ' Nobody listened to it: the measurement finds a steady pulse through the sound and the transcript finds no spoken words, so the soundtrack is kept as it is. ' + RIGHTS_SAYS };
  if (music !== 'yes') return { music: 'ask', says: 'Music: the reading cannot tell whether the reference has music (' + (music ?? 'no reading') + '). Ask the user, or run describe with the sound analysis; until then no music is planned.' };
  if (keepable(o.reading)) return { music: 'reference', says: KEPT_SAYS + ' ' + RIGHTS_SAYS };
  return { music: 'none', says: 'Music: the reference has music under spoken words (' + spokenKinds(o.reading).join(', ') + '), so its soundtrack cannot be kept without them. Ask the user for a music file of their own (popost video music own); without one the video has no separate music track.' };
};

/** Why generated music is refused without the user's words. */
export const ONLY_ASKED = 'Generated music is made only when the user asks for it themselves, whatever the reference has (video-sound.md, R5). Do not propose it; when they did ask, record it with their words: popost video music plan --project <dir> --music generated --style "<genre, mood, tempo, instruments>" --asked "<their words>".';

/** Why the reference's own music cannot be kept, or undefined. Spoken words are never kept, whatever was asked. */
const referenceProblem = (reading: Reading, asked: string | undefined): string | undefined => {
  const spoken = spokenKinds(reading);
  if (spoken.length) return 'The reference speaks over its music (' + spoken.join(', ') + '): its soundtrack cannot be kept without its words, and they must not come into the new video. Plan the user\'s own file (--music own), or none.';
  if (reading.facts.music === 'no') return 'The reference has no music (' + reading.from + '): there is none to keep.';
  if (reading.facts.music === 'yes' || measuredOnly(reading) || asked?.trim()) return undefined;
  return 'The reading cannot tell whether the reference has music (' + reading.facts.music + '): listen first (describe with the sound analysis), or record it on the user\'s words: --asked "<their words>".';
};

/**
 * Why a chosen plan needs the user's words and does not have them (R5), or undefined. generated always does, with or
 * without a reading; none does only where the reference's own music can be kept; own never does (the user's file goes
 * first).
 */
export const departure = (music: MusicPlan['music'], reading: Reading | undefined, asked: string | undefined): string | undefined => {
  if (music === 'generated') return asked?.trim() ? undefined : ONLY_ASKED;
  if (music === 'own' || !reading) return undefined;
  if (music === 'reference') return referenceProblem(reading, asked);
  if (asked?.trim()) return undefined;
  if (music === 'none' && keepable(reading) && !measuredOnly(reading)) return 'The reference has music (' + reading.from + '): its plan is one bed (video-sound.md, R2), its own music kept (--music reference) unless the user gives a file of their own. Record none only when the user said so: --asked "<their words>".';
  return undefined;
};

/** follow: the bed stops where the reference's music does (the default); none: it plays straight through. */
export type BreaksChoice = 'follow' | 'none';

/**
 * The plan with its music breaks: none without a bed; off when the choice (else the kept plan) says none; else the
 * reading's breaks, or the ones the kept plan recorded when no reading is at hand.
 */
export const withBreaks = (plan: MusicPlan, o: { reading?: Reading; choice?: BreaksChoice; kept?: MusicPlan }): MusicPlan => {
  const { breaks: _b, breaksOff: _o, ...rest } = plan;
  // The reference's own soundtrack stops where its music does by itself.
  if (plan.music === 'none' || plan.music === 'reference') return rest;
  if (o.choice === 'none' || (o.choice === undefined && o.kept?.breaksOff)) return { ...rest, breaksOff: true };
  const breaks = o.reading ? o.reading.facts.musicBreaks ?? [] : o.kept?.breaks ?? [];
  return breaks.length ? { ...rest, breaks } : rest;
};

/**
 * The lines for the user about the breaks of a plan with a bed. dipsUnderSpeech: the dips the reading left out because
 * the reference has speech, said with them.
 */
export const breakLines = (plan: MusicPlan, dipsUnderSpeech = 0): string[] => {
  if (plan.music === 'none' || plan.music === 'reference') return [];
  if (plan.breaksOff) return ['Music breaks: off, the bed plays straight through the moments the reference\'s music stops (--breaks follow brings them back).'];
  const note = dipsUnderSpeech > 0 ? ['Music breaks: ' + speechNote(dipsUnderSpeech) + '.'] : [];
  if (!plan.breaks?.length) return note;
  return ['Music breaks: the bed stops where the reference\'s music does, at ' + breaksSaid(plan.breaks) + ' (seconds of the reference: template fill writes them as "gaps" of the music track, moved with the shots when it re-times the video to spoken lines, else at these times). --breaks none plays it straight through.', ...note];
};
