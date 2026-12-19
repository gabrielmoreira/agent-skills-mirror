/**
 * `generate`: the second step, the only one that can charge (port of `cmd_generate` in provider_cli.py).
 *
 * Before any request: explicit `--confirm`; the quote file's integrity hash; the ledger has no record of the quote; the
 * quote is `quoted` and unexpired; prompt, model, aspect, count and references match what was quoted (local references
 * by content); the endpoint binding is unchanged; the live price still equals the quoted one; the cap holds; the request
 * hash matches. Then the ledger reserves the quote, the provider submits, and the ledger settles. An unknown outcome is
 * recorded `ambiguous` and never retried.
 *
 * `--no-wait` (popost): the generation goes to the task endpoint and the command returns while it is being made, with
 * exit code 4 and the ledger at `submitted`. The same generate later picks it up: it reads the task (never sends it
 * again), saves the pictures and settles the ledger (cli-pending.ts).
 */
import { createHash } from 'node:crypto';
import { readJson, sha256File, writeAtomic } from '../core/util';
import { msg } from '../i18n';
import { isRecord, type BaseImageProvider, type JsonRecord, type Ref, type SubmitOptions } from './base';
import { canonicalJson } from './canonical';
import { creditCap, endpointBinding, ledgerPathOf, makeProvider, normalizePrompt, parseCredits, providerConfig, quoteDirOf, recordIntegrityHash, requestHash, type Ctx, type PricingSnapshot, type QuotePayload } from './cli-config';
import { lookAt, pendingAnswer, settleFailure, submittedMeta } from './cli-pending';
import { buildRefs, isFree, readPrompt, serverQuote } from './cli-quote';
import { Decimal, decimalOf } from './decimal';
import { AmbiguousSubmitError, CapabilityError, CliReject, ImageProviderError } from './errors';
import * as ledger from './ledger';
import { PopostProvider } from './popost';
import { sleep } from './time';

export interface GenerateArgs {
  quoteId: string;
  confirm: boolean;
  promptFile?: string;
  prompt?: string;
  aspectRatio?: string;
  model?: string;
  ref: string[];
  refUrl: string[];
  count?: number;
  outDir?: string;
  pollInterval?: number;
  pollTimeout?: number;
  idempotencyKey?: string;
  /** popost: send it to the task endpoint and return while it is being made (exit code 4); the same generate picks it up. */
  noWait?: boolean;
  /** Only pick up the generation this quote already sent (image jobs): never submits one. */
  pickUp?: boolean;
}

export interface QuoteRecord extends JsonRecord {
  quoteId: string;
  provider: string;
  model: string;
  prompt: string;
  aspect: string;
  count: number;
  refs: Ref[];
  requestHash: string;
  pricingSnapshot: PricingSnapshot;
  totalCredits: string | null;
  unknownCostAcknowledged?: boolean;
  expiresAt: string;
  endpointBinding: string;
  status: string;
  recordHash?: string;
}

/** A price in a message; "unknown" when there is none. */
const priceText = (value: Decimal | null): string => (value === null ? msg('unknown', '未知') : String(value));

/** Derived from quote id + request hash (constant for one quote) unless a person passes one for a safe manual retry. */
const idempotencyKey = (a: GenerateArgs, record: QuoteRecord): string =>
  a.idempotencyKey || `skill-${createHash('sha256').update(`${record.quoteId}|${record.requestHash}`, 'utf8').digest('hex').slice(0, 40)}`;

// ---------------- checks before any request ----------------
const loadQuote = async (ctx: Ctx, quoteId: string): Promise<{ record: QuoteRecord; path: string }> => {
  const path = ctx.rt.path.join(quoteDirOf(ctx), `${quoteId}.json`);
  if (!(await ctx.rt.fs.stat(path))?.isFile) throw new CliReject(1, msg(`quote ${quoteId} does not exist (run quote first)`, `quote ${quoteId} 不存在（先执行 quote）`));
  let record: QuoteRecord;
  try {
    record = await readJson<QuoteRecord>(ctx.rt, path);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    throw new CliReject(1, msg(`the record of quote ${quoteId} is not valid JSON (the file may have been edited); refused, quote again`, `quote ${quoteId} 记录不是合法 JSON（文件可能被编辑），拒绝并重新 quote`));
  }
  if (!record.recordHash || recordIntegrityHash(record) !== record.recordHash)
    throw new CliReject(1, msg('the quote record failed its integrity check (the file may have been edited); refused, quote again', 'quote 记录完整性校验失败（文件可能被编辑），拒绝并重新 quote'));
  return { record, path };
};

