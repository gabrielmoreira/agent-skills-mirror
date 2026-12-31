/**
 * The built-in generator on popost.ai: `popost video generate video|image <request.json> <out-file>` keeps the
 * POPOST_GEN_CMD contract (index.ts) and makes the clip or picture through the popost.ai Open API, in the user's own
 * account (the key and address every platform command reads: POPOST_API_KEY or the file `popost auth set` wrote,
 * POPOST_BASE_URL), paid in credits. This file makes clips; cloud-image.ts makes pictures.
 *
 * A clip: the reference files are uploaded (POST /videos/uploads, then their bytes to the address it gives; the first
 * and last frame of a request the same way, sent as `frames` instead of `references`), the request is priced (POST
 * /videos/quote) and goes on only when the price is agreed: within --confirm --max-credits N (or POPOST_GEN_MAX_CREDITS,
 * which materials sets to what is left of its own --max-credits), or with --yes once the user has seen it. Otherwise
 * nothing is charged and ConfirmNeeded carries the price. In a project with an agreement (approved.ts) a clip that is
 * not one of the agreed clips is "unplanned": ConfirmNeeded with reason "unplanned", whatever the budget, until the
 * caller applies valid user authorization to that exact key (--approve-unplanned <key>). Then POST /videos/generations with the quote and an idempotency key
 * derived from the request, GET /videos/generations?id= every 10 s until the task ends, and the clip is downloaded
 * from the signed link of the task. With --no-wait (POPOST_GEN_NO_WAIT=1, which materials sets) a clip that is not done
 * once it is sent is reported as pending (StillMaking, exit code 4), and the same call later downloads it. Model and resolution come from the environment (POPOST_VIDEO_MODEL,
 * POPOST_VIDEO_RESOLUTION), never from the request; unset, the platform chooses.
 *
 * A retry never pays twice. What was sent for a request (its uploads, its quote, its task) is kept in a small record in
 * the task directory (`videos/<key>.json`). Run again, the request finds its task and waits for it or downloads it, and
 * an upload or a quote that is still valid is used again, so the same key always goes with the same body. Only a task
 * that failed (its credits were refunded) or whose result expired (the platform keeps it 7 days) is made again, under
 * the next key (`<key>.2`, ...).
 *
 * A picture (a frame or a reference) whose shape or size the model does not take is fitted before it is uploaded
 * (picture-fit.ts): padded, never cut, to the model's limits from GET /videos/models, or the defaults. The request key
 * holds the user's picture and the plan of its fit, so a later call finds the task without fitting it again.
 */
import { networkReason } from '../../core/error-text';
import { sha256, writeAtomic } from '../../core/util';
import { checkUrl, downloadResult, sniffImageMime, type PopostClient } from '../../providers/api';
import { creditsHelpEn, describeError } from '../../providers/api-errors';
import { isRecord, type JsonRecord } from '../../providers/base';
import { AmbiguousSubmitError, PopostApiError } from '../../providers/errors';
import { defaultTaskDir } from '../../providers/paths';
import { sleep, timeoutSignal } from '../../providers/time';
import type { Runtime } from '../../runtime';
import { readWav } from '../media/wav';
import { SILENT_WITH_SOUND } from '../sound/modes';
import { sendIdempotent } from '../submit-retry';
import { clipStanding, projectOf, recordClip, shortWhat, unplannedNext, type ClipGate, type UnplannedClip } from './approved';
import { ConfirmNeeded, StillMaking, type GenerateKind, type GenerateRequest, type PriceToConfirm } from './index';
import { failureLine, referencesSent, withPart, type Failure, type SentReferences } from './failure';
import { DEFAULT_PICTURE_LIMITS, fitKey, fitPicture, fitPlan, fitText, pictureLimitsOf, rangeText, shownSize, type FitPlan, type FittedPicture, type PictureLimits } from './picture-fit';

/**
 * A failure of the generator, with the exit code it ends with (1: refused or failed; 2: the request or the setup needs
 * fixing). failure: what the platform said of a request that failed for good, printed for materials (failure.ts).
 */
export class GenerateError extends Error {
  override name = 'GenerateError';
  constructor(
    message: string,
    readonly exitCode = 1,
    readonly failure?: Failure,
  ) {
    super(message);
  }
}

export interface CloudSettings {
  readonly videoModel?: string;
  readonly resolution?: string;
  readonly imageModel?: string;
  /** --confirm --max-credits N, else POPOST_GEN_MAX_CREDITS: the most this call may cost without asking. */
  readonly maxCredits?: number;
  /** POPOST_GEN_WAIT_MIN: how long a clip is waited for. */
  readonly waitMinutes: number;
  /** --no-wait or POPOST_GEN_NO_WAIT=1: a clip or picture that is not done once it is sent is reported as pending (StillMaking). */
  readonly noWait?: boolean;
  /** --yes: the user has agreed to the price. */
  readonly yes: boolean;
  /** Where the agreement of the clip is looked for (approved.ts); project undefined: the folders above the output file. */
  readonly gate: Omit<ClipGate, 'project'> & { readonly project?: string };
  /** POPOST_GEN_WHAT: the clip in its request's own words (materials), for the agreed list; else the prompt as sent. */
  readonly what?: string;
}

/** What the command line adds to the environment: --confirm --max-credits N, --yes, --approve-unplanned, --project. */
export interface CloudFlags {
  readonly yes: boolean;
  readonly noWait?: boolean;
  readonly maxCredits?: number;
  readonly approve?: readonly string[];
  readonly project?: string;
}

const MINUTE_MS = 60_000;
const POLL_MS = 10_000;
const DEFAULT_WAIT_MIN = 30;
const DEFAULT_SECONDS = 5;
const CREATE_TRIES = 3;
const CREATE_TIMEOUT_SEC = 120;
const UPLOAD_TIMEOUT_MS = 10 * MINUTE_MS;
const DOWNLOAD_TIMEOUT_SEC = 900;
const MAX_CLIP_BYTES = 1024 * 1024 * 1024;
export const RETRY_HINT = 'Run the same command again: it sends the same idempotency key, so it is never paid twice.';

