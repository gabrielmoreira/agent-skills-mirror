/**
 * The seconds a speaking clip is ordered for follow its lines. A video model fills the seconds it is given: a clip
 * ordered longer than its lines take comes back with pauses between the words and silence before and after them, a
 * timeline that follows the speech keeps those pauses, and the video grows by them. So, before a clip is paid for,
 * the seconds its lines need are worked out here and a clip ordered for more than that plus a tolerance is refused,
 * with the number to write (a clip near the shortest a model makes is let through: SHORTEST_ORDER).
 *
 * What the lines need: a short lead, every line at the speaking rate, a short gap between two lines and a short tail,
 * in whole seconds. In a video made from a template the lines also keep the reference's own times (their beats,
 * dialogue.ts), so a clip needs at least to the end of its last beat. The rate, in characters a second as spokenChars
 * counts them, is the first of these that exists:
 *   1. the delivery the user asked for ("pace" with "paceAsked" in the request's speech);
 *   2. what this project's clips of the same speaker were heard to do (speech-pace.ts): it calibrates itself;
 *   3. the reference speaker's pace, in a video made from a template;
 *   4. an ordinary pace for the language.
 * In a video made from a template a clip may also last as long as the reference's own shots do, from where the clip
 * starts to the end of the shot its last line begins in: there the reference held the picture after the words (a
 * gesture, a product shown), and the clips together are held to the reference elsewhere (reference-budget.ts).
 * A clip nobody speaks in, a clip whose every line is said off camera (footage under a narrator: its length is the
 * picture's) and a lip-synced one (its audio file says how long it is) are not looked at. Pure.
 */
import { error, warning } from '../project/check-common';
import { spokenChars, type Pace } from '../retarget/pace';
import type { Problem } from '../types';
import { clipZero, ESTIMATE, isDialogue, isFreeForm, ORDINARY_PACE, timedLines, wideLanguage, wideText, type BeatTimes, type DialogueSpeech } from './dialogue';

/** Characters a second of ordinary speech to a camera, for languages whose pace differs from their script's default. */
export const LANGUAGE_PACE: Readonly<Record<string, number>> = { zh: 5, yue: 5, ja: 7.5, ko: 6.5 };

/** What a user who asked for a slow delivery gets: this share of the rate that would hold otherwise. */
export const SLOW = 0.75;

/** A clip may be ordered this much longer than its lines need: a whole second (models take whole seconds), or this share of the need when that is more. */
export const BUDGET_SLACK = { seconds: 1, share: 0.15 } as const;

/**
 * A clip of up to this many seconds is never refused for its length: which lengths a model makes is the generator's
 * business, and this is near the shortest one makes (SHORT_CLIP of the request list).
 */
export const SHORTEST_ORDER = 5;

/** What a project's clips of one speaker were heard to do (speech-pace.ts). wide: counted in Han, kana or hangul. */
export interface MeasuredPace { speaker: string; wide: boolean; charactersPerSecond: number; clips: number }

export interface SpeechRate { charactersPerSecond: number; from: 'asked' | 'measured' | 'reference' | 'default'; /** measured: in how many clips. */ clips?: number }

/** The speech of a request the budget looks at, whichever form it was written in. */
interface Spoken { lines: { speaker: string; text: string }[]; language?: string; pace?: unknown; paceAsked?: unknown; dialogue?: DialogueSpeech }

const spokenOf = (speech: unknown): Spoken | undefined => {
  if (isDialogue(speech)) {
    const lines = speech.lines.filter((l) => l && typeof l.text === 'string' && typeof l.speaker === 'string');
    // Footage under a narrator: nobody is seen waiting for their words.
    if (lines.length && lines.every((l) => l.offscreen === true)) return undefined;
    return lines.length === speech.lines.length && lines.length ? { lines, language: speech.language, pace: speech.pace, paceAsked: speech.paceAsked, dialogue: speech } : undefined;
  }
  const plain = speech as { mode?: unknown; text?: unknown; speaker?: unknown; pace?: unknown; paceAsked?: unknown } | null | undefined;
  if (!plain || typeof plain !== 'object' || plain.mode !== 'native' || typeof plain.text !== 'string' || typeof plain.speaker !== 'string') return undefined;
  return { lines: [{ speaker: plain.speaker, text: plain.text }], pace: plain.pace, paceAsked: plain.paceAsked };
};

