/**
 * The original video of a parsed video post, beside its pictures. `GET /inspirations/{id}/video` (free) answers a signed
 * link to the file the platform gave; it is downloaded as `video.mp4` (`.webm`, `.mov`) and becomes the bundle's `video`
 * resource, the reference that shot, subtitle and sound analysis read. The type comes from the file header, never from
 * the URL or the server's word.
 *
 * A missing video never fails the parse: platforms that give only the cover (`coverOnly` in `link platforms`, when it lists any), links
 * the platform no longer serves or a failed download leave the pictures and text, and the outcome says why, so the agent
 * asks the user for the file instead of guessing. In the web Agent (image posts only) the platform refuses video
 * endpoints with VIDEO_GENERATION_DISABLED: then the parse quietly has no video, as a picture post would.
 */
import { sha256 } from '../core/util';
import { msg } from '../i18n';
import type { Runtime } from '../runtime';
import { downloadResult, type PopostClient } from './api';
import { isRecord } from './base';
import { ImageProviderError, PopostApiError } from './errors';

/** The server keeps source videos up to this size. */
export const MAX_VIDEO_BYTES = 200 * 1024 * 1024;
const REQUEST_TIMEOUT_SEC = 300;
const DOWNLOAD_TIMEOUT_SEC = 600;

const EXTENSIONS: Readonly<Record<string, string>> = { 'video/mp4': '.mp4', 'video/quicktime': '.mov', 'video/webm': '.webm' };
/** ISO BMFF boxes a file may open with when `ftyp` is not first (older QuickTime writers) */
const LEADING_BOXES = ['moov', 'mdat', 'free', 'wide', 'skip'];

export interface SavedVideo {
  readonly file: string;
  readonly path: string;
  readonly mimeType: string;
  readonly sha256: string;
  readonly bytes: number;
}

export type VideoOutcome =
  | { readonly saved: SavedVideo }
  | { readonly missing: { readonly code: string; readonly error: string } }
  /** the caller may not fetch videos (the web Agent): nothing to report */
  | { readonly skipped: true };

const ascii = (bytes: Uint8Array, from: number, to: number): string => String.fromCharCode(...bytes.subarray(from, to));

/** MP4 / QuickTime / WebM from the first bytes; `claimed` only decides between MP4 and QuickTime without an `ftyp` box. */
export const sniffVideoMime = (head: Uint8Array, claimed: string): string | null => {
  if (head.length >= 4 && head[0] === 0x1a && head[1] === 0x45 && head[2] === 0xdf && head[3] === 0xa3) return 'video/webm';
  if (head.length < 12) return null;
  const box = ascii(head, 4, 8);
  if (box === 'ftyp') return ascii(head, 8, 12) === 'qt  ' ? 'video/quicktime' : 'video/mp4';
  if (LEADING_BOXES.includes(box)) return claimed === 'video/quicktime' ? 'video/quicktime' : 'video/mp4';
  return null;
};

const missing = (code: string, error: string): VideoOutcome => ({ missing: { code, error } });

/** The signed link for the post's video, or why there is none (any refusal of the platform is an answer, not a crash). */
const videoLink = async (client: PopostClient, inspirationId: string): Promise<{ url: string; mimeType: string } | VideoOutcome> => {
  let answer: unknown;
  try {
    answer = await client.request('GET', `/inspirations/${encodeURIComponent(inspirationId)}/video`, { timeoutSec: REQUEST_TIMEOUT_SEC });
  } catch (error) {
    if (error instanceof PopostApiError && error.code === 'VIDEO_GENERATION_DISABLED') return { skipped: true };
    if (error instanceof PopostApiError) return missing(error.code || 'API_ERROR', error.message);
    if (error instanceof ImageProviderError) return missing('API_ERROR', error.message);
    throw error;
  }
  if (!isRecord(answer) || typeof answer.url !== 'string' || typeof answer.mimeType !== 'string' || !EXTENSIONS[answer.mimeType])
    return missing('BAD_RESPONSE', msg('the answer for the post video has no usable link', '帖子视频的响应里没有可用的链接'));
  return { url: answer.url, mimeType: answer.mimeType };
};

/** Downloads the video of a parsed video post into `outDir`. `retry` is what the user is told to do about a failed download. */
export const downloadVideo = async (rt: Runtime, client: PopostClient, inspirationId: string, outDir: string, retry: string): Promise<VideoOutcome> => {
  const link = await videoLink(client, inspirationId);
  if (!('url' in link)) return link;
  const what = msg('the post video', '帖子视频');
  const tmp = rt.path.join(outDir, 'video.download');
  let raw: Uint8Array;
  try {
    raw = await downloadResult(rt, link.url, tmp, MAX_VIDEO_BYTES, DOWNLOAD_TIMEOUT_SEC, { what, retry });
  } catch (error) {
    await rt.fs.rm(tmp).catch(() => undefined);
    if (error instanceof PopostApiError) return missing(error.code || 'DOWNLOAD_FAILED', error.message);
    throw error;
  }
  const mimeType = sniffVideoMime(raw.subarray(0, 16), link.mimeType);
  if (!mimeType) {
    await rt.fs.rm(tmp);
    return missing('BAD_RESPONSE', msg(`the download of ${what} is not an MP4/MOV/WebM video; ${retry}`, `${what}下载的内容不是 MP4/MOV/WebM 视频；${retry}`));
  }
  const file = `video${EXTENSIONS[mimeType]}`;
  const path = rt.path.join(outDir, file);
  await rt.fs.rename(tmp, path);
  return { saved: { file, path, mimeType, sha256: sha256(raw), bytes: raw.length } };
};
