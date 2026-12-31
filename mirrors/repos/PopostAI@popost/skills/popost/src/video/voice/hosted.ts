import { assertSeparateAudio } from '../native-audio';
import type { Runtime } from '../../runtime';
import { sha256 } from '../../core/util';
import { PopostClient } from '../../providers/api';
import { isRecord } from '../../providers/base';
import { AmbiguousSubmitError, PopostApiError } from '../../providers/errors';
import { mapLimit } from '../host';
import { operationKeyOf, speechAnswerOf, type SpeechAnswer } from '../hosted-api';
import { runFfmpegOk } from '../media/ffmpeg';
import { downloadPaid } from '../paid-download';
import { sendIdempotent } from '../submit-retry';
import type { PriceItem, Wallet } from '../wallet';
import { keepLine, keptLine, type KeptLine } from './cache';
import type { Speaker } from './index';

const clip = (text: string): string => (text.length > 40 ? text.slice(0, 39) + '…' : text);

export interface HostedVoice {
  id: string; name: string; description: string; language: string; official: boolean;
  sampleUrl: string; defaultFor: 'male' | 'female' | null; cloneState: string;
  /** A voice the platform lists as free for a limited time says so with creditsPer1k 0; false below: what it lacks. */
  creditsPer1k?: number; wordTimes?: boolean; speedControl?: boolean;
  /** The free voice the platform puts first for a default (the free twin of its default voice), while it is free. */
  freeDefaultFor?: 'male' | 'female' | null;
  /** The paid voice of the same person, beside a free voice. */
  paidVoiceId?: string | null;
  /** A free voice made from the user's own recording: the services the recording is sent to when a line is spoken. */
  sharedWith?: string[];
}
/** What the user is told before a line is spoken with a free voice of their own: where their recording goes. */
export const recordingNote = (voice: HostedVoice): string | undefined =>
  voice.sharedWith?.length
    ? 'This free voice is the user\'s own: every line sends their recording to the service that speaks it (' + voice.sharedWith.join(', ') + '), and the terms of such a service may allow it to use the recording to improve its models. Tell the user this where you show them the voice and its price, before anything is spoken. ' + (voice.paidVoiceId ? 'The paid voice of the same recording (' + voice.paidVoiceId + ') does not go to these services: quote it when they prefer that.' : 'A paid voice does not go to these services.')
    : undefined;
const client = (rt: Runtime) => new PopostClient(rt, { timeoutSec: 180 });
export const hasHostedVoice = (rt: Runtime): boolean => client(rt).hasKey();
export const hostedVoicePage = async (rt: Runtime, scope = 'all', page = 1) => {
  const data = await client(rt).request('GET', '/voices', { query: { scope, page: String(page), pageSize: '100' } });
  if (!isRecord(data) || !Array.isArray(data.items) || typeof data.total !== 'number') throw new Error('Invalid voice catalog response.');
  return { items: data.items as HostedVoice[], total: data.total };
};
/**
 * The voice a selector names. `default-male` / `default-female`: the free voice the platform puts first for that
 * default while there is one (popost.ai lists the free voices to accounts with a current plan only), else its default
 * voice, which is paid and quoted first.
 * `paid-male` / `paid-female`: the default voice itself, which times every word and has a speed setting. Else an id.
 */
export const selectHostedVoice = async (rt: Runtime, selector = 'default-male'): Promise<HostedVoice> => {
  const key = selector.replace(/^popost:/, '');
  const gender = ['male', 'default-male', 'paid-male'].includes(key) ? 'male' : ['female', 'default-female', 'paid-female'].includes(key) ? 'female' : null;
  const paid = key.startsWith('paid-');
  let fallback: HostedVoice | undefined;
  for (let page = 1; ; page += 1) {
    const result = await hostedVoicePage(rt, 'all', page);
    if (gender) {
      const free = paid ? undefined : result.items.find((voice) => voice.freeDefaultFor === gender && voice.creditsPer1k === 0);
      if (free) return free;
      fallback ??= result.items.find((voice) => voice.defaultFor === gender);
      if (fallback && paid) return fallback;
    } else {
      const match = result.items.find((voice) => voice.id === key);
      if (match) return match;
    }
    if (!result.items.length || page * 100 >= result.total) break;
  }
  if (fallback) return fallback;
  throw new Error('The selected voice or configured default is unavailable. Run popost video voice list and choose an available voice. A free voice is listed only while the account has a current plan: when it was one, tell the user, and offer a paid voice (paid-male, paid-female) with its quote.');
};
export const quoteHostedVoice = async (rt: Runtime, voiceId: string, text: string): Promise<number> => {
  const result = await client(rt).request('POST', '/voices/quote', { body: { voiceId, text } });
  if (!isRecord(result) || typeof result.credits !== 'number' || !Number.isSafeInteger(result.credits) || result.credits < 0) throw new Error('Invalid voice quote.');
  return result.credits;
};
/**
 * The WAV at a signed link (a spoken line, a voice's sample), tried again after a failure on the way (paid-download.ts);
 * again: the last sentence of the error, what the user can do (a paid line says it is downloaded without a new charge).
 */
