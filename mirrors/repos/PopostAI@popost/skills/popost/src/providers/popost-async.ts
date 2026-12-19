/**
 * The image task endpoint of the popost.ai OpenAPI: the same generation as `POST /images/generations`, without waiting
 * for it. `POST /images/tasks` (same body, `idempotencyKey` required) answers once the generation has started (its task
 * exists and its credits are taken) with an ImageTask; `GET /images/tasks/{id}` reads it again:
 *   { id, state: running | succeeded | failed, model, images: [{ url, mimeType, width?, height? }], chargedCredits,
 *     failure: { code, message } | null, balance? }
 * `images` are signed links (1 hour) once it succeeded. A failed task's `chargedCredits` is 0 once it is refunded. A retry
 * with the same key while it runs answers the same task, and after success the same pictures (no second charge). A
 * refusal before anything starts is the usual error envelope, as for the synchronous call, and makes no task.
 *
 * A server from before the endpoint answers 404: the caller then makes the picture with the synchronous call, under the
 * same idempotency key, so nothing can be charged twice.
 */
import { msg } from '../i18n';
import type { Runtime } from '../runtime';
import { describeError } from './api-errors';
import { isNumber, isRecord, type JsonRecord } from './base';
import { PopostApiError } from './errors';

export type ImageTaskState = 'running' | 'succeeded' | 'failed';

export interface ImageTask {
  readonly id: string;
  readonly state: ImageTaskState;
  readonly model?: string;
  readonly images: readonly JsonRecord[];
  readonly chargedCredits: number | null;
  readonly failure: { readonly code: string; readonly message: string } | null;
  readonly balance: number | null;
}

const STATES: readonly string[] = ['running', 'succeeded', 'failed'];

/** An ImageTask from an answer, or `null` when the answer is not one (an id and a known state at least). */
export const imageTaskOf = (data: unknown): ImageTask | null => {
  if (!isRecord(data) || typeof data.id !== 'string' || !data.id || typeof data.state !== 'string' || !STATES.includes(data.state)) return null;
  const failure = isRecord(data.failure) ? data.failure : null;
  return {
    id: data.id,
    state: data.state as ImageTaskState,
    ...(typeof data.model === 'string' && data.model ? { model: data.model } : {}),
    images: Array.isArray(data.images) ? data.images.filter(isRecord) : [],
    chargedCredits: isNumber(data.chargedCredits) ? data.chargedCredits : null,
    failure: failure ? { code: String(failure.code || 'GENERATION_FAILED').slice(0, 64), message: String(failure.message ?? '').slice(0, 300) } : null,
    balance: isNumber(data.balance) ? data.balance : null,
  };
};

/** A succeeded task as the synchronous endpoint would have answered it, for the task store. */
export const generationAnswer = (task: ImageTask): JsonRecord => ({
  ...(task.model ? { model: task.model } : {}),
  images: task.images,
  ...(task.chargedCredits !== null ? { usage: { credits: task.chargedCredits } } : {}),
  ...(task.balance !== null ? { balance: task.balance } : {}),
});

/**
 * The server has no `POST /images/tasks` (it answered 404, an envelope NOT_FOUND or a page that is not one). Nothing was
 * started: a refusal before the start makes no task. A NOT_FOUND of the request itself (a reference that is gone) is
 * answered the same by the synchronous call, so falling back cannot hide it.
 */
export const routeMissing = (error: unknown): boolean => error instanceof PopostApiError && (error.status === 404 || error.code === 'NOT_FOUND');

/** The one-line note of a fallback to the synchronous call. */
export const fallbackNote = (rt: Runtime): void =>
  rt.stderr(
    msg(
      'note: popost.ai has no image task endpoint here yet; the picture is made with the synchronous call under the same idempotency key, and this call waits for it.\n',
      '提示：popost.ai 这里还没有生图任务接口；改用同步生图（同一幂等键），本次会等到图出来。\n',
    ),
  );

/** Answers of a status read that say nothing about the task: it is read again later. */
export const TRANSIENT_CODES: readonly string[] = ['NETWORK', 'BAD_RESPONSE', 'RATE_LIMITED', 'SERVICE_UNAVAILABLE', 'INTERNAL_ERROR', 'TIMEOUT', 'UPSTREAM_ERROR'];

export const isTransient = (error: unknown): error is PopostApiError => error instanceof PopostApiError && TRANSIENT_CODES.includes(error.code ?? '');

/** Why a task failed, in words, ending with its code (`[CONTENT_REJECTED]`). */
export const failureText = (failure: unknown): string => {
  const f = isRecord(failure) ? failure : {};
  return describeError(typeof f.code === 'string' ? f.code : 'GENERATION_FAILED', typeof f.message === 'string' && f.message ? f.message : undefined);
};

/** What a failed task charged: refunded (0), or still held by the platform (it refunds a failed task by itself). */
export const refundText = (credits: unknown): string =>
  isNumber(credits) && credits > 0
    ? msg(
        `popost.ai has not refunded its ${credits} credits yet; it refunds a failed generation by itself, so check the generation history on popost.ai before anything is generated again`,
        `popost.ai 还没有退回它的 ${credits} 积分；平台会自行退回失败的生成，再次生成前请先在 popost.ai 核对生成记录`,
      )
    : msg('its credits were refunded, nothing was charged', '积分已退回，未扣费');