const checkUsable = (ctx: Ctx, record: QuoteRecord, quoteId: string): void => {
  if (record.status !== 'quoted') throw new CliReject(1, msg(`quote ${quoteId} is ${record.status} and cannot be submitted`, `quote ${quoteId} 状态为 ${record.status}，不可用于提交`));
  const expires = Date.parse(record.expiresAt);
  if (Number.isNaN(expires)) throw new CliReject(1, msg(`quote ${quoteId} has an invalid expiresAt (${record.expiresAt}); quote again`, `quote ${quoteId} 的 expiresAt 非法（${record.expiresAt}），请重新 quote`));
  if (ctx.rt.now().getTime() > expires) throw new CliReject(1, msg(`quote ${quoteId} expired (${record.expiresAt}); quote again`, `quote ${quoteId} 已过期（${record.expiresAt}），请重新 quote`));
};

interface Bound {
  prompt: string;
  refs: Ref[];
}

/** What the caller passed again must equal what the quote bound; nothing may change between quote and charge. */
const bindRequest = async (ctx: Ctx, a: GenerateArgs, record: QuoteRecord): Promise<Bound> => {
  const prompt = a.prompt || a.promptFile ? await readPrompt(ctx, a) : record.prompt;
  const given = await buildRefs(ctx, a);
  const refs = given.length ? given : record.refs;
  if (normalizePrompt(prompt) !== normalizePrompt(record.prompt))
    throw new CliReject(1, msg('the prompt differs from the quote; refused (a changed request needs a new quote)', 'prompt 与 quote 不一致，拒绝（变更请求须重新 quote）'));
  if ((a.model && a.model !== record.model) || (a.aspectRatio && a.aspectRatio !== record.aspect) || (a.count && a.count !== Number(record.count)))
    throw new CliReject(1, msg('model/aspect/count differ from the quote; refused', 'model/aspect/count 与 quote 不一致，拒绝'));
  for (const ref of refs)
    if (ref.kind === 'local' && (await sha256File(ctx.rt, ref.value)) !== ref.sha256)
      throw new CliReject(1, msg('reference bytes changed since quote', '参考图内容在 quote 之后变了'));
  if (canonicalJson(refs) !== canonicalJson(record.refs))
    throw new CliReject(1, msg('the reference images differ from the quote (local content sha256 / URL order); refused', '参考图与 quote 不一致（本地内容 sha256 / URL 顺序），拒绝'));
  return { prompt, refs };
};

const dryRunPlan = async (ctx: Ctx, a: GenerateArgs, record: QuoteRecord, bound: Bound): Promise<JsonRecord> => {
  const prov = makeProvider(ctx, record.provider);
  prov.dryRun = true;
  const options: SubmitOptions | undefined = prov instanceof PopostProvider ? { idempotencyKey: idempotencyKey(a, record), maxCredits: record.totalCredits, ...(a.noWait ? { noWait: true } : {}) } : undefined;
  try {
    const plan = await prov.submit(bound.prompt, { aspect: record.aspect, refs: bound.refs, model: record.model, count: Number(record.count), options });
    const message = msg('dry run: nothing was reserved, queried, submitted or charged', 'dry-run：未预占、未联网查询、未提交、未扣费');
    return { ok: true, dryRun: true, quoteId: a.quoteId, plan, charged: false, message };
  } catch (error) {
    if (error instanceof CapabilityError) throw new CliReject(2, error.message);
    throw error;
  }
};

interface Rechecked {
  options: SubmitOptions | undefined;
  unit: Decimal | null;
  total: Decimal | null;
  extraBilling: JsonRecord;
}

const sameDecimal = (a: Decimal | null, b: Decimal | null): boolean => (a === null || b === null ? a === b : a.equals(b));

