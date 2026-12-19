/**
 * A generation sent without waiting (`generate --no-wait` on the popost channel: the image task endpoint). The money
 * rules: while the platform makes it the ledger says `submitted`, never `ambiguous`; a quote in that state is only ever
 * picked up by a later generate (it reads the task, never sends it again); a task that failed is settled `refunded`
 * when the platform gave its credits back and `failed` when it still holds them, and is reported by the call that
 * finds it out. Exit code 4 says "still being made".
 */
import { msg } from '../i18n';
import { isNumber, isRecord, type BaseImageProvider, type JsonRecord } from './base';
import { providerConfig, type Ctx } from './cli-config';
import { CliReject, ImageProviderError } from './errors';
import * as ledger from './ledger';
import { failureText, isTransient, refundText } from './popost-async';
import { GENERATION_TIMEOUT_SEC } from './popost';
import { sleep } from './time';

/** The exit code of a generate whose picture is still being made (the same code the video generator uses). */
export const PENDING_EXIT = 4;
/** How often a task is read while a generate waits for it, in seconds. */
const POLL_SEC = 5;

/** What the ledger keeps of a task that is being made: enough for a later generate to find it. */
export const submittedMeta = (submitted: JsonRecord): JsonRecord => ({
  taskId: submitted.taskId,
  ...(typeof submitted.serverTaskId === 'string' ? { serverTaskId: submitted.serverTaskId } : {}),
  ...(typeof submitted.idempotencyKey === 'string' ? { idempotencyKey: submitted.idempotencyKey } : {}),
  chargedCredits: isNumber(submitted.costCredits) ? submitted.costCredits : null,
});

/** What a generate answers while the picture is being made (with exit code 4): the task, its charge, the next step. */
export const pendingAnswer = (quoteId: string, ledgerPath: string, totalCredits: string | null, sent: JsonRecord, note?: string): JsonRecord => {
  const charged = isNumber(sent.chargedCredits) ? sent.chargedCredits : isNumber(sent.costCredits) ? sent.costCredits : null;
  return {
    ok: true,
    quoteId,
    taskId: sent.taskId,
    pending: { taskId: sent.taskId, ...(typeof sent.serverTaskId === 'string' ? { task: sent.serverTaskId } : {}), state: 'running', chargedCredits: charged },
    ...(typeof sent.idempotencyKey === 'string' ? { idempotencyKey: sent.idempotencyKey } : {}),
    billing: {
      totalAmount: totalCredits,
      charged: true,
      chargedCredits: charged,
      note: msg('charged when it was sent; a generation that fails is refunded', '发送时已扣费；生成失败会退款'),
    },
    ledger: ledgerPath,
    ...(note ? { note } : {}),
    next: msg(
      `The picture is being made on popost.ai and is paid for. Do other work meanwhile, then run the same generate again (--quote-id ${quoteId} --confirm --out-dir …) to pick it up: it is never sent or charged again.`,
      `图片正在 popost.ai 生成，已扣费。先做别的工作，之后再运行同一条 generate（--quote-id ${quoteId} --confirm --out-dir …）取图：不会再次发送或扣费。`,
    ),
  };
};

/** One look at a task, or, when `wait`, looks every few seconds until it is done or the time is up. */
export const lookAt = async (ctx: Ctx, prov: BaseImageProvider, taskId: string, wait: boolean, timing: { name: string; interval?: number; timeout?: number }): Promise<{ status: string; data: JsonRecord; note?: string }> => {
  const limit = timing.timeout || Number(providerConfig(ctx.cfg, timing.name).generationTimeoutSec || GENERATION_TIMEOUT_SEC);
  const deadline = ctx.rt.now().getTime() + limit * 1000;
  for (;;) {
    const look = await readOnce(prov, taskId);
    if (look.status !== 'running' || !wait || ctx.rt.now().getTime() >= deadline) return look;
    await sleep(ctx.rt, (timing.interval || POLL_SEC) * 1000);
  }
};

const readOnce = async (prov: BaseImageProvider, taskId: string): Promise<{ status: string; data: JsonRecord; note?: string }> => {
  try {
    const data = await prov.status(taskId);
    return { status: String(data.status), data };
  } catch (error) {
    // An answer that says nothing about the task: it is still recorded as being made, and read again later.
    if (isTransient(error))
      return { status: 'running', data: {}, note: msg(`its status could not be read now (${error.message}); the next call reads it again`, `暂时读不到它的状态（${error.message}）；下次调用会再读`) };
    if (!(error instanceof ImageProviderError)) throw error;
    throw new CliReject(
      1,
      msg(
        `the status of task ${taskId} could not be read: ${error.message}. The generation stays recorded as being made (ledger: submitted) and is never sent again; run the same command later`,
        `读取任务 ${taskId} 的状态失败：${error.message}。这次生成仍记为生成中（账本 submitted），不会再次发送；请稍后再运行同一条命令`,
      ),
    );
  }
};

/**
 * Settles a task the platform says failed, and reports it: `refunded` (its credits came back: the job may be quoted and
 * run again under a new key) or `failed` (the platform still holds them: nothing is generated again until the account
 * has been checked). Called once per task: the ledger then refuses the quote.
 */
export const settleFailure = async (ctx: Ctx, ledgerPath: string, quoteId: string, taskId: string, data: JsonRecord): Promise<never> => {
  const failure = isRecord(data.failure) ? data.failure : { code: 'GENERATION_FAILED', message: '' };
  const held = isNumber(data.credits) && data.credits > 0 ? data.credits : 0;
  await ledger.settle(ctx.rt, ledgerPath, quoteId, held ? 'failed' : 'refunded', { taskId, failure, charged: held > 0, chargedCredits: held });
  const again = held
    ? ''
    : msg(' To make it again, quote again and run the new quote (a refused request needs its prompt or references changed first).', ' 要重新生成，请重新报价再运行新报价（被拒绝的请求要先修改提示词或参考图）。');
  throw new CliReject(
    1,
    msg(`the picture could not be made: ${failureText(failure)}; ${refundText(held)}.${again}`, `图片未能生成：${failureText(failure)}；${refundText(held)}。${again}`),
    { taskId, failure, charged: held > 0, chargedCredits: held },
  );
};
