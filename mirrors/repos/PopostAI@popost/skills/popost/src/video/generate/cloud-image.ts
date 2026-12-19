/**
 * Pictures for the built-in generator (cloud.ts), on the platform's image path, as `popost image run` uses it: the
 * picture is priced (POST /images/quote) and made only with the user's agreement to the price, under an idempotency key
 * derived from the request and with the agreed price as its maxCredits. The model comes from POPOST_IMAGE_MODEL (unset:
 * the platform's default), never from the request. The picture is written in the format the extension of the output
 * file asks for, converted with ffmpeg when the platform made another one.
 *
 * Without noWait the picture is waited for (POST /images/generations). With noWait (--no-wait, POPOST_GEN_NO_WAIT=1,
 * which materials sets) it is sent to the task endpoint (POST /images/tasks): a picture that is not done once it is sent
 * is reported as pending (StillMaking, exit code 4), and the same call later downloads it. What was sent for a request
 * is kept in a small record in the task directory (`pictures/<key>.json`): run again, the request finds its task, waits
 * for it or downloads it, and is not paid twice. A task that failed is reported once, by the call that finds it out; the
 * call after that sends the request again under the same key, and the platform decides: a failure it refunded and may
 * retry starts a new generation, any other answers its refusal again (the request has to change first).
 */
import { sha256File, writeAtomic } from '../../core/util';
import { isRecord, type JsonRecord } from '../../providers/base';
import { AmbiguousSubmitError } from '../../providers/errors';
import { defaultTaskDir } from '../../providers/paths';
import { failureText, isTransient, refundText } from '../../providers/popost-async';
import { GENERATION_TIMEOUT_SEC, PopostProvider, type PopostQuote } from '../../providers/popost';
import { sleep } from '../../providers/time';
import type { Runtime } from '../../runtime';
import { runFfmpegOk } from '../media/ffmpeg';
import { agreeToPrice, GenerateError, requestKey, RETRY_HINT, type CloudSettings } from './cloud';
import { StillMaking, type GenerateRequest, type PriceToConfirm } from './index';

const PICTURE_TYPES: Readonly<Record<string, string>> = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' };
/** How often a picture that is being made is looked at while a call waits for it. */
const POLL_MS = 5_000;

/** POPOST_IMAGE_MODEL is the user's own choice: it may differ from a default the private config pins. */
const withModel = (config: JsonRecord, model: string): JsonRecord => ({
  ...config,
  providerOverrides: [...(Array.isArray(config.providerOverrides) ? config.providerOverrides : []), { provider: 'popost', model }],
});

/** Moves the picture of the task to out, in the format out asks for. */
const place = async (rt: Runtime, provider: PopostProvider, taskId: string, out: string, wanted: string): Promise<void> => {
  const dir = out + '.parts';
  try {
    const [first] = await provider.materialize(taskId, dir);
    const from = typeof first?.localPath === 'string' ? first.localPath : undefined;
    if (!from) throw new GenerateError('popost.ai made the picture (task ' + taskId + ') but gave no file of it. Try again later.');
    if (first?.mimeType === wanted) return await rt.fs.rename(from, out);
    const converted = rt.programs
      ? await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-i', from, '-frames:v', '1', ...(wanted === 'image/jpeg' ? ['-q:v', '2'] : []), out]).then(() => true, () => false)
      : false;
    if (converted) return;
    // Nothing here converts it: the picture is kept as it was made (browsers and ffmpeg read a picture by its bytes).
    await rt.fs.rename(from, out);
    rt.stderr('note: popost.ai made a ' + String(first?.mimeType) + ' picture and it could not be converted here; ' + rt.path.basename(out) + ' holds it as it was made.\n');
  } finally {
    await rt.fs.rm(dir);
  }
};

// ---------- what was sent ----------