const setting = (rt: Runtime, name: string): string | undefined => rt.env[name]?.trim() || undefined;

const numberSetting = (rt: Runtime, name: string, example: string): number | undefined => {
  const raw = setting(rt, name);
  if (raw === undefined) return undefined;
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0) throw new GenerateError(name + ' is a number, such as ' + example + '; it is "' + raw + '".', 2);
  return value;
};

/** The keys of a list written as "a,b c". */
const keysOf = (raw: string | undefined): string[] => (raw ?? '').split(/[\s,]+/).filter(Boolean);

/**
 * The settings of the environment and the command line; the request has no say in them. materials passes its part
 * through the environment: POPOST_GEN_MAX_CREDITS (what is left of its budget), POPOST_GEN_PROJECT, POPOST_GEN_FILE
 * and POPOST_GEN_REQUEST (the clip in the project and the hash of its request as written), POPOST_GEN_WHAT (the clip
 * in its request's own words, without the sentences materials adds), POPOST_GEN_APPROVE.
 */
export const cloudSettings = (rt: Runtime, flags: CloudFlags): CloudSettings => {
  const project = flags.project ?? setting(rt, 'POPOST_GEN_PROJECT');
  const [file, planned, what] = [setting(rt, 'POPOST_GEN_FILE'), setting(rt, 'POPOST_GEN_REQUEST'), setting(rt, 'POPOST_GEN_WHAT')];
  return {
    videoModel: setting(rt, 'POPOST_VIDEO_MODEL'),
    resolution: setting(rt, 'POPOST_VIDEO_RESOLUTION'),
    imageModel: setting(rt, 'POPOST_IMAGE_MODEL'),
    maxCredits: flags.maxCredits ?? numberSetting(rt, 'POPOST_GEN_MAX_CREDITS', '60'),
    waitMinutes: numberSetting(rt, 'POPOST_GEN_WAIT_MIN', '30') || DEFAULT_WAIT_MIN,
    yes: flags.yes,
    ...(flags.noWait || setting(rt, 'POPOST_GEN_NO_WAIT') === '1' ? { noWait: true } : {}),
    gate: { ...(project ? { project } : {}), ...(file ? { file } : {}), ...(planned ? { planned } : {}), approve: [...(flags.approve ?? []), ...keysOf(setting(rt, 'POPOST_GEN_APPROVE'))] },
    ...(what?.trim() ? { what: what.trim() } : {}),
  };
};

/**
 * Goes on only with the user's agreement to the price: within the budget of the call when one is set (--max-credits,
 * POPOST_GEN_MAX_CREDITS; --yes never passes it), else with --yes. A balance that cannot pay is said first: there is
 * nothing to agree to then. An unplanned clip is asked about next, whatever the budget.
 */
export const agreeToPrice = (s: CloudSettings, price: PriceToConfirm, unplanned?: UnplannedClip): void => {
  if (typeof price.balance === 'number' && price.balance < price.credits)
    throw new GenerateError('Not enough credits: this needs ' + price.credits + ' credits and the balance is ' + price.balance + '. Nothing was charged; popost account shows the balance. ' + creditsHelpEn() + '. [INSUFFICIENT_CREDITS]');
  if (unplanned) throw new ConfirmNeeded({ ...price, reason: 'unplanned', clip: unplanned }, unplannedNext(unplanned.key));
  if (s.maxCredits !== undefined ? price.credits <= s.maxCredits : s.yes) return;
  throw new ConfirmNeeded(
    price,
    s.maxCredits !== undefined
      ? 'This costs ' + price.credits + ' credits, more than the budget of this call (' + s.maxCredits + ' credits), so nothing was charged. Show the user the price with what it buys (confirm: model, resolution, seconds, aspect ratio); only if they agree, run again with --confirm --max-credits N (N: what is left of the agreed budget).'
      : 'This costs ' + price.credits + ' credits and nothing was charged: show the user the price with what it buys (confirm: model, resolution, seconds, aspect ratio), and run again with --confirm --max-credits N only after they agree.',
  );
};

/**
 * Rewrites canonical reference mentions (`@imageN`, `@videoN`, `@audioN`) to the dialect the target video model
 * actually binds in its prompt: Seedance 2.x uses `@图片N` / `@视频N` / `@音频N`; Wan 3.0 and HappyWan use
 * `图N` / `视频N` / `音频N` without `@`. Other models keep the canonical ASCII mentions as written.
 */
export const promptMentionsForModel = (prompt: string, model: string | undefined): string => {
  if (!model) return prompt;
  if (/^seedance-2/i.test(model)) {
    return prompt
      .replace(/@image(\d+)\b/gi, '@图片$1')
      .replace(/@video(\d+)\b/gi, '@视频$1')
      .replace(/@audio(\d+)\b/gi, '@音频$1');
  }
  if (/^(?:wan-3|happywan)(?:$|-)/i.test(model)) {
    return prompt
      .replace(/@image(\d+)\b/gi, '图$1')
      .replace(/@video(\d+)\b/gi, '视频$1')
      .replace(/@audio(\d+)\b/gi, '音频$1');
  }
  return prompt;
};

/** The idempotency key of a request: what it asks for, with its references by content. The same request, the same key. */
export const requestKey = (kind: GenerateKind, fields: JsonRecord): string => kind + '-' + sha256(JSON.stringify(fields));

// ---------- references ----------

export type MediaKind = 'image' | 'video' | 'audio';
type ListName = 'images' | 'videos' | 'audios';
const LISTS: readonly (readonly [MediaKind, ListName, string])[] = [
  ['image', 'images', 'a JPEG, PNG or WebP picture'],
  ['video', 'videos', 'an MP4 or MOV clip'],
  ['audio', 'audios', 'an MP3 or WAV sound'],
];