/** The live price against the quoted one: the platform's own quote, or the provider's current model list. */
const recheckPrice = async (ctx: Ctx, a: GenerateArgs, record: QuoteRecord, prov: BaseImageProvider, refs: Ref[]): Promise<Rechecked> => {
  const pcfg = providerConfig(ctx.cfg, record.provider);
  const snapUnit = record.pricingSnapshot.unitCredits === null ? null : decimalOf(record.pricingSnapshot.unitCredits);
  const count = Number(record.count);
  if (prov instanceof PopostProvider) {
    const { quote, unit, total } = await serverQuote(prov, record.model, record.aspect, count, refs, isFree(ctx, pcfg), true);
    const quotedTotal = record.totalCredits ? decimalOf(record.totalCredits) : null;
    if (quote.model !== record.model)
      throw new CliReject(
        1,
        msg(
          `the platform priced model ${quote.model}, but the quote is bound to ${record.model}; stop and quote again`,
          `平台报价模型 ${quote.model} 与 quote 绑定模型 ${record.model} 不一致，停止并重新 quote`,
        ),
      );
    if (!sameDecimal(unit, snapUnit) || !sameDecimal(total, quotedTotal)) {
      const [was, wasTotal] = [priceText(snapUnit), priceText(quotedTotal)];
      throw new CliReject(
        1,
        msg(
          `the price changed: quote=${was} (total ${wasTotal}), latest=${priceText(unit)} (total ${priceText(total)}); stop and quote again, never charge at the old price`,
          `价格已变动：quote=${was}（合计 ${wasTotal}），latest=${priceText(unit)}（合计 ${priceText(total)}）；停止并重新 quote，不得用旧价扣费`,
        ),
      );
    }
    return { options: { idempotencyKey: idempotencyKey(a, record), maxCredits: record.totalCredits }, unit, total, extraBilling: { balanceBefore: quote.balance } };
  }
  const row = (await prov.models()).find((r) => r.value === record.model);
  if (!row) throw new CliReject(1, msg(`the latest model list has no price for ${record.model}; refused`, `latest 清单中模型 ${record.model} 价格未知，拒绝提交`));
  const unknownOk = record.provider === 'custom' && (row.credits === null || row.credits === undefined) && ctx.g.acceptUnknownCost && Boolean(record.unknownCostAcknowledged);
  const unit = unknownOk ? null : parseCredits(row.credits, isFree(ctx, pcfg, row));
  if (!sameDecimal(unit, snapUnit))
    throw new CliReject(
      1,
      msg(
        `the price changed: quote=${priceText(snapUnit)}, latest=${priceText(unit)}; stop and quote again, never charge at the old price`,
        `价格已变动：quote=${priceText(snapUnit)}，latest=${priceText(unit)}；停止并重新 quote，不得用旧价扣费`,
      ),
    );
  return { options: undefined, unit, total: unit ? unit.times(count) : null, extraBilling: {} };
};

// ---------------- submit, wait, materialize, settle ----------------
const submitReserved = async (ctx: Ctx, ledgerPath: string, record: QuoteRecord, prov: BaseImageProvider, bound: Bound, options: SubmitOptions | undefined): Promise<JsonRecord> => {
  const reason = (extra: JsonRecord) => ledger.settle(ctx.rt, ledgerPath, record.quoteId, 'ambiguous', extra);
  try {
    return await prov.submit(bound.prompt, { aspect: record.aspect, refs: bound.refs, model: record.model, count: Number(record.count), options });
  } catch (error) {
    if (error instanceof AmbiguousSubmitError) {
      await reason({ reason: error.message });
      throw new CliReject(
        1,
        msg(`the POST outcome is unknown and was recorded as ambiguous: ${error.message}; do not retry automatically, check by hand`, `POST 结果不确定已记 ambiguous：${error.message}；禁止自动重试，请人工核对`),
      );
    }
    if (error instanceof ImageProviderError) {
      await reason({ reason: `rejected: ${error.message}`, charged: false });
      throw new CliReject(1, msg(`the submit was refused (no order was created, nothing was charged): ${error.message}`, `提交被拒绝（未建单未扣费）: ${error.message}`));
    }
    throw error;
  }
};

