/**
 * A request that failed for good, as a generator tells it (the POPOST_GEN_CMD contract, index.ts): with a non-zero exit
 * code it may print one JSON line { "error": { "code", "retryable"?, "reason"?, "refundedCredits"? } } besides its line
 * on stderr. materials reads it to give a refunded clip's credits back to the budget of the call, and to tell the agent
 * what to change before the request is sent again.
 */

/**
 * code: the platform's code (CONTENT_REJECTED, VIDEO_REQUEST_REJECTED, UPSTREAM_ERROR, ...). retryable: whether the
 * same request may pass when it is sent again. reason: what the model said was wrong. refundedCredits: what was given
 * back for it (a clip paid when it was sent, refunded when it failed). sound: a content refusal of the request's
 * reference sound (the voice sample), as refusedSound decides.
 */
export interface Failure { code: string; retryable?: boolean; reason?: string; refundedCredits?: number; sound?: true }

/** The request failed and the generator said why (Failure). Its message is the generator's own line. */
export class GenerationFailed extends Error {
  override name = 'GenerationFailed';
  constructor(
    readonly failure: Failure,
    message: string,
  ) {
    super(message);
  }
}

/** The longest reason kept: the platform cuts its own at 400 characters. */
const REASON_CHARS = 400;

/** The failure a generator printed, with only the fields it is known to have; undefined when there is none. */
export const failureOf = (value: unknown): Failure | undefined => {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const v = value as Record<string, unknown>;
  if (typeof v.code !== 'string' || !v.code.trim()) return undefined;
  const refunded = typeof v.refundedCredits === 'number' && v.refundedCredits > 0 ? v.refundedCredits : undefined;
  const reason = typeof v.reason === 'string' && v.reason.trim() ? v.reason.trim().slice(0, REASON_CHARS) : undefined;
  return {
    code: v.code.trim(),
    ...(typeof v.retryable === 'boolean' ? { retryable: v.retryable } : {}),
    ...(reason ? { reason } : {}),
    ...(refunded !== undefined ? { refundedCredits: refunded } : {}),
    ...(v.sound === true ? { sound: true as const } : {}),
  };
};

/** Codes of a request the model will never take as it is: sent again unchanged, it fails again, and costs nothing. */
const REFUSED_REQUEST: ReadonlySet<string> = new Set(['VIDEO_REQUEST_REJECTED', 'VIDEO_OPTION_UNSUPPORTED']);

/** Words of a reason that name a sound of the request, and words that name another part of it. */
const SOUND_WORDS = /\b(?:audio|sound|voice|speech)s?\b|audio_url|音频|声音|语音|音色|配音/i;
const OTHER_WORDS = /\b(?:image|picture|photo|frame|prompt|text)s?\b|image_url|video_url|图片|图像|画面|提示词|文本|文字/i;

/**
 * Whether a content refusal is of the request's reference sound (the voice sample): its reason names a sound ("audit
 * block audio"), or the request had one and the reason names no other part of it (nor is there a reason at all).
 */
export const refusedSound = (f: Pick<Failure, 'code' | 'reason'>, hadSound: boolean): boolean =>
  f.code === 'CONTENT_REJECTED' && ((!!f.reason && SOUND_WORDS.test(f.reason)) || (hadSound && !(f.reason && OTHER_WORDS.test(f.reason))));

/** The failure with sound set when it is a refusal of the request's reference sound. */
export const withSound = (f: Failure, hadSound: boolean): Failure => (refusedSound(f, hadSound) ? { ...f, sound: true } : f);

/** What a failure asks of the agent: change the request, ask the user, change the prompt, or try again later. */
export type FailureKind = 'request' | 'sound' | 'content' | 'later' | 'other';

export const failureKind = (f: Failure): FailureKind => {
  if (REFUSED_REQUEST.has(f.code)) return 'request';
  if (f.code === 'CONTENT_REJECTED') return f.sound ? 'sound' : 'content';
  if (f.code === 'UPSTREAM_ERROR' || f.retryable === true) return 'later';
  return f.retryable === false ? 'request' : 'other';
};

