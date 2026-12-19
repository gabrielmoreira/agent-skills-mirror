/**
 * A result the user paid for (a music track, a line of speech) is downloaded from the signed link the platform gave
 * for it. A GET of that link changes nothing, so a download that fails on the way (a dropped connection, no answer in
 * time, a 5xx of the storage) is tried again, each try with its own time limit, at most DOWNLOAD_TRIES times. Only after
 * the last try does the error reach the command: it names the host and why, and ends with what the caller says the
 * user can do (for a paid result: the same command again downloads it again without a new charge).
 *
 * A 4xx is an answer and is never tried again: the link was refused, most often because it ran out, and the same
 * command again signs a new one. A host that blocks the address, and a turn the host ends, are not tried again either.
 */
import { isHostBlocked, networkReason } from '../core/error-text';
import { checkUrl, isTooLarge, readCapped, userAgent } from '../providers/api';
import { sleep, timeoutSignal } from '../providers/time';
import type { Runtime } from '../runtime';
import { ToolError } from './tool';

/** How many times a download is tried in all. */
export const DOWNLOAD_TRIES = 3;
/** The pauses before the second and the third try. */
export const DOWNLOAD_PAUSES_MS: readonly number[] = [1_000, 3_000];
/** How long one try may take, to the last byte. */
export const DOWNLOAD_TRY_MS = 120_000;

export interface PaidDownload {
  /** What is downloaded, as a message names it: "the music". */
  readonly what: string;
  /** The last sentence of the error: what the user can do now. */
  readonly again: string;
  /** The largest answer taken, in bytes. */
  readonly maxBytes: number;
  /** How long one try may take, in ms (DOWNLOAD_TRY_MS). */
  readonly tryMs?: number;
}

/** Why a try failed, and whether another try may help. */
interface Failure {
  readonly reason: string;
  readonly retry: boolean;
}

const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

const once = async (rt: Runtime, url: string, o: PaidDownload): Promise<Uint8Array | Failure> => {
  let response: Response;
  try {
    response = await rt.fetch(url, { headers: { 'User-Agent': userAgent() }, signal: timeoutSignal(rt, o.tryMs ?? DOWNLOAD_TRY_MS) });
    if (response.ok) return await readCapped(response, o.maxBytes);
  } catch (error) {
    if (isTooLarge(error)) return { reason: 'it is larger than ' + o.maxBytes / 1048576 + ' MiB, more than it can be', retry: false };
    // The host ends the turn: no other try.
    if (rt.signal?.aborted) throw error;
    return { reason: networkReason(error, url), retry: !isHostBlocked(error) };
  }
  await response.body?.cancel().catch(() => undefined);
  if (response.status >= 500) return { reason: 'HTTP ' + response.status, retry: true };
  return { reason: 'HTTP ' + response.status + ': the link was refused, most likely because it ran out, and the same command signs a new one', retry: false };
};

/** The bytes at the signed `url`, tried again after a failure on the way; see the file header. */
export const downloadPaid = async (rt: Runtime, url: string, o: PaidDownload): Promise<Uint8Array> => {
  const href = checkUrl(url, 'the link of ' + o.what);
  for (let attempt = 1; ; attempt += 1) {
    const got = await once(rt, href, o);
    if (got instanceof Uint8Array) return got;
    if (!got.retry || attempt >= DOWNLOAD_TRIES)
      throw new ToolError(capital(o.what) + ' could not be downloaded (' + got.reason + (attempt > 1 ? '; tried ' + attempt + ' times' : '') + '). ' + o.again);
    await sleep(rt, DOWNLOAD_PAUSES_MS[Math.min(attempt, DOWNLOAD_PAUSES_MS.length) - 1] ?? 0);
  }
};