/** Waits for a task that was submitted asynchronously; a timeout leaves the outcome unknown, so it is recorded ambiguous. */
const waitForTask = async (ctx: Ctx, a: GenerateArgs, ledgerPath: string, record: QuoteRecord, prov: BaseImageProvider, submitted: JsonRecord, taskId: string): Promise<void> => {
  const pollCfg = Number(providerConfig(ctx.cfg, record.provider).pollIntervalSec ?? 30);
  const interval = Number(a.pollInterval || pollCfg);
  const timeout = Number(a.pollTimeout || 300);
  if (prov.wait) {
    await prov.wait(taskId, interval, timeout);
    return;
  }
  if (submitted.status === 'completed') return;
  const deadline = ctx.rt.now().getTime() + timeout * 1000;
  while (ctx.rt.now().getTime() < deadline) {
    const st = await prov.status(taskId);
    if (st.status === 'completed' || st.status === 'failed') return;
    await sleep(ctx.rt, interval * 1000);
  }
  await ledger.settle(ctx.rt, ledgerPath, record.quoteId, 'ambiguous', { reason: 'poll timeout', taskId });
  throw new CliReject(1, msg('polling timed out and was recorded as ambiguous; completion is not confirmed, do not submit again', '轮询超时，记 ambiguous；未确认完成，禁止重试提交'));
};

const markConsumed = (ctx: Ctx, record: QuoteRecord, path: string): Promise<void> => {
  record.status = 'consumed';
  return writeAtomic(ctx.rt, path, JSON.stringify(record, null, 2));
};

type Finished = { readonly materials: JsonRecord[] } | { readonly pending: JsonRecord };

const finish = async (ctx: Ctx, a: GenerateArgs, ledgerPath: string, record: QuoteRecord, qpath: string, prov: BaseImageProvider, submitted: JsonRecord): Promise<Finished> => {
  const taskId = submitted.taskId as string | undefined;
  if (!taskId) {
    await ledger.settle(ctx.rt, ledgerPath, record.quoteId, 'ambiguous', { reason: 'no taskId' });
    throw new CliReject(1, msg('no taskId was returned; recorded as ambiguous, do not retry automatically', '未取得 taskId，记 ambiguous，禁止自动重试'));
  }
  // A popost task sent without waiting: being made (and charged), or already ended.
  if (a.noWait && prov instanceof PopostProvider && submitted.status === 'running') {
    await ledger.settle(ctx.rt, ledgerPath, record.quoteId, 'submitted', submittedMeta(submitted));
    return { pending: pendingAnswer(record.quoteId, ledgerPath, record.totalCredits, submitted) };
  }
  if (a.noWait && prov instanceof PopostProvider && submitted.status === 'failed')
    return settleFailure(ctx, ledgerPath, record.quoteId, taskId, { failure: submitted.failure, credits: submitted.costCredits });
  await waitForTask(ctx, a, ledgerPath, record, prov, submitted, taskId);
  const final = await prov.status(taskId);
  if (final.status !== 'completed') {
    await ledger.settle(ctx.rt, ledgerPath, record.quoteId, 'ambiguous', { reason: `task ${String(final.status)}`, taskId });
    throw new CliReject(1, msg(`the task ended as ${String(final.status)}, not completed`, `任务终态非 completed：${String(final.status)}`));
  }
  return { materials: await deliver(ctx, a, ledgerPath, record, qpath, prov, taskId) };
};

/** Saves the pictures of a completed task and settles the quote as consumed; a failed save is fetched again, never regenerated. */
const deliver = async (ctx: Ctx, a: GenerateArgs, ledgerPath: string, record: QuoteRecord, qpath: string, prov: BaseImageProvider, taskId: string): Promise<JsonRecord[]> => {
  try {
    const materials = await prov.materialize(taskId, resolveOut(ctx, a));
    await ledger.settle(ctx.rt, ledgerPath, record.quoteId, 'consumed', { taskId, materials });
    await markConsumed(ctx, record, qpath);
    return materials;
  } catch (error) {
    if (!(error instanceof ImageProviderError)) throw error;
    // Generated and charged: the ledger says consumed and the result can be fetched again, never regenerated.
    await ledger.settle(ctx.rt, ledgerPath, record.quoteId, 'consumed', { taskId, materializeError: error.message });
    await markConsumed(ctx, record, qpath);
    throw new CliReject(
      1,
      msg(
        `generated (taskId ${taskId}, charged), but saving the result failed: ${error.message}; retry with download --task-id ${taskId} --out-dir DIR, no new generation is needed`,
        `已生成（taskId ${taskId}，已计费），但结果落地失败：${error.message}；用 download --task-id ${taskId} --out-dir DIR 重试，无需重新生成`,
      ),
    );
  }
};