const has = (head: Uint8Array, from: number, text: string): boolean => String.fromCharCode(...head.subarray(from, from + text.length)) === text;

/** The type of a reference file by its first bytes (the extension is not trusted); null when the platform does not take it. */
export const mediaType = (kind: MediaKind, head: Uint8Array): string | null => {
  if (kind === 'image') {
    const mime = sniffImageMime(head);
    return mime === 'image/gif' ? null : mime;
  }
  if (kind === 'video') {
    if (has(head, 4, 'ftyp')) return has(head, 8, 'qt  ') ? 'video/quicktime' : 'video/mp4';
    return ['moov', 'mdat', 'wide', 'free'].some((box) => has(head, 4, box)) ? 'video/quicktime' : null;
  }
  if (has(head, 0, 'RIFF') && has(head, 8, 'WAVE')) return 'audio/wav';
  return has(head, 0, 'ID3') || (head[0] === 0xff && ((head[1] ?? 0) & 0xe0) === 0xe0) ? 'audio/mpeg' : null;
};

interface Reference {
  readonly kind: MediaKind;
  /** A frame the clip starts from or ends on, not a reference: sent as frames.first or frames.last. */
  readonly frame?: 'first' | 'last';
  readonly path: string;
  readonly name: string;
  /** What is uploaded: the user's bytes, or the fitted copy once fitReferences has made it. */
  readonly bytes: Uint8Array;
  readonly sha256: string;
  readonly mimeType: string;
  /** The sha256 of the user's file, which the request key holds. */
  readonly source: string;
  /** How a picture is fitted to the model before it is uploaded (picture-fit.ts); none: it goes as it is. */
  readonly fit?: FitPlan;
}

const readReference = async (rt: Runtime, kind: MediaKind, path: string, where: string, what: string): Promise<Reference> => {
  const name = rt.path.basename(path);
  const bytes = await rt.fs.readFile(path).catch(() => {
    throw new GenerateError('The reference file ' + path + ' cannot be read; nothing was sent.', 2);
  });
  const mimeType = mediaType(kind, bytes.subarray(0, 16));
  if (!mimeType) throw new GenerateError(name + ' in "' + where + '" is not ' + what + '; nothing was sent.', 2);
  const hash = sha256(bytes);
  return { kind, path, name, bytes, sha256: hash, mimeType, source: hash };
};

/** A reference in the request key: its content and, for a fitted picture, the fit (the same plan, the same key). */
const identity = (r: Reference): string => (r.fit ? r.source + ':' + fitKey(r.fit) : r.source);

/** Every picture with the fit the model needs (none for one it takes as it is); the bytes stay the user's until uploaded. */
const planFits = (refs: readonly Reference[], limits: PictureLimits): Reference[] =>
  refs.map((r) => {
    const shown = r.kind === 'image' ? shownSize(r.bytes) : undefined;
    const fit = shown ? fitPlan(shown[0], shown[1], limits) : undefined;
    return fit ? { ...r, fit } : r;
  });

/** What the result of the clip says of its fitted pictures. */
const fittedOf = (refs: readonly Reference[], limits: PictureLimits): FittedPicture[] =>
  refs.flatMap((r) => (r.fit ? [{ file: r.path, was: r.fit.from.join('x'), now: r.fit.canvas.join('x'), how: fitText(r.fit, limits) }] : []));

/** The fitted copies of the pictures that need one, made with ffmpeg in a scratch directory; the user's files are only read. */
const fitReferences = async (rt: Runtime, refs: readonly Reference[], limits: PictureLimits): Promise<Reference[]> => {
  const out: Reference[] = [];
  for (const r of refs) {
    if (!r.fit) {
      out.push(r);
      continue;
    }
    const fitted = await fitPicture(rt, r.path, r.mimeType, r.fit, limits).catch((e: unknown) => {
      const why = e instanceof Error ? e.message : String(e);
      throw new GenerateError(r.name + ' is ' + r.fit?.from.join('x') + ' and ' + rangeText(limits) + ': it is fitted before it is sent (padded, never cut), which needs ffmpeg. ' + why + ' Nothing was sent.', 2);
    });
    out.push({ ...r, ...fitted });
  }
  return out;
};

/**
 * The files of a request: its references, or the frames it starts from and ends on. The platform takes one or the
 * other (a model starts from a frame or follows references), so a request with both is refused here, before anything
 * is uploaded.
 */
const readReferences = async (rt: Runtime, request: GenerateRequest): Promise<Reference[]> => {
  const out: Reference[] = [];
  for (const [kind, list, what] of LISTS) for (const path of request[list] ?? []) out.push(await readReference(rt, kind, path, list, what));
  const { firstFrame, lastFrame } = request;
  if (firstFrame === undefined && lastFrame === undefined) return out;
  if (out.length) throw new GenerateError('"firstFrame" and "lastFrame" cannot be combined with "images", "videos" or "audios": a clip starts from a frame or follows references, not both. Nothing was sent.', 2);
  if (firstFrame === undefined) throw new GenerateError('"lastFrame" needs "firstFrame": the picture the clip starts from. Nothing was sent.', 2);
  const picture = 'a JPEG, PNG or WebP picture';
  return [
    { ...(await readReference(rt, 'image', firstFrame, 'firstFrame', picture)), frame: 'first' },
    ...(lastFrame === undefined ? [] : [{ ...(await readReference(rt, 'image', lastFrame, 'lastFrame', picture)), frame: 'last' as const }]),
  ];
};

// ---------- what was sent ----------

interface Upload {
  readonly uploadId: string;
  readonly expiresAt: string | null;
}

interface Quote {
  readonly quoteId: string;
  readonly expiresAt: string | null;
  /** The body that was priced: a generation must send the same. */
  readonly body: string;
  readonly price: PriceToConfirm;
}

