/**
 * A request that failed for good, as a generator tells it (the POPOST_GEN_CMD contract, index.ts): with a non-zero exit
 * code it may print one JSON line { "error": { "code", "retryable"?, "reason"?, "refundedCredits"? } } besides its line
 * on stderr. materials reads it to give a refunded clip's credits back to the budget of the call, and to tell the agent
 * what to change before the request is sent again.
 */

/**
 * code: the platform's code (CONTENT_REJECTED, VIDEO_REQUEST_REJECTED, UPSTREAM_ERROR, ...). retryable: whether the
 * same request may pass when it is sent again. reason: what the model said was wrong. refundedCredits: what was given
 * back for it (a clip paid when it was sent, refunded when it failed). For a content refusal, as refusedPart decides:
 * sound, it is of the request's reference sound (the voice sample); refused, it is of a reference picture or clip, or
 * of a reference the model did not name ("unnamed"); files, the references it can be.
 */
export interface Failure { code: string; retryable?: boolean; reason?: string; refundedCredits?: number; sound?: true; refused?: RefusedReference; files?: string[] }
export type RefusedReference = 'picture' | 'clip' | 'unnamed';

/** The references a request was sent with, by the names the agent knows them by. */
export interface SentReferences { pictures: readonly string[]; clips: readonly string[]; sounds: readonly string[] }

/** The references of a request as its lists name them. */
export const referencesSent = (r: { images?: readonly string[]; videos?: readonly string[]; audios?: readonly string[]; firstFrame?: string; lastFrame?: string } | undefined): SentReferences => ({
  pictures: [...(r?.images ?? []), ...(r?.firstFrame ? [r.firstFrame] : []), ...(r?.lastFrame ? [r.lastFrame] : [])], clips: r?.videos ?? [], sounds: r?.audios ?? [],
});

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
    ...(v.refused === 'picture' || v.refused === 'clip' || v.refused === 'unnamed' ? { refused: v.refused } : {}),
    ...(Array.isArray(v.files) && v.files.length && v.files.every((f) => typeof f === 'string') ? { files: v.files as string[] } : {}),
  };
};

/** Codes of a request the model will never take as it is: sent again unchanged, it fails again, and costs nothing. */
const REFUSED_REQUEST: ReadonlySet<string> = new Set(['VIDEO_REQUEST_REJECTED', 'VIDEO_OPTION_UNSUPPORTED']);

/** Words of a reason that name a part of the request. A bare "video" is most often the clip asked for, not a reference. */
const SOUND_WORDS = /\b(?:audio|sound|voice|speech)s?\b|audio_url|音频|声音|语音|音色|配音/i;
const PICTURE_WORDS = /\b(?:image|picture|photo|frame)s?\b|image_url|图片|图像|画面/i;
const CLIP_WORDS = /video_url|\b(?:reference|input) (?:video|clip)s?\b|参考视频|输入视频/i;
const PROMPT_WORDS = /\b(?:prompt|text)s?\b|提示词|文本|文字/i;

/**
 * Which reference a content refusal is of. The reason decides when it names a part of the request ("audit block
 * audio"). When it names none, a request whose only references are sounds was refused for its sound; one that had
 * pictures or clips as well was refused for a reference nobody named: calling it the voice then sends the user to
 * change a voice that passes, again and again. undefined: the prompt, or no way to tell.
 */
export const refusedPart = (f: Pick<Failure, 'code' | 'reason'>, had: SentReferences): 'sound' | RefusedReference | undefined => {
  if (f.code !== 'CONTENT_REJECTED') return undefined;
  const reason = f.reason ?? '';
  const named = [SOUND_WORDS.test(reason) ? 'sound' as const : undefined, PICTURE_WORDS.test(reason) && had.pictures.length ? 'picture' as const : undefined, CLIP_WORDS.test(reason) && had.clips.length ? 'clip' as const : undefined].filter((x) => x !== undefined);
  // A reason that names several parts (a list of what was sent) names none of them as the refused one.
  if (named.length > 1) return 'unnamed';
  if (named[0]) return named[0];
  if (PICTURE_WORDS.test(reason) || CLIP_WORDS.test(reason)) return undefined;
  if (PROMPT_WORDS.test(reason) || !had.sounds.length) return undefined;
  return had.pictures.length || had.clips.length ? 'unnamed' : 'sound';
};