/** The record of a picture sent without waiting: its task, what it cost, and a failure already told. */
interface Sent {
  readonly key: string;
  /** The provider's local task id (its record holds the platform's task id). */
  readonly taskId?: string;
  /** The platform's task id, for the pending answer. */
  readonly task?: string;
  readonly credits?: number;
  /** The task whose failure a call has already reported: the next call sends the request again. */
  readonly told?: string;
}

const recordFile = (rt: Runtime, key: string): string => rt.path.join(defaultTaskDir(rt), 'pictures', key + '.json');

const readRecord = async (rt: Runtime, file: string, key: string): Promise<Sent> => {
  const text = await rt.fs.readText(file).catch(() => undefined);
  try {
    const data: unknown = text === undefined ? undefined : JSON.parse(text);
    return isRecord(data) && data.key === key ? (data as unknown as Sent) : { key };
  } catch {
    return { key };
  }
};

const save = async (rt: Runtime, file: string, sent: Sent): Promise<Sent> => {
  await writeAtomic(rt, file, JSON.stringify({ schema: 'popost-picture-generation.v1', ...sent }, null, 1) + '\n');
  return sent;
};

const stillMaking = (task: string | undefined, chargedCredits: number, unread?: string): StillMaking =>
  new StillMaking(
    { ...(task ? { task } : {}), state: 'running', chargedCredits },
    'The picture is being made on popost.ai' + (task ? ' (task ' + task + ')' : '') + (unread ? '; its status could not be read now (' + unread + ')' : '') + '; it takes about a minute. Run the same command again later to pick it up: it is not paid twice.',
  );

const failed = (status: JsonRecord): GenerateError =>
  new GenerateError('The picture could not be made: ' + failureText(status.failure) + '; ' + refundText(status.credits) + '. Running the command again sends the request again (a refused request has to change first).');

/**
 * Where a picture that was sent stands now: one look with noWait, else looks until it is done (up to the generation
 * timeout). An answer that says nothing about the task counts as still being made.
 */
const lookAt = async (rt: Runtime, s: CloudSettings, provider: PopostProvider, taskId: string): Promise<{ status: string; data: JsonRecord; unread?: string }> => {
  const deadline = rt.now().getTime() + GENERATION_TIMEOUT_SEC * 1000;
  for (;;) {
    const look = await provider.status(taskId).then(
      (data): { status: string; data: JsonRecord; unread?: string } => ({ status: String(data.status), data }),
      (error: unknown) => {
        if (isTransient(error)) return { status: 'running', data: {}, unread: error.message };
        throw error;
      },
    );
    if (look.status !== 'running' || s.noWait || rt.now().getTime() >= deadline) return look;
    await sleep(rt, POLL_MS);
  }
};

// ---------- the picture ----------

/** What a made picture says: what it cost, what this call charged (0 when it was paid before) and its request key. */
export interface MadePicture { credits?: number; chargedCredits: number; key: string }

/** The picture of a task sent before, or undefined when that task failed and was reported before (a new attempt is due). */
const pickUp = async (rt: Runtime, s: CloudSettings, provider: PopostProvider, sent: Sent, file: string, out: string, wanted: string): Promise<MadePicture | undefined> => {
  const taskId = sent.taskId as string;
  const look = await lookAt(rt, s, provider, taskId);
  if (look.status === 'completed') {
    await place(rt, provider, taskId, out, wanted);
    return { ...(sent.credits !== undefined ? { credits: sent.credits } : {}), chargedCredits: 0, key: sent.key };
  }
  if (look.status === 'failed') {
    if (sent.told === taskId) return undefined;
    await save(rt, file, { ...sent, told: taskId });
    throw failed(look.data);
  }
  if (s.noWait) throw stillMaking(sent.task, 0, look.unread);
  throw new GenerateError('The picture is still being made on popost.ai after ' + Math.round(GENERATION_TIMEOUT_SEC / 60) + ' minutes (task ' + (sent.task ?? taskId) + '). Run the same command again later to pick it up: it is not paid twice.');
};