/** The record of one request: its uploads by content, its quote, its task. */
interface Sent {
  readonly key: string;
  /** 1, and one more for every task that failed or expired. */
  readonly attempt: number;
  readonly uploads: Readonly<Record<string, Upload>>;
  readonly quote?: Quote;
  readonly taskId?: string;
  /** What the task was charged when it was made: what comes back when it fails (the platform refunds a failed task). */
  readonly paid?: number;
  /** The task whose failure (or expiry) a call has already reported: the next call makes a new attempt. */
  readonly told?: string;
}

const recordFile = (rt: Runtime, key: string): string => rt.path.join(defaultTaskDir(rt), 'videos', key + '.json');

const readRecord = async (rt: Runtime, file: string, key: string): Promise<Sent> => {
  const fresh: Sent = { key, attempt: 1, uploads: {} };
  const text = await rt.fs.readText(file).catch(() => undefined);
  if (text === undefined) return fresh;
  try {
    const data: unknown = JSON.parse(text);
    return isRecord(data) && data.key === key && typeof data.attempt === 'number' && isRecord(data.uploads) ? (data as unknown as Sent) : fresh;
  } catch {
    return fresh;
  }
};

const save = async (rt: Runtime, file: string, sent: Sent): Promise<Sent> => {
  await writeAtomic(rt, file, JSON.stringify({ schema: 'popost-video-generation.v1', ...sent }, null, 1) + '\n');
  return sent;
};

const keyOf = (sent: Sent): string => (sent.attempt > 1 ? sent.key + '.' + sent.attempt : sent.key);

/** Whether a time the platform gave is still more than marginMs away. */
const stillValid = (rt: Runtime, at: string | null | undefined, marginMs: number): boolean => typeof at === 'string' && Date.parse(at) - rt.now().getTime() > marginMs;

const text = (value: unknown): string | undefined => (typeof value === 'string' ? value : undefined);

// ---------- uploads ----------

const putBytes = async (rt: Runtime, ticket: JsonRecord, ref: Reference): Promise<void> => {
  const url = checkUrl(String(ticket.uploadUrl), 'uploadUrl');
  const headers = Object.fromEntries(Object.entries(isRecord(ticket.headers) ? ticket.headers : {}).map(([k, v]) => [k, String(v)]));
  if (!Object.keys(headers).some((k) => k.toLowerCase() === 'content-type')) headers['Content-Type'] = ref.mimeType;
  let response: Response;
  try {
    // The bytes go to the storage address as the ticket says, without the platform's key.
    response = await rt.fetch(url, { method: String(ticket.method || 'PUT').toUpperCase(), headers, body: ref.bytes as Uint8Array<ArrayBuffer>, signal: timeoutSignal(rt, UPLOAD_TIMEOUT_MS) });
  } catch (error) {
    throw new GenerateError('Uploading ' + ref.name + ' failed (' + networkReason(error, url) + '); nothing was charged. Run the command again.');
  }
  await response.body?.cancel().catch(() => undefined);
  if (!response.ok) throw new GenerateError('The storage service refused the upload of ' + ref.name + ' (HTTP ' + response.status + '); nothing was charged. Run the command again.');
};

const upload = async (rt: Runtime, client: PopostClient, ref: Reference): Promise<Upload> => {
  const ticket = await client.request('POST', '/videos/uploads', { body: { kind: ref.kind, mimeType: ref.mimeType, bytes: ref.bytes.length, sha256: ref.sha256 } });
  if (!isRecord(ticket) || typeof ticket.uploadId !== 'string' || typeof ticket.uploadUrl !== 'string')
    throw new GenerateError('popost.ai answered the upload of ' + ref.name + ' without an upload address; nothing was charged. Try again later.');
  await putBytes(rt, ticket, ref);
  return { uploadId: ticket.uploadId, expiresAt: text(ticket.expiresAt) ?? null };
};

/** Every reference uploaded; an upload of the same bytes that is kept for another hour is used again. */
const ensureUploads = async (rt: Runtime, client: PopostClient, refs: readonly Reference[], start: Sent, file: string): Promise<Sent> => {
  let sent = start;
  for (const ref of refs) {
    if (stillValid(rt, sent.uploads[ref.sha256]?.expiresAt, 60 * MINUTE_MS)) continue;
    sent = await save(rt, file, { ...sent, uploads: { ...sent.uploads, [ref.sha256]: await upload(rt, client, ref) } });
  }
  return sent;
};

// ---------- quote, task ----------

/** The body of the quote, and of the generation besides its prompt, quote id and key. */
const specOf = (s: CloudSettings, request: GenerateRequest, seconds: number, refs: readonly Reference[], sent: Sent, silent = false): JsonRecord => {
  const idOf = (r: Reference | undefined): string => sent.uploads[r?.sha256 ?? '']?.uploadId ?? '';
  const ids = (kind: MediaKind): string[] => refs.filter((r) => r.kind === kind && !r.frame).map(idOf);
  const references = Object.fromEntries(LISTS.map(([kind, list]) => [list, ids(kind)] as const).filter(([, list]) => list.length));
  const [first, last] = [refs.find((r) => r.frame === 'first'), refs.find((r) => r.frame === 'last')];
  return {
    ...(s.videoModel ? { model: s.videoModel } : {}),
    ...(s.resolution ? { resolution: s.resolution } : {}),
    seconds,
    ...(request.aspect ? { aspectRatio: request.aspect } : {}),
    ...(first ? { frames: { first: idOf(first), ...(last ? { last: idOf(last) } : {}) } } : {}),
    ...(Object.keys(references).length ? { references } : {}),
    // Only for a model that can make a clip without a sound track; the quote and the generation say the same.
    ...(silent ? { generateAudio: false } : {}),
  };
};