/** The model is kept: changing it is the user's choice (references/video-tools.md, "The model"). */
const KEEP_MODEL = 'Keep the model: another one is used only when the user names it.';

/** What to do next, for the agent that reads it; a request that cannot pass is never told to try again later. */
const NEXT: Readonly<Record<FailureKind, string>> = {
  request: 'Running it again unchanged fails again. First change what the reason names: a reference picture or frame of a shape or size the model does not take, a reference sound or clip it does not take, or a setting it does not have (seconds, aspect ratio, resolution; popost video generate --models lists what the model takes). ' + KEEP_MODEL,
  sound: 'The model\'s content check refused the reference sound: the voice sample that keeps the speaker\'s voice the same in every clip. That changes how the video sounds, so stop and ask the user which they want: another voice sample (popost video voice sample with another stretch, or another recording of theirs) or another model (one they name). Do not leave the voice reference out or change the voice on your own: the clips would speak with different voices.',
  content: 'The same request would be refused again. Change the wording of the prompt (for example, leave out the names of brands, characters and well-known works); ask the user before changing or leaving out a picture of theirs.',
  later: 'It was a failure of the service, not of the request: the same request may pass when it is run again later (a new attempt, priced again).',
  other: 'Read the reason; running the command again makes a new attempt, priced again.',
};

export const nextAfter = (f: Failure): string => NEXT[failureKind(f)];

/** What failed, in a few words, for the codes a clip fails with; undefined for another code. */
const WHAT: Readonly<Record<string, string>> = {
  VIDEO_REQUEST_REJECTED: 'the video model does not take this request as it is',
  VIDEO_OPTION_UNSUPPORTED: 'the video model does not take this request as it is',
  CONTENT_REJECTED: 'the model\'s content check refused it',
  UPSTREAM_ERROR: 'the generation service failed for now',
};

/**
 * The line a failed clip is told in: what failed and why (the reason as given, else the platform's message), what was
 * charged, and what to do next. o.other: the words for a code this file does not know (describeError's, ending with
 * the code); o.message: the platform's own message, said only when there is no reason.
 */
export const failureLine = (f: Failure, o: { other: string; message?: string; charged: 'refunded' | 'nothing' }): string => {
  const why = f.reason ?? (o.message?.trim().slice(0, REASON_CHARS) || undefined);
  const what = WHAT[f.code] ? WHAT[f.code] + (why ? ' (' + why + ')' : '') + ' [' + f.code + ']' : o.other;
  const money = o.charged === 'refunded' ? 'Its credits were refunded, so nothing was charged.' : 'Nothing was charged.';
  return 'The clip could not be made: ' + what + '. ' + money + ' ' + nextAfter(f);
};

/** The codes of a failed clip whose advice is known (failure.ts), as a generator's message may name them: "... [CONTENT_REJECTED]". */
const KNOWN_FAILURE = /\[(CONTENT_REJECTED|VIDEO_REQUEST_REJECTED|VIDEO_OPTION_UNSUPPORTED|UPSTREAM_ERROR)\]/;

/**
 * Why a material could not be made, and what to do next. A generator that said why (failure) is told by its code and
 * reason, with the credits that came back; one that only named a known code in its message is advised by that code.
 * The advice (failure.ts) never tells a request the model will never take to be sent again unchanged, and a refused
 * voice sample stops for the user. hadSound: the request had reference sounds.
 */
export const failedProblem = (m: { error?: string; failure?: Failure }, hadSound: boolean): { message: string; fix: string } => {
  const named = m.error?.match(KNOWN_FAILURE)?.[1];
  const f = m.failure ?? (named ? withSound({ code: named }, hadSound) : undefined);
  const money = m.failure?.refundedCredits ? ' Its ' + m.failure.refundedCredits + ' credits were refunded.' : '';
  const message = m.failure?.reason ? 'It could not be made [' + m.failure.code + ']: ' + m.failure.reason + '.' + money : 'It could not be made: ' + m.error;
  return { message, fix: f ? nextAfter(f) : 'Read the message; a request that was refused cost nothing. Run the command again to make only what is missing.' };
};