const r1 = (v: number): number => Math.round(v * 10) / 10;

/** The rate the lines of a clip are sized by. text: all its lines; speakers: who says them. */
export const speechRate = (o: { text: string; language?: string; speakers: readonly string[]; pace?: unknown; measured?: readonly MeasuredPace[]; reference?: Pace }): SpeechRate => {
  const wide = wideText(o.text);
  const tag = (o.language ?? '').trim().toLowerCase().split('-')[0] ?? '';
  const ordinary: SpeechRate = { charactersPerSecond: LANGUAGE_PACE[tag] ?? (wide ? ORDINARY_PACE.wide : ORDINARY_PACE.latin), from: 'default' };
  const heard = (o.measured ?? []).filter((m) => m.wide === wide && m.charactersPerSecond > 0 && o.speakers.includes(m.speaker));
  // Several speakers in one clip: the slowest of them sizes it.
  const slowest = heard.length ? heard.reduce((a, b) => (b.charactersPerSecond < a.charactersPerSecond ? b : a)) : undefined;
  const reference = o.reference && o.reference.charactersPerSecond > 0 && wideLanguage(o.reference.language) === wide ? o.reference : undefined;
  const base: SpeechRate = slowest ? { charactersPerSecond: slowest.charactersPerSecond, from: 'measured', clips: slowest.clips }
    : reference ? { charactersPerSecond: reference.charactersPerSecond, from: 'reference' } : ordinary;
  if (typeof o.pace === 'number' && o.pace > 0) return { charactersPerSecond: o.pace, from: 'asked' };
  if (o.pace === 'slow') return { charactersPerSecond: r1(base.charactersPerSecond * SLOW), from: 'asked' };
  return base;
};

export interface SpeechBudget {
  /** The whole seconds the lines need, and the most a clip of them may be ordered for. */
  needs: number;
  most: number;
  characters: number;
  rate: SpeechRate;
  /** Seconds to the end of the last line's slot, when the lines keep a template's beats or times written by hand. */
  slotsEnd?: number;
  /** Seconds from the clip's start to the end of the reference shot its last line begins in, in a video made from a template. */
  shotsEnd?: number;
}

/**
 * The seconds the reference's own shots last, from where the clip starts to the end of the shot its last beat begins
 * in. A beat that runs on over the cut earns nothing of the shot after it: that shot is another clip's.
 */
const shotsEndOf = (s: DialogueSpeech, times: BeatTimes | undefined): number | undefined => {
  const zero = clipZero(s, times);
  const starts = times ? s.lines.flatMap((l) => (l && Number.isInteger(l.beat) && times.beats[l.beat as number] ? [times.beats[l.beat as number]?.start ?? 0] : [])) : [];
  if (!times || zero === undefined || !starts.length) return undefined;
  const last = Math.max(...starts);
  const end = times.shots.find((start) => start > last) ?? times.frames;
  return end === undefined || end <= zero ? undefined : (end - zero) / times.fps;
};

/** What the lines of a request need; undefined for a request the budget does not look at (no native speech, or lines not yet in shape). */
export const speechBudget = (speech: unknown, o: { times?: BeatTimes; measured?: readonly MeasuredPace[] } = {}): SpeechBudget | undefined => {
  const s = spokenOf(speech);
  if (!s) return undefined;
  const text = s.lines.map((l) => l.text).join(' ');
  const characters = spokenChars(text).length;
  if (!characters) return undefined;
  const rate = speechRate({ text, language: s.language, speakers: [...new Set(s.lines.map((l) => l.speaker))], pace: s.pace, measured: o.measured, reference: o.times?.pace });
  const said = ESTIMATE.lead + characters / rate.charactersPerSecond + ESTIMATE.gap * (s.lines.length - 1);
  // Beats keep the reference's own times; times estimated for free-form lines are this module's to give, not a floor.
  const slots = s.dialogue && !isFreeForm(s.dialogue, o.times) ? timedLines(s.dialogue, o.times).flatMap((l) => (l ? [l.to] : [])) : [];
  const slotsEnd = slots.length ? Math.max(...slots) : undefined;
  const needs = Math.max(1, Math.ceil(Math.max(said, slotsEnd ?? 0) + ESTIMATE.tail - 1e-6));
  const shotsEnd = s.dialogue ? shotsEndOf(s.dialogue, o.times) : undefined;
  const most = Math.max(SHORTEST_ORDER, needs + Math.max(BUDGET_SLACK.seconds, Math.round(needs * BUDGET_SLACK.share)), Math.ceil((shotsEnd ?? 0) - 1e-6));
  return { needs, most, characters, rate, ...(slotsEnd !== undefined ? { slotsEnd } : {}), ...(shotsEnd !== undefined ? { shotsEnd: Math.round(shotsEnd * 100) / 100 } : {}) };
};

