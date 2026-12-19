/**
 * Image jobs sent without waiting (`image run --no-wait`): the generation goes out, the run returns while popost.ai makes
 * the picture (exit code 4), and the job remembers which quote is being made (`pending`, status `submitted`). Every later
 * `image run` or `image status` of the job picks that generation up instead of sending anything: the provider CLI reads
 * the task (`pickUp`: it never submits), saves the picture and settles the ledger, and the job follows the ledger.
 *
 * The ledger is the truth: a job is being made while its quote's ledger record says `submitted`, whatever the job file
 * says (a run cut off before the job was saved is found by its bound quote). When the generation ended, the job takes
 * the end the ledger records: `consumed` makes it `generated`; `refunded` (the task failed and its credits came back)
 * opens it again as an uncharged refusal does; `failed` (the platform still holds the credits) and an unsaved picture
 * close it as a charged run does (retry.ts).
 */
import type { Project } from '../core/project';
import type { CliOutcome } from '../providers/cli';
import * as ledger from '../providers/ledger';
import { saveJob, type Job } from './jobs';
import { ledgerPathOf, recordRun } from './retry';
import { msg } from '../i18n';

/** What the job keeps of its generation that is being made. */
export interface PendingRun {
  readonly quoteId: string;
  readonly taskId?: string;
  /** The platform's task id, as the pending answer names it. */
  readonly task?: string;
  /** The job's attempt mark before this run set it (retry.ts recordRun). */
  readonly wasAttempted?: boolean;
}

const pendingOfJob = (job: Job): PendingRun | undefined => (typeof job.pending?.quoteId === 'string' ? job.pending : undefined);

/**
 * The quote whose generation is being made for `job`, or `null`. A job whose note names a quote that has ended since (it
 * was picked up some other way, or the job was not saved after the pickup) takes that end first.
 */
export const pendingQuote = async (project: Project, job: Job, path: string): Promise<string | null> => {
  const noted = pendingOfJob(job);
  for (const quoteId of [...new Set([noted?.quoteId, job.quoteId].filter((q): q is string => typeof q === 'string'))]) {
    const row = await ledger.get(project.rt, ledgerPathOf(project), quoteId);
    if (row?.state === 'submitted') return quoteId;
  }
  if (noted) await followLedger(project, job, path, noted.quoteId, null);
  return null;
};

/** The job after a run whose generation is being made: status `submitted`, the quote and task it waits for. */
export const markPending = async (project: Project, job: Job, path: string, quoteId: string, outcome: CliOutcome, wasAttempted: boolean | undefined): Promise<void> => {
  const said = (outcome.result.pending ?? {}) as { taskId?: unknown; task?: unknown };
  const earlier = pendingOfJob(job);
  const pending: PendingRun = {
    quoteId,
    ...(typeof said.taskId === 'string' ? { taskId: said.taskId } : {}),
    ...(typeof said.task === 'string' ? { task: said.task } : {}),
    ...((earlier?.quoteId === quoteId ? earlier.wasAttempted : wasAttempted) ? { wasAttempted: true } : {}),
  };
  Object.assign(job, { status: 'submitted', runAttempted: true, pending });
  await saveJob(project.rt, path, job);
};

/**
 * The job after a pickup (or after finding that its generation ended): it follows what the ledger now says of `quoteId`.
 * `outcome` is the pickup's answer when there was one: its materials are the picture's place.
 */
export const followLedger = async (project: Project, job: Job, path: string, quoteId: string, outcome: CliOutcome | null): Promise<void> => {
  const row = await ledger.get(project.rt, ledgerPathOf(project), quoteId);
  if (row?.state === 'submitted') {
    if (outcome) await markPending(project, job, path, quoteId, outcome, pendingOfJob(job)?.wasAttempted);
    return;
  }
  const wasAttempted = pendingOfJob(job)?.wasAttempted ?? Boolean(job.attemptedQuoteId);
  delete job.pending;
  const meta = (row?.meta ?? {}) as { materials?: unknown; materializeError?: unknown };
  if (row?.state === 'consumed' && meta.materializeError === undefined) {
    Object.assign(job, { status: 'generated', result: outcome?.code === 0 ? outcome.result.materials : meta.materials });
    await saveJob(project.rt, path, job);
    return;
  }
  // Refunded: open again, as a refusal without a charge leaves it. Failed with credits held, unknown, or made but not saved: closed.
  job.status = 'quoted';
  await recordRun(project, job, path, quoteId, wasAttempted);
};

/** What to run next while a job's picture is being made, said with the image commands. */
export const pendingNext = (dir: string, id: string): string =>
  msg(
    `The picture is being made on popost.ai and is paid for. Do the work that does not need it (write the pages), then pick it up with image run --dir ${dir} --id ${id} (waits for it) or image status --dir ${dir} --id ${id} (one look); it is never sent or charged again.`,
    `图片正在 popost.ai 生成，已扣费。先做不需要它的工作（写页面），再用 image run --dir ${dir} --id ${id}（等它出图）或 image status --dir ${dir} --id ${id}（看一眼）取图；不会再次发送或扣费。`,
  );

/** A job whose picture is being made is not quoted again or replaced: it is picked up first. */
export const beingMade = (dir: string, id: string, quoteId: string, asked: 'quote' | 'prepare'): string =>
  msg(
    `job '${id}' is being made on popost.ai (quote ${quoteId}) and is ${asked === 'quote' ? 'not quoted again' : 'never replaced or sent twice'}; pick it up with image run --dir ${dir} --id ${id} or image status --dir ${dir} --id ${id}`,
    `任务 '${id}' 正在 popost.ai 生成（报价 ${quoteId}），${asked === 'quote' ? '不会重新报价' : '永远不会被替换或重复发送'}；用 image run --dir ${dir} --id ${id} 或 image status --dir ${dir} --id ${id} 取图`,
  );