/** The price of the body: the recorded quote while it is valid for another minute, else a new one. */
const ensureQuote = async (rt: Runtime, client: PopostClient, body: JsonRecord, sent: Sent, file: string): Promise<Sent> => {
  const json = JSON.stringify(body);
  if (sent.quote?.body === json && stillValid(rt, sent.quote.expiresAt, MINUTE_MS)) return sent;
  const data = await client.request('POST', '/videos/quote', { body }).catch((error: unknown) => {
    if (!(error instanceof PopostApiError) || error.code !== 'VIDEO_OPTION_UNSUPPORTED') throw error;
    // The platform names the field a model does not take: a model without frames is said in so many words.
    if (body.frames && error.details.field === 'frames')
      throw new GenerateError('This video model does not take a first or last frame (popost video generate --models lists "frames" for each model): give the picture as a reference in "images" instead, or ask the user whether to use a model that takes frames (' + ASK_MODEL + '). Nothing was charged.', 1, { code: 'VIDEO_OPTION_UNSUPPORTED', retryable: false, reason: 'frames' });
    throw unsupported(error);
  });
  if (!isRecord(data) || typeof data.quoteId !== 'string' || typeof data.credits !== 'number')
    throw new GenerateError('popost.ai answered the quote without a quote id or a price; nothing was charged. Try again later.');
  const price: PriceToConfirm = {
    credits: data.credits,
    model: text(data.model),
    resolution: text(data.resolution),
    seconds: typeof data.seconds === 'number' ? data.seconds : undefined,
    aspectRatio: text(data.aspectRatio),
    balance: typeof data.balance === 'number' ? data.balance : null,
  };
  return save(rt, file, { ...sent, quote: { quoteId: data.quoteId, expiresAt: text(data.quoteExpiresAt) ?? null, body: json, price } });
};

interface Task {
  readonly id: string;
  readonly status: string;
  readonly credits?: unknown;
  readonly video?: { readonly url?: unknown; readonly bytes?: unknown };
  /** retryable: whether the same request may pass when it is sent again; reason: what the model said was wrong (without who carried it). */
  readonly error?: { readonly code?: unknown; readonly message?: unknown; readonly retryable?: unknown; readonly reason?: unknown };
}

const taskOf = (data: unknown): Task | undefined => (isRecord(data) && typeof data.id === 'string' && typeof data.status === 'string' ? (data as unknown as Task) : undefined);

/** One key and one body make one task at most: an unknown outcome is asked again (sendIdempotent), which finds out what happened. */
const createTask = (rt: Runtime, client: PopostClient, body: JsonRecord): Promise<Task> =>
  sendIdempotent(rt, async () => {
    const task = taskOf(await client.request('POST', '/videos/generations', { body, ambiguous: true, hint: RETRY_HINT, timeoutSec: CREATE_TIMEOUT_SEC }));
    if (task) return task;
    throw new AmbiguousSubmitError('popost.ai answered without a task, so whether it took the request is unknown. ' + RETRY_HINT);
  }, { tries: CREATE_TRIES, pauseMs: POLL_MS });

interface Job {
  readonly request: GenerateRequest;
  readonly seconds: number;
  readonly refs: readonly Reference[];
  /** The pictures the model takes: the planned fits are made with them before anything is uploaded. */
  readonly limits: PictureLimits;
  readonly file: string;
  /** The clip is made without a sound track (the request says audio: false and the model can). */
  readonly silent: boolean;
  /** Set when the clip is not one the user agreed to: it is asked about, whatever the budget. */
  readonly unplanned?: UnplannedClip;
  /** Called once the task is made, with the price it was made at. */
  readonly onPaid: (credits: number) => Promise<void>;
}

const submit = async (rt: Runtime, client: PopostClient, s: CloudSettings, job: Job, start: Sent): Promise<Task> => {
  let sent = start;
  // Only a request that is sent needs its fitted pictures: a call that finds its task makes none.
  const refs = await fitReferences(rt, job.refs, job.limits);
  for (let round = 1; ; round++) {
    sent = await ensureUploads(rt, client, refs, sent, job.file);
    const body = specOf(s, job.request, job.seconds, refs, sent, job.silent);
    sent = await ensureQuote(rt, client, body, sent, job.file);
    const quote = sent.quote as Quote;
    // Only the price was asked for (GenerateRequest.priceOnly): it is answered as a price to agree to, whatever the budget.
    if (job.request.priceOnly) throw new ConfirmNeeded(quote.price, 'This costs ' + quote.price.credits + ' credits. Only its price was asked for: nothing was made or charged.');
    agreeToPrice(s, quote.price, job.unplanned);
    try {
      const prompt = promptMentionsForModel(job.request.prompt, quote.price.model ?? s.videoModel);
      const task = await createTask(rt, client, { ...body, prompt, quoteId: quote.quoteId, idempotencyKey: keyOf(sent) });
      const paid = typeof task.credits === 'number' ? task.credits : quote.price.credits;
      await save(rt, job.file, { ...sent, taskId: task.id, paid });
      await job.onPaid(paid);
      return task;
    } catch (error) {
      // A quote that ran out while the user decided: priced again (and agreed again) once.
      if (round > 1 || !(error instanceof PopostApiError) || error.code !== 'QUOTE_EXPIRED') throw error;
      const { quote: _expired, ...rest } = sent;
      sent = rest;
    }
  }
};

const getTask = async (client: PopostClient, id: string): Promise<Task> => {
  const task = taskOf(await client.request('GET', '/videos/generations', { query: { id } }));
  if (!task) throw new PopostApiError('popost.ai answered without the task ' + id, { code: 'BAD_RESPONSE' });
  return task;
};

/** The task as it is now, or undefined when the platform no longer has it. */
const findTask = (client: PopostClient, id: string): Promise<Task | undefined> =>
  getTask(client, id).catch((error: unknown) => {
    if (error instanceof PopostApiError && error.code === 'NOT_FOUND') return undefined;
    throw error;
  });

