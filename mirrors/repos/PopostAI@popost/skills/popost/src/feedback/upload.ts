/**
 * Sending a problem report to popost.ai (free): `POST /feedback` reserves it and answers a presigned PUT, the gzip goes
 * there, `POST /feedback/{id}/complete` has the platform check that it arrived. One operation key per run: when the PUT
 * fails or the platform says the upload is missing, the reservation is asked for again with the same key (the same row,
 * a fresh address) and the bytes are sent once more. A rate limit is waited out as the platform says, a few times.
 *
 * The media (media.ts) are declared with the reservation and each goes to its own presigned PUT (`mediaUploads`), before
 * the completion. A media file that cannot be sent does not stop the report: the platform records what arrived and says
 * so in its answer (`media`: `received`, `missing` or `invalid` per file).
 */
import { msg } from '../i18n';
import type { PopostClient } from '../providers/api';
import { isRecord, type JsonRecord } from '../providers/base';
import { PopostApiError } from '../providers/errors';
import { sleep } from '../providers/time';
import { cleanTitle, TASK_ID } from '../providers/task';
import type { Runtime } from '../runtime';
import { VERSION } from '../version';
import type { BuiltFeedback } from './bundle';
import type { MediaFile } from './media';

const RATE_RETRIES = 3;
const MAX_WAIT_SEC = 60;
const UPLOAD_ATTEMPTS = 2;
const AGENT_ID = /^[a-z0-9-]{1,40}$/;

export type MediaState = 'received' | 'missing' | 'invalid';

export interface SentFeedback {
  readonly id: string;
  readonly reference: string;
  readonly receivedAt: string;
  /** What the platform found of each media file, in the order sent; empty from a platform that takes none. */
  readonly media: readonly { readonly file: MediaFile; readonly state: MediaState }[];
}

const rateAware = async <T>(rt: Runtime, call: () => Promise<T>): Promise<T> => {
  for (let attempt = 0; ; attempt++) {
    try {
      return await call();
    } catch (error) {
      if (!(error instanceof PopostApiError) || error.code !== 'RATE_LIMITED' || attempt >= RATE_RETRIES) throw error;
      const asked = Number(error.details.retryAfterSeconds);
      await sleep(rt, Math.ceil((Number.isFinite(asked) && asked > 0 ? Math.min(asked, MAX_WAIT_SEC) : 5) * 1000));
    }
  }
};

const mediaOf = (built: BuiltFeedback): readonly MediaFile[] => built.media?.files ?? [];

/** The body of `POST /feedback`: what the report is, for the team's list; the report itself goes to the upload address. */
export const reservation = (rt: Runtime, built: BuiltFeedback, operationKey: string): JsonRecord => {
  const title = cleanTitle(built.task?.title);
  const task = {
    ...(built.task?.id && TASK_ID.test(built.task.id) ? { id: built.task.id } : {}),
    ...(title ? { title } : {}),
    ...(built.task ? { kind: built.task.kind } : {}),
  };
  return {
    operationKey,
    message: built.message,
    sizeBytes: built.gzip.length,
    sha256: built.sha256,
    ...(AGENT_ID.test(built.agent.id) ? { agent: { id: built.agent.id, ...(built.agent.sessionId ? { sessionId: built.agent.sessionId } : {}) } } : {}),
    ...(Object.keys(task).length ? { task } : {}),
    client: { version: VERSION, os: (rt.platform ?? 'unknown').slice(0, 80) },
    contents: {
      transcript: built.transcript.status,
      transcriptBytes: built.transcript.bytes,
      transcriptLines: built.transcript.lines,
      projectFiles: Object.keys(built.project?.documents ?? {}).length,
      redactions: built.stats.redactions,
      omittedImages: built.stats.omittedImages,
      truncated: built.transcript.truncated,
    },
    ...(built.transcript.request ? { request: built.transcript.request } : {}),
    ...(mediaOf(built).length
      ? { media: mediaOf(built).map((f) => ({ role: f.role, name: f.name, contentType: f.contentType, sizeBytes: f.bytes, sha256: f.sha256 })) }
      : {}),
  };
};

const badAnswer = (what: string): PopostApiError =>
  new PopostApiError(msg(`popost.ai answered ${what} in an unexpected format`, `popost.ai 对 ${what} 的返回格式不符`), { code: 'BAD_RESPONSE' });

