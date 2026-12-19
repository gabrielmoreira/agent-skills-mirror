/**
 * Super-resolution of a finished video on popost.ai (`popost video upscale`): the MP4 rebuilt at 720p, 1080p or 2k,
 * sharper and not only larger, paid in credits by its length and the target. One order is one job: the source is
 * uploaded to the job's signed address, the job is run (charged once, within the wallet), waited for (a minute of
 * video takes several minutes) and its result downloaded beside a receipt (<out>.upscale.json). The same command again
 * finds the job by its receipt: a result already there is kept, one still being made is waited for, and nothing is
 * paid twice. A job that failed is refunded by the platform and remembered, so the next run asks for a new one.
 *
 * The result has the source's length and sound, at most 30 frames a second, and its short side at the target; its long
 * side follows the source's shape and can be a few pixels off a standard size (`width` and `height` say what it is).
 */
import { sha256 } from '../../core/util';
import { AmbiguousSubmitError, PopostApiError } from '../../providers/errors';
import { projectTask } from '../../providers/task';
import { sleep } from '../../providers/time';
import type { Runtime } from '../../runtime';
import {
  connected, operationKeyOf, quoteVideoEnhancement, readVideoEnhancement, runVideoEnhancement, startVideoEnhancement, uploadMp4,
  type UpscaleResolution, type VideoEnhancement,
} from '../hosted-api';
import { probe } from '../media/ffmpeg';
import { downloadPaid } from '../paid-download';
import { waitAfter } from '../speech/hosted';
import { ToolError } from '../tool';
import type { PriceItem, Wallet } from '../wallet';

export const upscaleEnabled = (rt: Runtime): boolean => connected(rt);

export const RESOLUTIONS: readonly UpscaleResolution[] = ['720p', '1080p', '2k'];
/** The short side of each target, in pixels. */
export const SHORT_SIDES: Readonly<Record<UpscaleResolution, number>> = { '720p': 720, '1080p': 1080, '2k': 1440 };
/** What the platform takes: an MP4 of at most 5 minutes and 500 MB. */
export const MAX_SECONDS = 300;
export const MAX_SOURCE_BYTES = 500 * 1024 * 1024;
const MAX_RESULT_BYTES = 2 * 1024 * 1024 * 1024;
const POLL_MS = 15_000;
const WAIT_LIMIT_MS = 60 * 60_000;
const PROGRESS_MS = 60_000;
const DOWNLOAD_TRY_MS = 15 * 60_000;

const HINT = 'Run the same command again: the same video and target reuse the same job.';
const AGAIN = 'Run the same command again: the result is paid for and is downloaded again without a new charge.';
export const UNAVAILABLE = 'popost.ai could not raise the resolution of this video (the service is not available now); nothing was charged. Run the same command again later, or deliver the video as it is and say so.';

export interface UpscaleOrder {
  /** The MP4 to raise, an absolute path. */
  file: string;
  to: UpscaleResolution;
  /** The MP4 to write, an absolute path. */
  out: string;
  /** Send the order and return while the result is being made (pending); the same order later picks it up. */
  noWait?: boolean;
}

interface Receipt {
  version: 1;
  tool: 'popost-hosted-upscale';
  to: UpscaleResolution;
  sourceSha256: string;
  operationKey: string;
  /** The job that was paid for, once the platform has run it. */
  id?: string;
  chargedCredits?: number;
  videoSha256?: string;
  width?: number;
  height?: number;
  /** Jobs of this order that failed (each refunded), in order. */
  failed: string[];
}

/** The video cannot be raised as asked; `at` names the option to change. Nothing was sent or charged. */
export class UpscaleRefused extends Error {
  override name = 'UpscaleRefused';
  constructor(readonly at: '--video' | '--to', message: string, readonly fix: string) {
    super(message);
  }
}