const ENDED = ['succeeded', 'failed', 'expired'];
/** Answers that say nothing about the task: the next poll asks again. */
const PASSING = new Set(['NETWORK', 'BAD_RESPONSE', 'RATE_LIMITED', 'SERVICE_UNAVAILABLE', 'INTERNAL_ERROR', 'TIMEOUT', 'UPSTREAM_ERROR']);

const waitFor = async (rt: Runtime, client: PopostClient, first: Task, minutes: number): Promise<Task> => {
  const deadline = rt.now().getTime() + minutes * MINUTE_MS;
  let task = first;
  while (!ENDED.includes(task.status)) {
    if (rt.now().getTime() >= deadline)
      throw new GenerateError('The clip is still being made on popost.ai after ' + minutes + ' minutes (task ' + task.id + ', ' + task.status + '). Run the same command again later to pick it up: it is not paid twice. POPOST_GEN_WAIT_MIN waits longer.');
    await sleep(rt, POLL_MS);
    const last = task;
    task = await getTask(client, task.id).catch((error: unknown) => {
      if (error instanceof PopostApiError && PASSING.has(error.code ?? '')) return last;
      throw error;
    });
  }
  return task;
};

/**
 * The error of a task that ended without a clip, with what the agent should do next (failure.ts): a request the model
 * will never take is changed first, a refused voice sample is the user's decision, only a failure of the service may
 * pass later. sent: its record, for what the task was charged when it was made: a failed task is refunded, and the
 * failure says how much came back (materials gives it back to the budget of its call). had: the references of the
 * request, one of which a content refusal may be about.
 */
const ended = (task: Task, sent: Sent, had: SentReferences): GenerateError => {
  if (task.status === 'expired')
    return new GenerateError('The clip of task ' + task.id + ' was kept 7 days on popost.ai and has been deleted. Run the command again to make it again (it is priced again).');
  const code = text(task.error?.code) ?? 'GENERATION_FAILED';
  const reason = text(task.error?.reason)?.trim().slice(0, 400);
  const retryable = typeof task.error?.retryable === 'boolean' ? task.error.retryable : undefined;
  const refunded = sent.taskId === task.id ? (sent.paid ?? sent.quote?.price.credits) : undefined;
  const failure = withPart({ code, ...(retryable !== undefined ? { retryable } : {}), ...(reason ? { reason } : {}), ...(refunded !== undefined && refunded > 0 ? { refundedCredits: refunded } : {}) }, had);
  const message = text(task.error?.message);
  return new GenerateError(failureLine(failure, { other: describeError(code, message), ...(message ? { message } : {}), charged: 'refunded' }), 1, failure);
};

/**
 * A setting or a picture the quote refuses (VIDEO_OPTION_UNSUPPORTED with details { field, allowed }): the model will
 * never take the request as it is, and nothing was charged.
 */
const unsupported = (error: PopostApiError): GenerateError => {
  const field = text(error.details.field);
  const allowed = error.details.allowed;
  const reason = [field, allowed === undefined ? undefined : 'allowed: ' + JSON.stringify(allowed).slice(0, 200)].filter(Boolean).join(', ');
  const failure: Failure = { code: 'VIDEO_OPTION_UNSUPPORTED', retryable: false, ...(reason ? { reason } : {}) };
  return new GenerateError(failureLine(failure, { other: describeError(error.code, error.message), message: error.message, charged: 'nothing' }), 1, failure);
};

const fetchClip = async (rt: Runtime, client: PopostClient, done: Task, out: string): Promise<void> => {
  const labels = { what: 'the clip', retry: 'run the same command again: it downloads the clip without paying again' };
  let task = done;
  for (let tries = 1; ; tries++) {
    const url = task.video?.url;
    if (typeof url !== 'string') throw new GenerateError('popost.ai says the clip of task ' + task.id + ' is made but gives no link to it. Run the command again later.');
    try {
      const data = await downloadResult(rt, url, out, MAX_CLIP_BYTES, DOWNLOAD_TIMEOUT_SEC, labels);
      const bytes = task.video?.bytes;
      if (typeof bytes === 'number' && data.length !== bytes) {
        await rt.fs.rm(out);
        throw new PopostApiError('The clip arrived with ' + data.length + ' of its ' + bytes + ' bytes; ' + labels.retry, { code: 'DOWNLOAD_FAILED' });
      }
      return;
    } catch (error) {
      // A link that ran out: the task gives a new one.
      if (tries >= 2 || !(error instanceof PopostApiError) || error.code !== 'DOWNLOAD_FAILED') throw error;
      task = await getTask(client, task.id);
    }
  }
};

/** The agreement the clip is held to, when its project has one: the project of the settings, else the one above out. */
const gateOf = async (rt: Runtime, s: CloudSettings, out: string): Promise<ClipGate | undefined> => {
  const project = s.gate.project ?? (await projectOf(rt, out));
  if (!project) return undefined;
  const inside = rt.path.relative(project, out);
  const file = s.gate.file ?? (inside.startsWith('..') ? undefined : inside.split(rt.path.sep).join('/'));
  return { ...s.gate, project, ...(file ? { file } : {}) };
};

/**
 * What the platform says of the model a clip is made with: whether it can leave the sound track out, what reference
 * sounds it takes, and the pictures it takes (the defaults where its entry does not say).
 */
interface ModelFacts { audioOptional: boolean; maxReferenceAudios?: number; maxReferenceAudioSeconds?: number; pictures: PictureLimits }

/** The model is the platform's default unless the user names one (references/video.md, "Model"). */
const ASK_MODEL = 'set POPOST_VIDEO_MODEL only to a model the user names';