const RATE_SAID: Readonly<Record<SpeechRate['from'], (r: SpeechRate) => string>> = {
  asked: () => 'the delivery the user asked for',
  measured: (r) => 'what this speaker was heard to say in ' + (r.clips ?? 1) + ' clip' + (r.clips === 1 ? '' : 's') + ' of this project',
  reference: () => 'the pace of the reference\'s speaker',
  default: () => 'an ordinary pace for the language',
};

/** "about 6.8 characters a second (the pace of the reference's speaker)". */
export const rateSaid = (r: SpeechRate): string => 'about ' + r1(r.charactersPerSecond) + ' characters a second (' + RATE_SAID[r.from](r) + ')';

const SLOW_FIX = ' Only when the user asked for a slow delivery: add "pace": "slow" (or the characters a second) and "paceAsked": "<the user\'s words>" to "speech".';

/** What is wrong with "pace" and "paceAsked" of a request's speech. */
const paceProblems = (s: Spoken, at: string): Problem[] => {
  if (s.pace === undefined && s.paceAsked === undefined) return [];
  if (!(s.pace === 'slow' || (typeof s.pace === 'number' && s.pace > 0)))
    return [error(at + '.speech.pace', '"pace" is "slow" or the characters a second the user asked for; it is ' + JSON.stringify(s.pace) + '.', 'Write "pace": "slow", or remove "pace" and "paceAsked": the lines are then sized by how fast the speaker speaks.', ['slow', '<characters a second>'])];
  if (typeof s.paceAsked !== 'string' || !s.paceAsked.trim())
    return [error(at + '.speech.paceAsked', 'A delivery of the user\'s own choosing is kept with their words; "pace" has none.', 'Write "paceAsked": "<the user\'s words that asked for this delivery>", or remove "pace".')];
  return [];
};

/**
 * A speaking clip ordered for more seconds than its lines need. made: the file is there already (nothing more is paid
 * for it), so it is a warning to act on in the timeline, not a refusal.
 */
export const speechBudgetProblems = (r: { speech?: unknown; seconds?: unknown }, o: { at: string; times?: BeatTimes; measured?: readonly MeasuredPace[]; made?: boolean }): Problem[] => {
  const s = spokenOf(r.speech);
  if (!s) return [];
  const wrong = paceProblems(s, o.at);
  if (wrong.length) return wrong;
  const b = speechBudget(r.speech, o);
  if (!b || typeof r.seconds !== 'number' || r.seconds <= b.most) return [];
  const byBeats = b.slotsEnd !== undefined && b.slotsEnd + ESTIMATE.tail > ESTIMATE.lead + b.characters / b.rate.charactersPerSecond + ESTIMATE.gap * (s.lines.length - 1) + ESTIMATE.tail;
  const why = byBeats
    ? 'its last line ends ' + b.slotsEnd?.toFixed(2) + ' s into the clip'
    : 'its ' + b.characters + ' characters take ' + rateSaid(b.rate) + ', a short lead, gaps and tail included';
  const message = 'This speaking clip is ordered for ' + r.seconds + ' s; its line' + (s.lines.length === 1 ? ' needs ' : 's need ') + b.needs + ' s (' + why + '). A video model fills the seconds it is given with pauses and silence, and the video grows by them.';
  return o.made
    ? [warning(o.at + '.seconds', message + ' The clip is made already.', 'In the timeline, start it where its first word is and end its shot after its last (popost video speech-check measures them), so that the silence is not shown.')]
    : [error(o.at + '.seconds', message, 'Write "seconds": ' + b.needs + ' (up to ' + b.most + ' passes). What the person does without speaking (an action, a product shown) is a clip of its own without "speech", or the next shot.' + SLOW_FIX)];
};
