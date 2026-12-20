/**
 * Word times for a catalog voice that gives none (a voice that is free for a limited time, `"wordTimes": false`): the
 * captions and cuts of a narration follow each word only when something hears the spoken voice. Who hears, in this
 * order: a transcriber on this machine (the user's own, or the local one once `popost video transcriber prepare` put it
 * here), at no charge; else popost.ai's transcription, at its ordinary price, which the command shows the user with the
 * rest of its price before anything is spoken. A balance that does not cover it, or a user who declines it
 * (--no-word-times), leaves the voice-over as it is: the captions are then spread over each line.
 */
import type { Runtime } from '../../runtime';
import { accountBalance, quoteTranscription } from '../hosted-api';
import { hearsFree, syllablesOf, transcriberKind } from '../speech';
import type { PriceItem } from '../wallet';
import { hasHostedVoice, selectHostedVoice } from './hosted';

export const PREPARE_HINT = 'popost video transcriber prepare puts a transcriber on this machine (a download of about 1 GB; --light about 170 MB) that times the words at no charge';

/** Syllables a second of a narration, on the slow side, and the pause between two lines: the estimate must not fall short. */
const SYLLABLES_A_SECOND = 3.2;
const LINE_PAUSE_SECONDS = 0.5;
/** The mixed voice is what is heard, pauses of the picture included: priced a quarter above the speech alone. */
const MARGIN = 1.25;

/** About how long `lines` last when spoken, in seconds: what the transcription of the voice will be priced on. */
export const estimatedSpeechSeconds = (lines: readonly string[]): number => {
  const spoken = lines.map((l) => l.trim()).filter(Boolean);
  const syllables = spoken.reduce((n, l) => n + syllablesOf(l), 0);
  return Math.max(1, Math.ceil((syllables / SYLLABLES_A_SECOND + spoken.length * LINE_PAUSE_SECONDS) * MARGIN));
};

export interface WordTimesPlan {
  /** What hearing the voice will cost: empty when a transcriber here hears it, or when nothing will. */
  items: PriceItem[];
  /** false: nothing hears the voice (declined, or the balance does not cover it): no transcriber is given to the speaking. */
  hear: boolean;
  /** For the command's notes: who times the words, or why nobody does and what would. */
  note?: string;
}

/** How the words of `lines` spoken in `voice` get their times. A voice that times its own words needs nothing. */
export const wordTimesPlan = async (rt: Runtime, lines: readonly string[], voice: string | undefined, o: { declined?: boolean } = {}): Promise<WordTimesPlan> => {
  if (!hasHostedVoice(rt) || !lines.some((l) => l.trim())) return { items: [], hear: true };
  const chosen = await selectHostedVoice(rt, voice);
  if (chosen.wordTimes !== false) return { items: [], hear: true };
  const name = 'The voice ' + chosen.name + ' gives no word times';
  const kind = await transcriberKind(rt);
  if (hearsFree(kind)) return { items: [], hear: true, note: name + ': a transcriber on this machine hears it, at no charge.' };
  const spread = 'the captions are spread over each line instead of following each word';
  if (kind !== 'hosted') return { items: [], hear: false, note: name + ' and nothing here can hear it: ' + spread + '. ' + PREPARE_HINT + '.' };
  const seconds = estimatedSpeechSeconds(lines);
  const credits = await quoteTranscription(rt, seconds);
  if (o.declined) return { items: [], hear: false, note: name + ', and timing them with popost.ai (about ' + credits + ' credits) was declined with --no-word-times: ' + spread + '.' };
  const balance = await accountBalance(rt);
  if (balance !== undefined && balance < credits)
    return { items: [], hear: false, note: name + ', and the balance (' + balance + ') does not cover timing them with popost.ai (about ' + credits + ' credits): ' + spread + '. Tell the user: ' + PREPARE_HINT + '; or with credits popost.ai times them.' };
  return { items: [{ kind: 'transcription', what: 'timing the words of the voice-over in ' + chosen.name + ' (about ' + seconds + ' s; this voice is free and gives no word times; ' + PREPARE_HINT + ', and --no-word-times goes without them)', seconds, credits }], hear: true };
};