/** What a picture would cost (POST /images/quote, free): nothing is sent to a model and nothing is charged. */
export const pricePicture = async (rt: Runtime, s: CloudSettings, config: JsonRecord, request: GenerateRequest): Promise<PriceToConfirm> => {
  const provider = new PopostProvider(rt, { config: s.imageModel ? withModel(config, s.imageModel) : config });
  const aspect = request.aspect ?? '1:1';
  const refs = await Promise.all((request.images ?? []).map(async (value) => ({ kind: 'local', value, sha256: await sha256File(rt, value) })));
  const quote = (await provider.quote({ model: s.imageModel ?? null, aspect, count: 1, refs })) as PopostQuote;
  return { credits: quote.totalCredits, model: quote.model, aspectRatio: aspect, balance: quote.balance };
};

/** Makes the picture a request asks for at out, on popost.ai; resolves with what it cost and what this call charged. */
export const makePicture = async (rt: Runtime, s: CloudSettings, config: JsonRecord, request: GenerateRequest, out: string): Promise<MadePicture> => {
  if (request.firstFrame !== undefined || request.lastFrame !== undefined) throw new GenerateError('Only a clip starts from a frame; a picture takes reference pictures ("images"). Nothing was sent.', 2);
  if (request.videos?.length || request.audios?.length) throw new GenerateError('A picture is made from reference pictures only; this request also names clips or sounds. Nothing was sent.', 2);
  const wanted = PICTURE_TYPES[rt.path.extname(out).toLowerCase()];
  if (!wanted) throw new GenerateError('A picture is written as .png, .jpg or .webp; "' + rt.path.basename(out) + '" is none of them. Nothing was sent.', 2);
  const provider = new PopostProvider(rt, { config: s.imageModel ? withModel(config, s.imageModel) : config });
  const aspect = request.aspect ?? '1:1';
  const refs = await Promise.all((request.images ?? []).map(async (value) => ({ kind: 'local', value, sha256: await sha256File(rt, value) })));
  const key = requestKey('image', { model: s.imageModel ?? null, prompt: request.prompt, aspect, images: refs.map((r) => r.sha256) });
  const file = recordFile(rt, key);
  const sent = await readRecord(rt, file, key);
  // A picture of this request sent before is picked up (waited for, or looked at once), never paid for again.
  const before = sent.taskId ? await pickUp(rt, s, provider, sent, file, out, wanted) : undefined;
  if (before) return before;
  const quote = (await provider.quote({ model: s.imageModel ?? null, aspect, count: 1, refs })) as PopostQuote;
  agreeToPrice(s, { credits: quote.totalCredits, model: quote.model, aspectRatio: aspect, balance: quote.balance });
  const made = await provider
    .submit(request.prompt, { aspect, refs, model: quote.model, count: 1, options: { idempotencyKey: key, maxCredits: String(quote.totalCredits), ...(s.noWait ? { noWait: true } : {}) } })
    .catch((error: unknown) => {
      if (error instanceof AmbiguousSubmitError) throw new GenerateError('The picture was asked for, but whether it was made is unknown. ' + RETRY_HINT);
      throw error;
    });
  const credits = typeof made.costCredits === 'number' ? made.costCredits : quote.totalCredits;
  if (made.status === 'running' || made.status === 'failed') {
    const task = typeof made.serverTaskId === 'string' ? made.serverTaskId : undefined;
    const ended = made.status === 'failed' ? { told: String(made.taskId) } : {};
    await save(rt, file, { key, taskId: String(made.taskId), ...(task ? { task } : {}), credits, ...ended });
    if (made.status === 'failed') throw failed({ failure: made.failure, credits: made.costCredits });
    throw stillMaking(task, credits);
  }
  await place(rt, provider, String(made.taskId), out, wanted);
  return { credits, chargedCredits: credits, key };
};