interface Ticket {
  readonly id: string;
  readonly reference: string;
  readonly uploadUrl: string | null;
  readonly state: string;
  /** The upload address of each media file, by its index. */
  readonly mediaUploads: ReadonlyMap<number, string>;
}

const mediaUploadsOf = (value: unknown): Map<number, string> =>
  new Map(
    (Array.isArray(value) ? value : [])
      .filter((u): u is { index: number; uploadUrl: string } => isRecord(u) && Number.isInteger(u.index) && typeof u.uploadUrl === 'string')
      .map((u) => [u.index, u.uploadUrl]),
  );

const ticketOf = (data: unknown): Ticket => {
  if (!isRecord(data) || typeof data.id !== 'string' || !/^[A-Za-z0-9-]{1,64}$/.test(data.id) || (data.uploadUrl !== null && typeof data.uploadUrl !== 'string'))
    throw badAnswer('POST /feedback');
  const reference = typeof data.reference === 'string' && data.reference ? data.reference : data.id.slice(0, 8);
  return { id: data.id, reference, uploadUrl: data.uploadUrl as string | null, state: String(data.state ?? ''), mediaUploads: mediaUploadsOf(data.mediaUploads) };
};

const MEDIA_STATES: readonly string[] = ['received', 'missing', 'invalid'];

/** The platform's word on each media file; a file it does not mention did not arrive. */
const mediaStatesOf = (built: BuiltFeedback, answer: unknown): SentFeedback['media'] => {
  const states = new Map(
    (Array.isArray(answer) ? answer : [])
      .filter((m): m is { index: number; state: MediaState } => isRecord(m) && Number.isInteger(m.index) && MEDIA_STATES.includes(String(m.state)))
      .map((m) => [m.index, m.state]),
  );
  return mediaOf(built).map((file, index) => ({ file, state: states.get(index) ?? 'missing' }));
};

/** Each media file to its own address; one that fails is left for the platform to count as missing. */
const sendMedia = async (client: PopostClient, built: BuiltFeedback, ticket: Ticket): Promise<void> => {
  for (const [index, file] of mediaOf(built).entries()) {
    const url = ticket.mediaUploads.get(index);
    if (url) await client.putSigned(url, file.data, file.contentType, file.name, '').catch(() => undefined);
  }
};

/** The platform could not find the bytes, or not all of them: worth sending them again. */
const uploadMissing = (error: unknown): boolean =>
  error instanceof PopostApiError &&
  (error.code === 'UPLOAD_FAILED' ||
    (error.code === 'INVALID_REQUEST' && Array.isArray(error.details.issues) && error.details.issues.some((issue) => isRecord(issue) && issue.path === 'upload')));

const attempt = async (rt: Runtime, client: PopostClient, built: BuiltFeedback, body: JsonRecord): Promise<SentFeedback> => {
  const ticket = ticketOf(await rateAware(rt, () => client.request('POST', '/feedback', { body })));
  // Received already (this operation key went through before): nothing to send.
  if (ticket.state === 'received' && !ticket.uploadUrl) return { id: ticket.id, reference: ticket.reference, receivedAt: rt.now().toISOString(), media: [] };
  if (ticket.uploadUrl)
    await client.putSigned(ticket.uploadUrl, built.gzip, 'application/gzip', 'feedback.json.gz', msg('run the same popost feedback command again', '请再次运行同一条 popost feedback 命令'));
  await sendMedia(client, built, ticket);
  const done = await rateAware(rt, () => client.request('POST', `/feedback/${encodeURIComponent(ticket.id)}/complete`, { body: {} }));
  if (!isRecord(done) || done.id !== ticket.id) throw badAnswer(`POST /feedback/${ticket.id}/complete`);
  return {
    id: ticket.id,
    reference: typeof done.reference === 'string' && done.reference ? done.reference : ticket.reference,
    receivedAt: typeof done.receivedAt === 'string' ? done.receivedAt : rt.now().toISOString(),
    media: mediaStatesOf(built, done.media),
  };
};

/** Reserve, upload, complete; once more with the same operation key when the bytes did not arrive. */
export const sendFeedback = async (rt: Runtime, client: PopostClient, built: BuiltFeedback): Promise<SentFeedback> => {
  const body = reservation(rt, built, rt.randomUUID());
  for (let tries = 1; ; tries++) {
    try {
      return await attempt(rt, client, built, body);
    } catch (error) {
      if (tries >= UPLOAD_ATTEMPTS || !uploadMissing(error)) throw error;
    }
  }
};