/** The facts of the model in use (POPOST_VIDEO_MODEL, else the platform's default); undefined when the list cannot be read or does not have it. */
const modelFacts = async (client: PopostClient, id: string | undefined): Promise<ModelFacts | undefined> => {
  const data = await client.request('GET', '/videos/models').catch(() => undefined);
  if (!isRecord(data) || !Array.isArray(data.models)) return undefined;
  const wanted = id ?? (typeof data.default === 'string' ? data.default : undefined);
  const model = data.models.find((m): m is JsonRecord => isRecord(m) && m.id === wanted);
  if (!model) return undefined;
  const count = (v: unknown): number | undefined => (typeof v === 'number' && v >= 0 ? v : undefined);
  const [sounds, seconds] = [count(model.maxReferenceAudios), count(model.maxReferenceAudioSeconds)];
  return { audioOptional: model.audioOptional === true, ...(sounds !== undefined ? { maxReferenceAudios: sounds } : {}), ...(seconds !== undefined ? { maxReferenceAudioSeconds: seconds } : {}), pictures: pictureLimitsOf(model) };
};

/** Seconds of a PCM WAV by its header; undefined for any other sound (its length is the platform's to check). */
const wavSeconds = (bytes: Uint8Array): number | undefined => {
  try { return readWav(bytes).seconds; } catch { return undefined; }
};

/** Reference sounds the model does not take are refused here, before anything is uploaded or priced. */
const checkReferenceSounds = (refs: readonly Reference[], facts: ModelFacts | undefined): void => {
  const sounds = refs.filter((r) => r.kind === 'audio');
  if (!sounds.length || !facts) return;
  if (facts.maxReferenceAudios !== undefined && sounds.length > facts.maxReferenceAudios)
    throw new GenerateError(facts.maxReferenceAudios === 0
      ? 'This video model takes no reference sounds, and the request has ' + sounds.length + ' in "audios" (a voice sample goes with every speaking clip of a registered voice, so that it speaks with the same voice in every clip). Ask the user whether to use a model that takes them (popost video generate --models lists "maxReferenceAudios"; ' + ASK_MODEL + ') or to go on without the voice sample; do not leave it out on your own. Nothing was sent.'
      : 'This video model takes at most ' + facts.maxReferenceAudios + ' reference sound' + (facts.maxReferenceAudios === 1 ? '' : 's') + ', and the request has ' + sounds.length + '. Nothing was sent.', 2);
  const total = sounds.reduce((n, r) => n + (wavSeconds(r.bytes) ?? 0), 0);
  if (facts.maxReferenceAudioSeconds !== undefined && facts.maxReferenceAudioSeconds > 0 && total > facts.maxReferenceAudioSeconds + 0.05)
    throw new GenerateError('The reference sounds of this request are ' + total.toFixed(1) + ' s together; this video model takes ' + facts.maxReferenceAudioSeconds + ' s in all. Cut each speaker\'s sample shorter (popost video voice sample <project> --speaker <id> --start S --end E), or ask the user whether to use a model that takes more (popost video generate --models; ' + ASK_MODEL + '). Nothing was sent.', 2);
};

/**
 * What a made clip says: what it cost, what this call charged (0 when it was paid before), its request key, and the
 * pictures that were fitted to the model before they were sent (picture-fit.ts).
 */
export interface MadeClip { credits?: number; chargedCredits: number; key: string; task: string; fitted?: FittedPicture[] }

/** A request read and checked against its model: its references (pictures with their fits), the limits, whether it is silent. */
interface Prepared { refs: Reference[]; limits: PictureLimits; silent: boolean; seconds: number; fitted: FittedPicture[] }

const prepare = async (rt: Runtime, client: PopostClient, s: CloudSettings, request: GenerateRequest): Promise<Prepared> => {
  const read = await readReferences(rt, request);
  // The model's own facts are read only when the request needs them: reference sounds to hold to its limits, a clip
  // without sound, or pictures to fit to what it takes.
  const facts = request.audio === false || read.some((r) => r.kind === 'audio' || r.kind === 'image') ? await modelFacts(client, s.videoModel) : undefined;
  checkReferenceSounds(read, facts);
  const limits = facts?.pictures ?? DEFAULT_PICTURE_LIMITS;
  const refs = planFits(read, limits);
  // A model that always makes a sound track is asked as usual; materials takes the track out of the file.
  const silent = request.audio === false && facts?.audioOptional === true;
  return { refs, limits, silent, seconds: request.seconds ?? DEFAULT_SECONDS, fitted: fittedOf(refs, limits) };
};

/**
 * A silent clip with a reference sound is stopped before it is priced or paid. Asked only for a clip that is not sent
 * yet: one that was paid for is still picked up.
 */
const refuseSilentVoice = (request: GenerateRequest): void => {
  if (request.audio === false && request.audios?.length) throw new GenerateError(SILENT_WITH_SOUND.message + ' ' + SILENT_WITH_SOUND.fix + ' Nothing was sent.', 2);
};

