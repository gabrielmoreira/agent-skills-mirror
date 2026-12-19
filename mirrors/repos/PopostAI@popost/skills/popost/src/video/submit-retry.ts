/**
 * A paid request whose endpoint is idempotent on what it sends (an operation key or an idempotency key in its body, or
 * the id of a job the platform charges once) is sent again when its outcome is unknown: a dropped connection, no answer
 * in time, an answer that cannot be read or names no job (AmbiguousSubmitError). The same request again finds what the
 * first one made, or makes it, and is charged at most once, so asking again is how the outcome is found out. Only after
 * the last try does the error reach the command, and it says that the same command is safe to run again.
 *
 * An explicit refusal is an answer and is never sent again here, except one that says the first request is still being
 * worked on (`stillWorking`), on a later try: the outcome is then as unknown as a lost answer.
 */
import { AmbiguousSubmitError } from '../providers/errors';
import { sleep } from '../providers/time';
import type { Runtime } from '../runtime';

/** How many times such a request is sent in all. */
export const SUBMIT_TRIES = 3;
/** The pause before the second try; each next pause is twice the one before (2 s, then 4 s). */
export const SUBMIT_PAUSE_MS = 2_000;

/** What the error of the last try ends with. */
export const SAFE_AGAIN = 'Running the same command again is safe: if the request went through, its key answers it again without a second charge.';

export interface SubmitRetry {
  readonly tries?: number;
  readonly pauseMs?: number;
  /** A refusal that says the request sent before is still being worked on (a later try only). */
  readonly stillWorking?: (error: unknown) => boolean;
}

const textOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/** The error the command answers with once every try is spent. */
const lastWord = (error: unknown, tries: number): AmbiguousSubmitError => {
  const what = error instanceof AmbiguousSubmitError ? error.message : 'popost.ai is still working on the request sent before (' + textOf(error) + ').';
  return new AmbiguousSubmitError(what + ' Asked ' + tries + ' times with the same key. ' + SAFE_AGAIN);
};

/** Sends `send` until it answers, while its outcome stays unknown, at most `tries` times; see the file header. */
export const sendIdempotent = async <T>(rt: Runtime, send: () => Promise<T>, o: SubmitRetry = {}): Promise<T> => {
  const tries = o.tries ?? SUBMIT_TRIES, pause = o.pauseMs ?? SUBMIT_PAUSE_MS;
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await send();
    } catch (error) {
      const unknown = error instanceof AmbiguousSubmitError || (attempt > 1 && o.stillWorking?.(error) === true);
      if (!unknown) throw error;
      if (attempt >= tries) throw lastWord(error, tries);
      await sleep(rt, pause * 2 ** (attempt - 1));
    }
  }
};