/** The service is switched off or down (the platform's 503 on the quote): said once, nothing is asked again. */
export class UpscaleUnavailable extends Error {
  override name = 'UpscaleUnavailable';
  constructor() {
    super('Super-resolution is not available on popost.ai right now; nothing was charged.');
  }
}

export interface Source { bytes: Uint8Array; sha256: string; seconds: number; width: number; height: number }

/** The source as it is on disk, measured; UpscaleRefused when the platform would not take it for this target. */
export const readSource = async (rt: Runtime, o: Pick<UpscaleOrder, 'file' | 'to'>): Promise<Source> => {
  if (rt.path.extname(o.file).toLowerCase() !== '.mp4') throw new UpscaleRefused('--video', 'The video is not an MP4 file.', 'Give the rendered MP4 of the video (popost video render writes one).');
  const bytes = await rt.fs.readFile(o.file);
  const p = await probe(rt, o.file);
  if (bytes.length > MAX_SOURCE_BYTES || p.duration > MAX_SECONDS)
    throw new UpscaleRefused('--video', 'The video is ' + p.duration.toFixed(1) + ' s and ' + Math.ceil(bytes.length / 1048576) + ' MB; popost.ai raises videos of at most ' + MAX_SECONDS + ' s and ' + MAX_SOURCE_BYTES / 1048576 + ' MB.', 'Deliver this video as it is, or raise a shorter cut of it.');
  const short = Math.min(p.width, p.height);
  if (short >= SHORT_SIDES[o.to]) {
    const higher = RESOLUTIONS.filter((r) => SHORT_SIDES[r] > short);
    throw new UpscaleRefused('--to', 'The video is already ' + p.width + 'x' + p.height + ': ' + o.to + ' is not above it.', higher.length ? 'Ask for --to ' + higher.join(' or ') + '.' : 'It is at the highest resolution popost.ai makes; deliver it as it is.');
  }
  return { bytes, sha256: sha256(bytes), seconds: p.duration, width: p.width, height: p.height };
};

const receiptFile = (out: string): string => out + '.upscale.json';

/** What the order belongs to: the project's task (the same in every copy of the project), else the file it writes. */
const scopeOf = async (rt: Runtime, out: string): Promise<string> =>
  (rt.project ? (await projectTask(rt, rt.project, true).catch(() => undefined))?.id : undefined) ?? out;

/** The receipt beside the result when it is this order's (the same source bytes and target); a new one otherwise. */
const receiptOf = async (rt: Runtime, o: UpscaleOrder, source: Source): Promise<Receipt> => {
  const operationKey = operationKeyOf({ upscale: await scopeOf(rt, o.out), source: source.sha256, to: o.to });
  const fresh: Receipt = { version: 1, tool: 'popost-hosted-upscale', to: o.to, sourceSha256: source.sha256, operationKey, failed: [] };
  try {
    const kept = JSON.parse(await rt.fs.readText(receiptFile(o.out))) as Partial<Receipt> | null;
    if (!kept || kept.operationKey !== operationKey) return fresh;
    const number = (k: 'chargedCredits' | 'width' | 'height') => (typeof kept[k] === 'number' ? { [k]: kept[k] } : {});
    return { ...fresh, ...(typeof kept.id === 'string' ? { id: kept.id } : {}), ...number('chargedCredits'), ...number('width'), ...number('height'), ...(typeof kept.videoSha256 === 'string' ? { videoSha256: kept.videoSha256 } : {}), failed: Array.isArray(kept.failed) ? kept.failed.filter((f): f is string => typeof f === 'string') : [] };
  } catch {
    return fresh;
  }
};

const keep = async (rt: Runtime, out: string, receipt: Receipt): Promise<void> => {
  await rt.fs.mkdir(rt.path.dirname(out));
  await rt.fs.writeFile(receiptFile(out), JSON.stringify(receipt, null, 2) + '\n');
};