/** Makes the clip a request asks for at out, on popost.ai; resolves with the credits it cost and was charged now. */
export const makeClip = async (rt: Runtime, client: PopostClient, s: CloudSettings, request: GenerateRequest, out: string): Promise<MadeClip> => {
  const { refs, limits, silent, seconds, fitted } = await prepare(rt, client, s, request);
  const told = fitted.length ? { fitted } : {};
  const byContent = Object.fromEntries(LISTS.map(([kind, list]) => [list, refs.filter((r) => r.kind === kind && !r.frame).map(identity)]));
  // The frames join the key only when there are any, so a request without them keeps the key it always had.
  const frames = Object.fromEntries(refs.flatMap((r) => (r.frame ? [[r.frame + 'Frame', identity(r)]] : [])));
  const key = requestKey('video', { model: s.videoModel ?? null, resolution: s.resolution ?? null, prompt: promptMentionsForModel(request.prompt, s.videoModel), seconds, aspect: request.aspect ?? null, ...byContent, ...frames, ...(silent ? { generateAudio: false } : {}) });
  const file = recordFile(rt, key);
  let sent = await readRecord(rt, file, key);
  let task = sent.taskId ? await findTask(client, sent.taskId) : undefined;
  // A clip sent without waiting (noWait) that failed meanwhile is reported once, by the call that finds it out, as a
  // waiting call reports it; only the call after that makes a new attempt.
  if (task && sent.taskId && sent.told !== sent.taskId && (task.status === 'failed' || task.status === 'expired')) {
    await save(rt, file, { ...sent, told: sent.taskId });
    throw ended(task, sent, referencesSent(request));
  }
  if (sent.taskId && (!task || task.status === 'failed' || task.status === 'expired')) {
    // That attempt is over and nothing more comes of it: the next one has a key of its own.
    sent = { key, attempt: sent.attempt + 1, uploads: sent.uploads };
    task = undefined;
  }
  let charged = 0;
  if (!task) {
    refuseSilentVoice(request);
    // A new task is paid for: within a project's agreement only when the clip is one of the agreed clips.
    const gate = request.priceOnly ? undefined : await gateOf(rt, s, out);
    const standing = gate ? await clipStanding(rt, gate, key) : undefined;
    const what = shortWhat(s.what ?? request.prompt);
    const unplanned = standing === 'unplanned' ? { key, ...(gate?.file ? { file: gate.file } : {}), what, seconds, ...(request.aspect ? { aspect: request.aspect } : {}) } : undefined;
    const onPaid = async (credits: number): Promise<void> => {
      charged = credits;
      if (gate && (standing === 'plan' || standing === 'user')) await recordClip(rt, gate, { key, ...(gate.file ? { file: gate.file } : {}), what, seconds, credits, by: standing });
    };
    task = await submit(rt, client, s, { request, seconds, refs, limits, file, silent, onPaid, ...(unplanned ? { unplanned } : {}) }, sent);
  }
  // Sent and paid for, and not done yet: told as pending, and picked up by the same call later.
  if (s.noWait && !ENDED.includes(task.status))
    throw new StillMaking({ task: task.id, state: task.status, chargedCredits: charged, ...told }, 'The clip is being made on popost.ai (task ' + task.id + ', ' + task.status + '); it takes a few minutes. Run the same command again later to pick it up: it is not paid twice.');
  const done = await waitFor(rt, client, task, s.waitMinutes);
  if (done.status !== 'succeeded') {
    const record = await readRecord(rt, file, key);
    await save(rt, file, { ...record, told: done.id });
    throw ended(done, record, referencesSent(request));
  }
  await fetchClip(rt, client, done, out);
  return { ...(typeof done.credits === 'number' ? { credits: done.credits } : {}), chargedCredits: charged, key, task: done.id, ...told };
};

/**
 * What a clip would cost, and nothing else: its references are uploaded as for any quote (free), the request is priced
 * (POST /videos/quote), no task is looked up, made or waited for, and nothing is charged whatever the settings say.
 */
export const priceClip = async (rt: Runtime, client: PopostClient, s: CloudSettings, request: GenerateRequest): Promise<PriceToConfirm> => {
  refuseSilentVoice(request);
  const { refs: planned, limits, silent, seconds } = await prepare(rt, client, s, request);
  // A record of its own: pricing never touches the record of the clip that is made later.
  const key = 'price-' + sha256(JSON.stringify([s.videoModel ?? null, s.resolution ?? null, seconds, request.aspect ?? null, silent, planned.map((r) => [r.kind, r.frame ?? '', identity(r)])]));
  const file = recordFile(rt, key);
  const refs = await fitReferences(rt, planned, limits);
  const uploaded = await ensureUploads(rt, client, refs, await readRecord(rt, file, key), file);
  const sent = await ensureQuote(rt, client, specOf(s, request, seconds, refs, uploaded, silent), uploaded, file);
  return (sent.quote as Quote).price;
};

/**
 * GET /videos/models ({ models, default }): the models a clip can be made with, the platform's default marked
 * "default": true in the list (the one used while POPOST_VIDEO_MODEL is unset, which it stays unless the user names
 * another model).
 */
export const listModels = async (client: PopostClient): Promise<JsonRecord> => {
  const data = await client.request('GET', '/videos/models');
  if (!isRecord(data) || !Array.isArray(data.models)) throw new GenerateError('popost.ai answered without a list of video models. Try again later.');
  const marked = data.models.find((m): m is JsonRecord => isRecord(m) && m.default === true && typeof m.id === 'string');
  const byDefault = typeof data.default === 'string' ? data.default : marked ? (marked.id as string) : null;
  return {
    models: data.models.map((m) => (isRecord(m) && byDefault !== null && m.id === byDefault ? { ...m, default: true } : m)),
    default: byDefault,
    note: 'The model marked "default": true is the platform\'s default: clips are made with it while POPOST_VIDEO_MODEL is unset, and it stays unset unless the user names another model (say in the plan which model is used). POPOST_VIDEO_MODEL takes an id, POPOST_VIDEO_RESOLUTION one of its resolutions. "frames": true is a model that takes "firstFrame" and "lastFrame". "audioOptional": true is a model that makes a clip without a sound track for a request whose "sound" is "silent" (any other model\'s track is taken out of the file). "maxReferenceAudios" and "maxReferenceAudioSeconds" are the reference sounds it takes (the voice sample of a speaking clip). A picture (a frame or a reference) outside what the model takes (its picture limits where it lists them, else width/height from ' + DEFAULT_PICTURE_LIMITS.minRatio + ' to ' + DEFAULT_PICTURE_LIMITS.maxRatio + ' and sides of ' + DEFAULT_PICTURE_LIMITS.minSide + ' to ' + DEFAULT_PICTURE_LIMITS.maxSide + ' px) is padded, never cut, before it is sent; the clip\'s result says so ("fitted"). Every clip costs credits, and popost.ai keeps it 7 days.',
  };
};