export const downloadVoiceAudio = async (rt: Runtime, url: string, out: string, again = 'Run the same command again.'): Promise<void> => {
  const bytes = await downloadPaid(rt, url, { what: 'the voice audio', again, maxBytes: 50 * 1024 * 1024 });
  const tag = (a: number, b: number) => String.fromCharCode(...bytes.subarray(a, b));
  if (tag(0, 4) !== 'RIFF' || tag(8, 12) !== 'WAVE' || bytes.length <= 44) throw new Error('The speech service did not return a WAV recording.');
  await rt.fs.writeFile(out, bytes);
};
export const hostedOperationKey = (voiceId: string, text: string, speed: number, out: string): string => operationKeyOf({ voiceId, text, speed, out });
const SPEECH_HINT = 'Run the same command again: the same line in the same voice sends the same operation key, which is never charged twice.';
const LINE_AGAIN = 'Run the same command again: the line is paid for, and the same line in the same voice is downloaded again without a new charge.';
/** The platform answers a key whose line it is still speaking as busy (RATE_LIMITED): a later try waits for it. */
const busy = (error: unknown): boolean => error instanceof PopostApiError && error.code === 'RATE_LIMITED';
/**
 * POST /voices/speech, charged once per operation key: an unknown outcome, or an answer without the recording, is asked
 * again with the same body (sendIdempotent) before it throws AmbiguousSubmitError.
 */
const speak = (rt: Runtime, body: Record<string, unknown>): Promise<SpeechAnswer> =>
  sendIdempotent(rt, async () => {
    const data = await client(rt).request('POST', '/voices/speech', { body, ambiguous: true, hint: SPEECH_HINT });
    try {
      return speechAnswerOf(data);
    } catch {
      throw new AmbiguousSubmitError('popost.ai answered without the recording, so whether it spoke the line is unknown. ' + SPEECH_HINT);
    }
  }, { stillWorking: busy });
/** How many lines popost.ai speaks for one command at once (and how many it prices at once); the order is kept. */
export const VOICE_JOBS = 4;
/** The line's words and its receipt beside out, the words removed when there are none (a clip never keeps another's). */
const writeLine = async (rt: Runtime, out: string, voice: HostedVoice, text: string, line: KeptLine): Promise<void> => {
  if (line.words?.length) await rt.fs.writeFile(out + '.words.json', JSON.stringify({ words: line.words }, null, 1) + '\n');
  else await rt.fs.rm(out + '.words.json');
  await rt.fs.writeFile(out + '.voice.json', JSON.stringify({ version: 1, voiceId: voice.id, text, operationKey: line.operationKey, audioSha256: sha256(line.audio), tool: 'popost-hosted-voice' }, null, 2));
};
const atSpeed = async (rt: Runtime, file: string, speed: number): Promise<void> => {
  const made = file.replace(/\.wav$/, '') + '.speed.wav';
  await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-i', file, '-af', 'atempo=' + speed, '-c:a', 'pcm_s16le', made]);
  await rt.fs.rename(made, file);
};
/** One line spoken by the platform, paid within `wallet` (reserved first: lines run side by side), and kept (cache.ts). */
const speakFresh = async (rt: Runtime, voice: HostedVoice, text: string, out: string, wallet: Wallet, speed: number, operationPath: string): Promise<number> => {
  const credits = await quoteHostedVoice(rt, voice.id, text);
  wallet.reserve(credits, 'Speaking "' + clip(text) + '" with popost.ai');
  let charged = 0;
  try {
    const operationKey = hostedOperationKey(voice.id, text, speed, operationPath);
    // A voice without a speed setting is spoken at its own speed and brought to the asked one here, its pitch kept.
    const own = voice.speedControl === false && speed !== 1;
    const result = await speak(rt, { voiceId: voice.id, text, operationKey, maxCredits: credits, speed: own ? 1 : speed });
    charged = result.chargedCredits;
    await downloadVoiceAudio(rt, result.audioUrl, out, LINE_AGAIN);
    if (own) await atSpeed(rt, out, speed);
    const line: KeptLine = { audio: await rt.fs.readFile(out), operationKey, ...(result.words.length ? { words: result.words.map(({ text: t, start, end }) => ({ text: t, start, end })) } : {}), ...(result.variant ? { variant: result.variant } : {}) };
    await writeLine(rt, out, voice, text, line);
    await keepLine(rt, voice.id, text, speed, line);
    noteVariant(rt, voice, line.variant);
    return charged;
  } finally {
    wallet.settle(credits, charged);
  }
};
/** Lines being spoken in this process, by voice, text and speed: the same line asked twice at once is spoken once. */
const speaking = new WeakMap<Runtime, Map<string, Promise<number>>>();
/** The variant each free voice was first heard in by this process, and the voices already reported as mixed. */
const heard = new WeakMap<Runtime, { first: Map<string, string>; told: Set<string> }>();
/** Says once per voice that its lines were not all spoken the same way: nobody hears that from the files' names. */
const noteVariant = (rt: Runtime, voice: HostedVoice, variant: string | undefined): void => {
  if (!variant) return;
  let state = heard.get(rt);
  if (!state) { state = { first: new Map(), told: new Set() }; heard.set(rt, state); }
  const first = state.first.get(voice.id);
  if (first === undefined) state.first.set(voice.id, variant);
  else if (first !== variant && !state.told.has(voice.id)) {
    state.told.add(voice.id);
    rt.stderr('The lines in the free voice ' + voice.name + ' were not all spoken by the same engine (one was busy), so they may not sound quite alike. Listen to them together. When it is audible, tell the user: a paid voice speaks every line alike (quote it first).\n');
  }
};
/**
 * Speaks text into the WAV at out and returns the credits charged. The platform's word times go beside it, as
 * <out>.words.json { "words": [{ "text", "start", "end" }] } in seconds from the start of the WAV (speakLines reads
 * them); an answer without them removes an older file there, so a clip never keeps the words of another. A line this
 * machine already has in the same voice and speed (cache.ts) is written from there: nothing sent, nothing charged.
 */