/**
 * A later generate of a quote whose generation is being made (ledger `submitted`): it reads the task and never sends
 * anything. Still being made: the pending answer again (with --no-wait at once, else after waiting up to the generation
 * timeout). Done: the pictures are saved and the quote is consumed. Failed: settled and reported once.
 */
const pickUp = async (ctx: Ctx, a: GenerateArgs, ledgerPath: string, record: QuoteRecord, qpath: string, row: ledger.LedgerRow): Promise<JsonRecord> => {
  const meta = isRecord(row.meta) ? row.meta : {};
  const taskId = typeof meta.taskId === 'string' ? meta.taskId : '';
  if (!taskId) throw new CliReject(1, msg(`the ledger records quote ${a.quoteId} as being made without a task id; check the generation history on popost.ai by hand`, `账本记录 quote ${a.quoteId} 正在生成，但没有任务 id；请到 popost.ai 人工核对生成记录`));
  if (ctx.g.dryRun) return { ok: true, dryRun: true, quoteId: a.quoteId, taskId, message: msg('dry run: this quote\'s generation is being made; nothing was read, downloaded or charged', 'dry-run：这个报价的生成正在进行；未读取、未下载、未扣费') };
  if (!a.outDir) throw new CliReject(2, msg('generate needs --out-dir to save the results', 'generate 需要 --out-dir 落地素材'));
  const prov = makeProvider(ctx, record.provider);
  const look = await lookAt(ctx, prov, taskId, !a.noWait, { name: record.provider, interval: a.pollInterval, timeout: a.pollTimeout });
  if (look.status === 'running') return pendingAnswer(a.quoteId, ledgerPath, record.totalCredits, meta, look.note);
  if (look.status === 'failed') return settleFailure(ctx, ledgerPath, a.quoteId, taskId, look.data);
  if (look.status !== 'completed')
    throw new CliReject(1, msg(`task ${taskId} reads ${look.status}; it stays recorded as being made and is never sent again`, `任务 ${taskId} 状态为 ${look.status}；仍记为生成中，不会再次发送`));
  const materials = await deliver(ctx, a, ledgerPath, record, qpath, prov, taskId);
  const sent: JsonRecord = { taskId, idempotencyKey: meta.idempotencyKey, costCredits: look.data.credits ?? meta.chargedCredits };
  return { ...summary(a, ledgerPath, record, sent, materials, pricedOf(record), Number(record.count)), pickedUp: true };
};

/** The price a quote was confirmed at, for the summary of a generation picked up later. */
const pricedOf = (record: QuoteRecord): Rechecked => ({
  options: undefined,
  unit: record.pricingSnapshot.unitCredits === null ? null : decimalOf(record.pricingSnapshot.unitCredits),
  total: record.totalCredits ? decimalOf(record.totalCredits) : null,
  extraBilling: {},
});

const resolveOut = (ctx: Ctx, a: GenerateArgs): string => ctx.rt.path.resolve(ctx.rt.cwd, a.outDir as string);

