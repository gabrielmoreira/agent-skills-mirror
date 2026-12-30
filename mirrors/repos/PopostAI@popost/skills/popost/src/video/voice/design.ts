/**
 * `popost video voice design`: the voice of a speaker of AI clips, designed from a description. A video model gives a
 * speaker another voice in every clip unless the clip is told whose voice to use, so each speaker who speaks in more
 * than one clip has one voice before any clip is made (generate/voice-clips.ts). When the user gave no recording, the
 * voice is designed here: popost.ai makes a short sample from a description of the voice (who speaks: gender, age,
 * pitch, timbre, pace, manner, accent) and a line the sample says, in the language the speaker speaks. The sample is
 * one person and nothing else, which is what a reference sound has to be; it is registered as the speaker's voice
 * (origin 'designed') and goes to every clip in which they speak, the first included.
 *
 * It is a described voice, never a copy of a person: no recording is sent, and the description is of the character,
 * not "the voice of" a named real person. Paid like speech (wallet.ts): the price is printed first, and the same
 * description and line are never charged twice (the operation key is made from them).
 */
import type { Runtime } from '../../runtime';
import { PopostClient } from '../../providers/api';
import { isRecord } from '../../providers/base';
import { AmbiguousSubmitError } from '../../providers/errors';
import { operationKeyOf } from '../hosted-api';
import { withTempDir } from '../host';
import { sendIdempotent } from '../submit-retry';
import type { PriceItem, Wallet } from '../wallet';
import { audioSeconds } from './index';
import { downloadVoiceAudio } from './hosted';
import { forgetNarration } from './narration';
import { registerVoice, type DesignedVoice, type VoiceProfile } from './profile';
import { SAMPLE_FLOOR, SAMPLE_SECONDS, voiceSample } from './sample';

export interface DesignOptions { speaker: string; description: string; line: string; language?: string; take?: number }
export interface DesignResult { profile: VoiceProfile; sample: string; seconds: number; chargedCredits: number }

/** What the platform takes: a description of 1,000 characters and a line of 150. */
export const DESIGN_LIMITS = { description: 1000, line: 150 } as const;
/** A line is asked to be this long by the estimate: a designed voice often says it in two thirds of that, and a sample has a floor. */
export const LINE_SECONDS = 6;

const SYLLABLES = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/gu;
/** About how long a line takes to say: a quarter of a second a syllable character, 0.4 s a word of letters. */
export const lineSeconds = (line: string): number => {
  const syllables = line.match(SYLLABLES)?.length ?? 0;
  const words = line.replace(SYLLABLES, ' ').split(/[^\p{L}\p{N}']+/u).filter(Boolean).length;
  return Math.round((syllables * 0.25 + words * 0.4) * 10) / 10;
};

/** What is wrong with what a design was asked with, before anything is priced or paid. */
export const designProblem = (o: DesignOptions): string | undefined => {
  const description = o.description.trim(), line = o.line.trim();
  if (!/^[a-zA-Z0-9_-]+$/.test(o.speaker)) return 'Speaker id uses letters, numbers, _ and -.';
  if (!description) return '--describe says what the voice is like: gender, age, pitch, timbre, pace, manner, accent.';
  if (description.length > DESIGN_LIMITS.description) return '--describe is ' + description.length + ' characters; at most ' + DESIGN_LIMITS.description + '.';
  if (line.length > DESIGN_LIMITS.line) return '--line is ' + line.length + ' characters; at most ' + DESIGN_LIMITS.line + ' (about ' + SAMPLE_SECONDS.least + ' s of speech is what a sample needs).';
  const seconds = lineSeconds(line);
  if (seconds < LINE_SECONDS) return '--line is about ' + seconds.toFixed(1) + ' s of speech, and a voice is recognisable from a sample of ' + SAMPLE_SECONDS.least + ' s or more: give a line of about 8 s (30 Chinese characters or more, or 20 English words), one or two full sentences of the speaker\'s, not a string of short exclamations.';
  if (o.take !== undefined && !(Number.isInteger(o.take) && o.take >= 1 && o.take <= 20)) return '--take is a number from 1 to 20.';
  return undefined;
};

const client = (rt: Runtime) => new PopostClient(rt, { timeoutSec: 180 });
const body = (o: DesignOptions) => ({ description: o.description.trim(), text: o.line.trim(), ...(o.language ? { language: o.language } : {}), ...(o.take && o.take > 1 ? { take: o.take } : {}) });
const AGAIN = 'Run the same command again: the same description and line send the same operation key, which is never charged twice.';

/** What designing one voice costs (a free call). */
export const designPrice = async (rt: Runtime, o: DesignOptions): Promise<PriceItem[]> => {
  const data = await client(rt).request('GET', '/voices/design');
  if (!isRecord(data) || typeof data.credits !== 'number' || !Number.isSafeInteger(data.credits) || data.credits < 0) throw new Error('Invalid voice design quote.');
  return [{ kind: 'voice-design', what: 'a voice designed for ' + o.speaker, credits: data.credits }];
};

/** Designs the voice, registers it as the speaker's and cuts its sample; charged once, within `wallet`. */
export const designVoice = async (rt: Runtime, dir: string, o: DesignOptions, wallet: Wallet, credits: number): Promise<DesignResult> => {
  const problem = designProblem(o);
  if (problem) throw new Error(problem);
  if (!client(rt).hasKey()) throw new Error('Designing a voice needs a connected popost.ai account (popost auth login). When the user has a recording of the voice instead, register it: popost video voice add <project> --speaker ' + o.speaker + ' --file <recording> --mode native-reference.');
  wallet.reserve(credits, 'Designing the voice of ' + o.speaker);
  let charged = 0;
  try {
    const asked = body(o);
    const answer = await sendIdempotent(rt, async () => {
      const data = await client(rt).request('POST', '/voices/design', { body: { ...asked, operationKey: operationKeyOf({ design: 1, ...asked }), maxCredits: credits }, ambiguous: true, hint: AGAIN });
      if (!isRecord(data) || typeof data.audioUrl !== 'string' || typeof data.chargedCredits !== 'number') throw new AmbiguousSubmitError('popost.ai answered without the recording, so whether it made the voice is unknown. ' + AGAIN);
      return { audioUrl: data.audioUrl, chargedCredits: data.chargedCredits };
    });
    charged = answer.chargedCredits;
    return await withTempDir(rt, 'popost-voice-design-', async (temp) => {
      const wav = rt.path.join(temp, 'designed.wav');
      await downloadVoiceAudio(rt, answer.audioUrl, wav, 'Run the same command again: the voice is paid for, and the same description and line are downloaded again without a new charge.');
      const seconds = Math.round((await audioSeconds(rt, wav)) * 100) / 100;
      if (seconds < SAMPLE_FLOOR) throw new Error('The designed sample is ' + seconds.toFixed(1) + ' s, under the ' + SAMPLE_FLOOR + ' s a reference sound needs. Give a longer --line (about ' + SAMPLE_SECONDS.least + ' s of speech) and run it again; the longer line is a new design and is charged.');
      const designed: DesignedVoice = { description: asked.description, line: asked.text, ...(o.language ? { language: o.language } : {}) };
      const profile = await registerVoice(rt, dir, o.speaker, wav, 'native-reference', undefined, 'designed', undefined, designed);
      await forgetNarration(rt, dir, o.speaker);
      return { profile, sample: await voiceSample(rt, dir, profile), seconds, chargedCredits: charged };
    });
  } finally {
    wallet.settle(credits, charged);
  }
};