/** The key a new job of this order is asked for under: the order's, or the one after its last failed job. */
const nextKey = (r: Receipt): string => {
  const last = r.failed[r.failed.length - 1];
  return last === undefined ? r.operationKey : operationKeyOf({ upscale: r.operationKey, after: last });
};

const inPlace = async (rt: Runtime, out: string, r: Receipt): Promise<boolean> =>
  r.videoSha256 !== undefined && (await rt.fs.readFile(out).then((bytes) => sha256(bytes) === r.videoSha256, () => false));

/** The quote of the order; a 503, or a platform that does not have the service yet (404), is UpscaleUnavailable. */
const quoted = (rt: Runtime, source: Source, to: UpscaleResolution): Promise<number> =>
  quoteVideoEnhancement(rt, source.seconds, to).catch((e: unknown) => {
    if (e instanceof PopostApiError && e.code === 'UPSTREAM_ERROR' && (e.status === 503 || e.status === undefined)) throw new UpscaleUnavailable();
    if (e instanceof PopostApiError && (e.code === 'NOT_FOUND' || e.status === 404)) throw new UpscaleUnavailable();
    throw e;
  });

/** What this order costs (a free quote), as a line of the command's price; nothing when its job was paid for already. */
export const upscalePrice = async (rt: Runtime, o: UpscaleOrder, source: Source): Promise<PriceItem[]> => {
  if ((await receiptOf(rt, o, source)).id) return [];
  const credits = await quoted(rt, source, o.to);
  return [{ kind: 'upscale', what: rt.path.basename(o.file) + ' (' + source.width + 'x' + source.height + ') to ' + o.to, credits, seconds: Math.round(source.seconds * 100) / 100 }];
};

/** A job that failed, or a refusal of its run: remembered (the next run takes a new key), then reported. */
const failed = async (rt: Runtime, out: string, r: Receipt, id: string): Promise<never> => {
  await keep(rt, out, { version: 1, tool: r.tool, to: r.to, sourceSha256: r.sourceSha256, operationKey: r.operationKey, failed: [...r.failed, id] });
  throw new ToolError(UNAVAILABLE);
};

/** Reads a running job every 15 s until it is ready or failed, for at most an hour; a line on stderr every minute. */
const untilDone = async (rt: Runtime, job: VideoEnhancement): Promise<VideoEnhancement> => {
  const started = rt.now().getTime();
  let last = job, said = started, failures = 0, pause = POLL_MS;
  while (last.state === 'running') {
    const now = rt.now().getTime();
    if (now - started >= WAIT_LIMIT_MS) throw new ToolError('popost.ai is still working on the video after 60 min; run the same command again later: it waits for the same job, without a new charge.');
    if (now - said >= PROGRESS_MS) {
      rt.stderr('popost.ai is raising the video to ' + job.resolution + ' (' + Math.round((now - started) / 60_000) + ' min so far; a minute of video takes several)\n');
      said = now;
    }
    await sleep(rt, pause);
    try {
      last = await readVideoEnhancement(rt, job.id);
      failures = 0;
      pause = POLL_MS;
    } catch (e) {
      if (!(e instanceof PopostApiError && e.code === 'RATE_LIMITED')) failures += 1;
      const wait = waitAfter(e, failures);
      if (wait === undefined) throw e;
      pause = Math.max(wait, POLL_MS);
    }
  }
  return last;
};

/** A new order: quoted and held against what is left, the source uploaded, the job run (charged once). */
const ordered = async (rt: Runtime, o: UpscaleOrder, source: Source, receipt: Receipt, wallet: Wallet): Promise<VideoEnhancement> => {
  wallet.check(await quoted(rt, source, o.to), 'Raising ' + rt.path.basename(o.file) + ' to ' + o.to + ' with popost.ai');
  const operationKey = nextKey(receipt);
  const job = await startVideoEnhancement(rt, { operationKey, sizeBytes: source.bytes.length, resolution: o.to });
  if (job.uploadUrl) await uploadMp4(rt, job.uploadUrl, source.bytes, rt.path.basename(o.file));
  try {
    return await runVideoEnhancement(rt, job.id, wallet.left, HINT);
  } catch (e) {
    if (e instanceof AmbiguousSubmitError) throw new ToolError(e.message);
    if (e instanceof PopostApiError && e.code === 'UPSTREAM_ERROR' && e.status !== 503) return failed(rt, o.out, receipt, job.id);
    if (e instanceof PopostApiError && e.code === 'UPSTREAM_ERROR') throw new ToolError(UNAVAILABLE);
    throw e;
  }
};