/** The failure with what a content refusal is of, and the files it can be; one that says it already is left as it is. */
export const withPart = (f: Failure, had: SentReferences): Failure => {
  if (f.sound || f.refused) return f;
  const part = refusedPart(f, had);
  if (!part) return f;
  const files = part === 'sound' ? had.sounds : part === 'picture' ? had.pictures : part === 'clip' ? had.clips : [...had.pictures, ...had.clips, ...had.sounds];
  return { ...f, ...(part === 'sound' ? { sound: true as const } : { refused: part }), ...(files.length ? { files: [...files] } : {}) };
};

/** What a failure asks of the agent: change the request, ask the user, change the prompt, or try again later. */
export type FailureKind = 'request' | 'sound' | 'picture' | 'unnamed' | 'content' | 'later' | 'other';

export const failureKind = (f: Failure): FailureKind => {
  if (REFUSED_REQUEST.has(f.code)) return 'request';
  if (f.code === 'CONTENT_REJECTED') return f.sound ? 'sound' : f.refused === 'unnamed' ? 'unnamed' : f.refused ? 'picture' : 'content';
  if (f.code === 'UPSTREAM_ERROR' || f.retryable === true) return 'later';
  return f.retryable === false ? 'request' : 'other';
};

/** The model is kept: changing it is the user's choice (references/video-tools.md, "The model"). */
const KEEP_MODEL = 'Keep the model: another one is used only when the user names it.';

/** What to do next, for the agent that reads it; a request that cannot pass is never told to try again later. */
const NEXT: Readonly<Record<FailureKind, string>> = {
  request: 'Running it again unchanged fails again. First change what the reason names: a reference picture or frame of a shape or size the model does not take, a reference sound or clip it does not take, or a setting it does not have (seconds, aspect ratio, resolution; popost video generate --models lists what the model takes). ' + KEEP_MODEL,
  sound: 'The model\'s content check refused the reference sound: the voice sample that keeps the speaker\'s voice the same in every clip. That changes how the video sounds, so stop and ask the user which they want: another voice sample (popost video voice sample with another stretch, or another recording of theirs) or another model (one they name). Do not leave the voice reference out or change the voice on your own: the clips would speak with different voices.',
  picture: 'The model\'s content check refused a reference picture or clip, not the voice and not the words: keep those as they are. Open the file and look at it: is it the person or thing it is named for, and does it show captions, a title, brand marks, a poster or a screen with other people? Then send another one of the same person or thing (another frame, or a closer crop without those). Ask the user before changing or leaving out a picture of theirs. The same file is refused again.',
  unnamed: 'The model\'s content check refused one of the references and did not say which. Do not take it for the voice: find it first. A reference that went with a clip that was made is not the one; one that is in every refused request and in none that was made is. Open the pictures: each must be the person or thing it is named for, without captions, a title, brand marks, a poster or a screen with other people; that is refused more often than a voice. Then change that one reference only, and ask the user before changing or leaving out a picture or a voice of theirs.',
  content: 'The same request would be refused again. Change the wording of the prompt (for example, leave out the names of brands, characters and well-known works); ask the user before changing or leaving out a picture of theirs.',
  later: 'It was a failure of the service, not of the request: the same request may pass when it is run again later (a new attempt, priced again).',
  other: 'Read the reason; running the command again makes a new attempt, priced again.',
};

/** The files a refusal can be of, by name. */
const filesSaid = (f: Failure): string => {
  const names = [...new Set((f.files ?? []).map((p) => p.split(/[\\/]/).pop() ?? p))];
  return names.length ? (f.refused === 'unnamed' ? ' The references of this request: ' : ' It was sent with: ') + names.join(', ') + '.' : '';
};

export const nextAfter = (f: Failure): string => NEXT[failureKind(f)] + (f.sound || f.refused ? filesSaid(f) : '');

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
 * voice sample stops for the user. had: the references the request was sent with.
 */
export const failedProblem = (m: { error?: string; failure?: Failure }, had: SentReferences): { message: string; fix: string } => {
  const named = m.error?.match(KNOWN_FAILURE)?.[1];
  const f = m.failure ?? (named ? withPart({ code: named }, had) : undefined);
  const money = m.failure?.refundedCredits ? ' Its ' + m.failure.refundedCredits + ' credits were refunded.' : '';
  const message = m.failure?.reason ? 'It could not be made [' + m.failure.code + ']: ' + m.failure.reason + '.' + money : 'It could not be made: ' + m.error;
  return { message, fix: f ? nextAfter(f) : 'Read the message; a request that was refused cost nothing. Run the command again to make only what is missing.' };
};