// ---------------- the command ----------------
export const cmdGenerate = async (ctx: Ctx, a: GenerateArgs): Promise<JsonRecord> => {
  if (!a.confirm)
    throw new CliReject(
      3,
      msg(
        'not confirmed: the host must show the quote and get explicit authorization of the cost first; once the user has authorized this request, call again with --quote-id and --confirm. Nothing was submitted or charged',
        '未明确确认：宿主须先展示报价并取得明确费用授权，用户明确授权覆盖此请求后，携带 --quote-id 与 --confirm 调用；本次不提交、不扣费',
      ),
    );
  const { record, path: qpath } = await loadQuote(ctx, a.quoteId);
  // The ledger is consulted first: whatever the record says, one quote id is submitted at most once; a generation it
  // sent without waiting is picked up, never sent again.
  const ledgerPath = ledgerPathOf(ctx);
  const existing = await ledger.get(ctx.rt, ledgerPath, a.quoteId);
  if (existing?.state === 'submitted') return pickUp(ctx, a, ledgerPath, record, qpath, existing);
  if (a.pickUp)
    throw new CliReject(
      1,
      msg(
        `quote ${a.quoteId} has no generation being made (ledger: ${existing ? String(existing.state) : 'no record'}); nothing was sent`,
        `quote ${a.quoteId} 没有正在进行的生成（账本：${existing ? String(existing.state) : '无记录'}）；未发送任何请求`,
      ),
    );
  if (existing) throw new CliReject(1, msg(`quote ${a.quoteId} is ${String(existing.state)} in the ledger; it must not be submitted again`, `quote ${a.quoteId} 在 ledger 中为 ${String(existing.state)}，禁止重复调用`));
  checkUsable(ctx, record, a.quoteId);
  const bound = await bindRequest(ctx, a, record);
  if (ctx.g.dryRun) return dryRunPlan(ctx, a, record, bound);
  // Checked before the paid request, where Python only found out afterwards that nothing could be saved.
  if (!a.outDir) throw new CliReject(2, msg('generate needs --out-dir to save the results', 'generate 需要 --out-dir 落地素材'));
  const name = record.provider;
  const pcfg = providerConfig(ctx.cfg, name);
  const binding = endpointBinding(ctx.rt, name, pcfg);
  if (binding !== record.endpointBinding || binding !== record.pricingSnapshot.endpointBinding)
    throw new CliReject(1, msg('the endpoint/account binding differs from the quote (the config changed); refused, quote again', '端点/账户绑定与 quote 不符（配置已变更），拒绝并重新 quote'));
  const prov = makeProvider(ctx, name);
  const priced = await recheckPrice(ctx, a, record, prov, bound.refs);
  const count = Number(record.count);
  const cap = creditCap(ctx.cfg, name, pcfg);
  if (priced.total && priced.unit && cap && priced.total.compare(cap) > 0)
    throw new CliReject(
      1,
      msg(`the request total of ${priced.total} = ${priced.unit}×${count} credits is above the hard cap of ${cap}; refused`, `单请求总积分 ${priced.total} = ${priced.unit}×${count} 超过硬顶 ${cap}，拒绝`),
    );
  const payload: QuotePayload = { provider: name, model: record.model, prompt: bound.prompt, aspect: record.aspect, count, refs: bound.refs, pricingSnapshot: record.pricingSnapshot };
  const rh = requestHash(payload);
  if (rh !== record.requestHash) throw new CliReject(1, msg('the requestHash differs from the quote; refused', 'requestHash 与 quote 不符，拒绝'));
  const meta: JsonRecord = { model: record.model, aspect: record.aspect, count };
  if (priced.options) Object.assign(meta, { idempotencyKey: priced.options.idempotencyKey, maxCredits: priced.options.maxCredits });
  await ledger.reserve(ctx.rt, ledgerPath, a.quoteId, rh, name, meta);
  const options = priced.options && a.noWait ? { ...priced.options, noWait: true } : priced.options;
  const submitted = await submitReserved(ctx, ledgerPath, record, prov, bound, options);
  const finished = await finish(ctx, a, ledgerPath, record, qpath, prov, submitted);
  return 'pending' in finished ? finished.pending : summary(a, ledgerPath, record, submitted, finished.materials, priced, count);
};

const summary = (a: GenerateArgs, ledgerPath: string, record: QuoteRecord, submitted: JsonRecord, materials: JsonRecord[], priced: Rechecked, count: number): JsonRecord => {
  const out: JsonRecord = {
    ok: true,
    quoteId: a.quoteId,
    taskId: submitted.taskId,
    materials,
    billing: {
      unitAmount: priced.unit ? String(priced.unit) : null,
      count,
      totalAmount: priced.total ? String(priced.total) : null,
      unit: record.pricingSnapshot.billingUnit ?? 'credits',
      priceStatus: priced.unit === null ? 'unknown' : 'quoted',
      charged: true,
      actualCredits: submitted.costCredits ?? null,
      balance: submitted.balance ?? null,
      note: msg('the actual charge is the costCredits the server returned', '实际扣费以服务端返回 costCredits 为准'),
      ...priced.extraBilling,
    },
    ledger: ledgerPath,
  };
  if (submitted.idempotencyKey) out.idempotencyKey = submitted.idempotencyKey;
  if (submitted.taskRecord) out.taskRecord = submitted.taskRecord;
  return out;
};