export const hostedSpeech = async (rt: Runtime, voice: HostedVoice, text: string, out: string, wallet: Wallet, speed = 1, operationPath = out): Promise<number> => {
  await assertSeparateAudio(rt, rt.project?.dir);
  const key = JSON.stringify([voice.id, text, speed]);
  let running = speaking.get(rt);
  if (!running) { running = new Map(); speaking.set(rt, running); }
  // Chained behind the same line in flight (set before any await), which then finds it kept.
  const before = running.get(key) ?? Promise.resolve(0);
  const work = before.catch(() => 0).then(async () => {
    const kept = await keptLine(rt, voice.id, text, speed);
    if (!kept) return speakFresh(rt, voice, text, out, wallet, speed, operationPath);
    await rt.fs.writeFile(out, kept.audio);
    await writeLine(rt, out, voice, text, kept);
    noteVariant(rt, voice, kept.variant);
    return 0;
  });
  running.set(key, work);
  try {
    return await work;
  } finally {
    if (running.get(key) === work) running.delete(key);
  }
};
/** popost.ai's speaker: the voice looked up once per selector, every line quoted and paid within `wallet` (wallet.ts). */
export const hostedSpeaker = (rt: Runtime, wallet: Wallet): Speaker => {
  const voices = new Map<string, Promise<HostedVoice>>();
  const voiceOf = (selector: string | undefined): Promise<HostedVoice> => {
    const known = voices.get(selector ?? '');
    if (known) return known;
    const looked = selectHostedVoice(rt, selector);
    voices.set(selector ?? '', looked);
    looked.catch(() => voices.delete(selector ?? ''));
    return looked;
  };
  return {
    remote: () => true,
    // Asked of the catalog: a voice that gives no word times is spoken line by line. An unknown selector fails at speak.
    timed: (voice) => voiceOf(voice).then((v) => v.wordTimes !== false, () => true),
    speak: async (text, out, options = {}) => {
      await hostedSpeech(rt, await voiceOf(options.voice), text, out, wallet, options.speed ?? 1);
    },
  };
};
/**
 * What speaking `lines` in `voice` at `speed` costs (free quotes, VOICE_JOBS at once), one item a line that has
 * words; a line this machine already has (cache.ts) costs nothing and says so.
 */
export const speechPrice = async (rt: Runtime, lines: readonly string[], voice?: string, speed = 1): Promise<PriceItem[]> => {
  const spoken = lines.map((l) => l.trim()).filter(Boolean);
  if (!spoken.length) return [];
  const chosen = await selectHostedVoice(rt, voice);
  return mapLimit(spoken, VOICE_JOBS, async (text): Promise<PriceItem> => {
    const what = '"' + clip(text) + '" in the voice ' + chosen.name;
    return (await keptLine(rt, chosen.id, text, speed)) ? { kind: 'speech', what: what + ' (spoken before: reused, no charge)', credits: 0 } : { kind: 'speech', what, credits: await quoteHostedVoice(rt, chosen.id, text) };
  });
};