export interface Upscaled {
  /** The size of the file written; null while it is pending. */
  width: number | null;
  height: number | null;
  chargedCredits: number;
  /** The result was paid for by an earlier run. */
  kept?: true;
  /** noWait: the job was run (and paid for) and is still being made; job is its id on the platform. */
  pending?: true;
  job?: string;
}

/** The paid result downloaded into o.out, measured, with its receipt. */
const written = async (rt: Runtime, o: UpscaleOrder, receipt: Receipt, job: VideoEnhancement): Promise<Pick<Upscaled, 'width' | 'height'>> => {
  if (job.state !== 'ready' || !job.videoUrl) throw new ToolError('The popost.ai job is ' + (job.state || 'not ready') + '; run the same command again.');
  const bytes = await downloadPaid(rt, job.videoUrl, { what: 'the video', again: AGAIN, maxBytes: MAX_RESULT_BYTES, tryMs: DOWNLOAD_TRY_MS });
  // An MP4 names its type in a box at the start ("ftyp").
  if (bytes.length < 1024 || new TextDecoder('latin1').decode(bytes.slice(4, 8)) !== 'ftyp') throw new ToolError('popost.ai did not return an MP4 for the video. ' + AGAIN);
  await rt.fs.mkdir(rt.path.dirname(o.out));
  await rt.fs.writeFile(o.out, bytes);
  const size = await probe(rt, o.out).then((p) => ({ width: p.width, height: p.height }), () => ({ width: job.width, height: job.height }));
  await keep(rt, o.out, { ...receipt, id: job.id, chargedCredits: job.chargedCredits, videoSha256: sha256(bytes), ...(size.width && size.height ? { width: size.width, height: size.height } : {}) });
  return size;
};

/**
 * The result of this order in o.out. Paid for before: the file that is there, or the same result downloaded again, for
 * nothing. Otherwise it is quoted, held against what is left in `wallet`, uploaded, run, waited for and downloaded;
 * with o.noWait a job still being made comes back pending, and the same order later picks it up.
 */
export const upscale = async (rt: Runtime, o: UpscaleOrder, source: Source, wallet: Wallet): Promise<Upscaled> => {
  const kept = await receiptOf(rt, o, source);
  const paidBefore = kept.id !== undefined;
  if (paidBefore && (await inPlace(rt, o.out, kept))) return { width: kept.width ?? null, height: kept.height ?? null, chargedCredits: 0, kept: true };
  const first = kept.id !== undefined ? await readVideoEnhancement(rt, kept.id) : await ordered(rt, o, source, kept, wallet);
  const receipt: Receipt = { ...kept, id: first.id };
  if (!paidBefore) {
    if (first.state !== 'failed') await keep(rt, o.out, receipt);
    wallet.pay(first.state === 'failed' ? 0 : first.chargedCredits);
  }
  const charged = paidBefore ? 0 : first.chargedCredits;
  if (o.noWait && first.state === 'running') return { width: null, height: null, chargedCredits: charged, pending: true, job: first.id };
  const job = await untilDone(rt, first);
  if (job.state === 'failed') {
    if (!paidBefore) wallet.refund(charged);
    return failed(rt, o.out, kept, job.id);
  }
  return { ...(await written(rt, o, receipt, job)), chargedCredits: charged, ...(paidBefore ? { kept: true as const } : {}) };
};
