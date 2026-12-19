/**
 * The review of a sitting's clips side by side, after they are made (sitting.ts). Requests that carried the sitting's
 * picture are no proof: a model may still drop what the person wears or holds, or move the room. So, as for the product
 * (product/review.ts), a sheet is drawn and a verdict is recorded against the very bytes that were looked at: one row
 * per file of the sitting, its picture (blue frame) on the left and frames of the file from its opening, middle and end
 * beside it (production/sitting-review.json). The program draws the sheet and requires the verdict; it does not judge.
 * Whoever looks holds each row against what the sitting "shares" says, nothing else.
 *
 * passed: every row keeps what the sitting shares. failed: something differs; the clip is made again within the agreed
 * repair allowance, or the difference is written into the delivery notes. unseen: whoever ran it cannot look at
 * pictures; the user is told and given the sheet. A changed clip, picture or "shares" sets the sitting pending again.
 */
import { sha256, writeJson } from '../../core/util';
import { isRecord } from '../../providers/base';
import type { Runtime } from '../../runtime';
import { withTempDir } from '../host';
import { extractFrames } from '../media/decode';
import { probe, runFfmpegOk } from '../media/ffmpeg';
import { defaultSeconds, type Verdict } from '../product/review';
import { error, warning } from '../project/check-common';
import type { Problem } from '../types';
import { readSittings, sittingFrameFile, takeSittingFrame, type Sitting } from './sitting';

export const SITTING_REVIEW_FILE = 'production/sitting-review.json';

export interface SittingReviewEntry {
  /** What the sheets show and the verdict is about: the "shares" text, the picture's bytes and each file's bytes. */
  fingerprint: string;
  shares: string;
  picture: string;
  files: string[];
  sheets: string[];
  status: Verdict;
  by?: 'agent' | 'user';
  note?: string;
  at?: string;
}
export interface SittingReviewRecord { version: 1; sittings: Record<string, SittingReviewEntry> }

export const readSittingReview = async (rt: Runtime, dir: string): Promise<SittingReviewRecord> => {
  const data: unknown = await rt.fs.readText(rt.path.join(dir, SITTING_REVIEW_FILE)).then((t) => JSON.parse(t) as unknown, () => undefined);
  return isRecord(data) && isRecord(data.sittings) ? { version: 1, sittings: data.sittings as Record<string, SittingReviewEntry> } : { version: 1, sittings: {} };
};

const writeReview = async (rt: Runtime, dir: string, record: SittingReviewRecord): Promise<void> => {
  await rt.fs.mkdir(rt.path.join(dir, 'production'));
  await writeJson(rt, rt.path.join(dir, SITTING_REVIEW_FILE), record);
};

const bytesOf = (rt: Runtime, dir: string, file: string): Promise<string | null> => rt.fs.readFile(rt.path.resolve(dir, file)).then(sha256, () => null);

/** The sitting as it stands in the project: its picture (a frame is taken again from its clip) and the files that exist. */
const current = async (rt: Runtime, dir: string, s: Sitting, take: boolean): Promise<{ picture?: string; files: string[]; fingerprint?: string }> => {
  const frame = s.frame ? { ...s, frame: s.frame } : undefined;
  const picture = s.picture ?? (frame ? (take ? await takeSittingFrame(rt, dir, frame).catch(() => undefined) : sittingFrameFile(frame)) : undefined);
  const files = (await Promise.all(s.files.map(async (f) => ((await rt.fs.stat(rt.path.resolve(dir, f))) ? f : undefined)))).filter((f): f is string => f !== undefined);
  const pictureBytes = picture ? await bytesOf(rt, dir, picture) : null;
  if (!picture || pictureBytes === null || !files.length) return { files, ...(picture ? { picture } : {}) };
  const fingerprint = sha256(JSON.stringify([s.shares, pictureBytes, await Promise.all(files.map(async (f) => [f, await bytesOf(rt, dir, f)]))]));
  return { picture, files, fingerprint };
};

/** How a tile of the sheet is drawn: fitted into a 16:9 box, framed. */
const BOX = { w: 384, h: 216, edge: 6 } as const;
const PICTURE_EDGE = '0x2F6FD0';
const FRAME_EDGE = '0x1A1A1A';
/** Rows of one sheet: more files make more sheets, each small enough to open at full size. */
export const ROWS_A_SHEET = 4;

const tile = (i: number, edge: string): string =>
  '[' + i + ':v]scale=' + BOX.w + ':' + BOX.h + ':force_original_aspect_ratio=decrease:flags=area,pad=' + BOX.w + ':' + BOX.h + ':(ow-iw)/2:(oh-ih)/2:color=0x101010,pad=iw+' + 2 * BOX.edge + ':ih+' + 2 * BOX.edge + ':' + BOX.edge + ':' + BOX.edge + ':color=' + edge + ',setsar=1[t' + i + ']';

/** One sheet: per row the sitting's picture, then the frames of one file. */
const compose = async (rt: Runtime, picture: string, rows: readonly (readonly string[])[], out: string): Promise<void> => {
  const inputs: string[] = [];
  const parts: string[] = [];
  const rowNames: string[] = [];
  rows.forEach((frames, r) => {
    const first = inputs.length;
    inputs.push(picture, ...frames);
    const tiles = [picture, ...frames].map((_f, k) => first + k);
    parts.push(...tiles.map((i, k) => tile(i, k === 0 ? PICTURE_EDGE : FRAME_EDGE)));
    parts.push(tiles.map((i) => '[t' + i + ']').join('') + 'hstack=inputs=' + tiles.length + '[r' + r + ']');
    rowNames.push('[r' + r + ']');
  });
  const graph = parts.join(';') + ';' + (rowNames.length > 1 ? rowNames.join('') + 'vstack=inputs=' + rowNames.length : rowNames[0] + 'null');
  await rt.fs.mkdir(rt.path.dirname(out));
  await runFfmpegOk(rt, ['-y', '-loglevel', 'error', ...inputs.flatMap((f) => ['-i', f]), '-filter_complex', graph, '-frames:v', '1', '-q:v', '3', out]);
};

/** The frames of a file to show in its row: a picture is itself; a clip, its opening, middle and end. */
const rowOf = async (rt: Runtime, file: string, tmp: string): Promise<{ frames: string[]; seconds: number[] }> => {
  if (!/\.(mp4|mov|webm)$/i.test(file)) return { frames: [file], seconds: [] };
  const p = await probe(rt, file);
  const fps = p.fps > 0 ? p.fps : 30;
  const seconds = defaultSeconds(p.frames / fps);
  const frames = [...new Set(seconds.map((s) => Math.min(Math.max(0, p.frames - 1), Math.round(s * fps))))];
  const got = await extractFrames(rt, file, frames, tmp);
  return { frames: frames.map((f) => got.get(f) as string), seconds };
};

export interface BuiltSheet { id: string; picture: string; files: string[]; sheets: string[]; shares: string; missing: string[] }

/** Draws the sheets of a sitting from its files as they are, and sets its review pending for them. out: the sheets' folder (default review/sitting). */
export const buildSittingSheets = async (rt: Runtime, o: { dir: string; id: string; out?: string }): Promise<BuiltSheet> => {
  const s = (await readSittings(rt, o.dir)).sittings[o.id];
  if (!s) throw new Error('The project has no sitting "' + o.id + '" (' + 'production/sittings.json is written by popost video materials from the "sitting" of its requests).');
  const sitting: Sitting = { id: o.id, ...s };
  const now = await current(rt, o.dir, sitting, true);
  if (!now.picture || !now.fingerprint) throw new Error(now.files.length ? 'The picture of sitting "' + o.id + '" (' + (now.picture ?? 'its frame') + ') is not there: ' + (sitting.frame ? 'its clip ' + sitting.frame.clip + ' is not made yet.' : 'put the look picture back into the project.') : 'No file of sitting "' + o.id + '" is made yet (' + sitting.files.join(', ') + ').');
  const outDir = o.out ?? rt.path.join(o.dir, 'review', 'sitting');
  const sheets: string[] = [];
  await withTempDir(rt, 'popost-sitting-', async (tmp) => {
    const rows: string[][] = [];
    for (const [k, f] of now.files.entries()) rows.push((await rowOf(rt, rt.path.resolve(o.dir, f), rt.path.join(tmp, String(k)))).frames);
    for (let k = 0; k * ROWS_A_SHEET < rows.length; k++) {
      const file = rt.path.join(outDir, o.id + (rows.length > ROWS_A_SHEET ? '-' + (k + 1) : '') + '.jpg');
      await compose(rt, rt.path.resolve(o.dir, now.picture as string), rows.slice(k * ROWS_A_SHEET, (k + 1) * ROWS_A_SHEET), file);
      sheets.push(file);
    }
  });
  const record = await readSittingReview(rt, o.dir);
  const entry: SittingReviewEntry = { fingerprint: now.fingerprint, shares: sitting.shares, picture: now.picture, files: now.files, sheets, status: 'pending' };
  await writeReview(rt, o.dir, { version: 1, sittings: { ...record.sittings, [o.id]: entry } });
  return { id: o.id, picture: now.picture, files: now.files, sheets, shares: sitting.shares, missing: sitting.files.filter((f) => !now.files.includes(f)) };
};

/** Records the verdict for a sitting whose sheets were drawn from its files, picture and "shares" as they are. */
export const recordSittingVerdict = async (rt: Runtime, o: { dir: string; id: string; status: Exclude<Verdict, 'pending'>; by: 'agent' | 'user'; note: string }): Promise<SittingReviewEntry> => {
  const s = (await readSittings(rt, o.dir)).sittings[o.id];
  const record = await readSittingReview(rt, o.dir);
  const entry = record.sittings[o.id];
  const now = s ? await current(rt, o.dir, { id: o.id, ...s }, false) : undefined;
  if (!entry || !now?.fingerprint || entry.fingerprint !== now.fingerprint) throw new Error('No sheet was drawn for sitting "' + o.id + '" as it is now. Run popost video sitting sheet <project> --sitting ' + o.id + ', open every sheet it writes, then give the verdict.');
  if (!o.note.trim()) throw new Error('A verdict says what was compared and found (--note): for --failed, what differs and in which file.');
  if (o.status === 'unseen' && o.by === 'user') throw new Error('--unseen is for an agent that cannot look at pictures; the user\'s verdict is --passed or --failed.');
  const next: SittingReviewEntry = { ...entry, status: o.status, by: o.by, note: o.note.replace(/\s+/g, ' ').trim(), at: rt.now().toISOString() };
  await writeReview(rt, o.dir, { version: 1, sittings: { ...record.sittings, [o.id]: next } });
  return next;
};

export interface SittingLine { id: string; shares: string; files: string[]; missing: string[]; status: Verdict | 'unchecked'; used: boolean; sheets?: string[]; note?: string }

const usedFiles = async (rt: Runtime, dir: string): Promise<Set<string> | undefined> => {
  const data: unknown = await rt.fs.readText(rt.path.join(dir, 'video.json')).then((t) => JSON.parse(t) as unknown, () => undefined);
  if (!isRecord(data) || !Array.isArray(data.materials)) return undefined;
  return new Set(data.materials.flatMap((m) => (isRecord(m) && typeof m.file === 'string' ? [m.file.replace(/^\.\//, '')] : [])));
};

/**
 * How the review of every sitting of the project stands, for its files as they are. A sitting is reviewed once one of
 * its files is made; used: the project's video.json shows one of them (every sitting counts while there is none).
 */
export const sittingStatus = async (rt: Runtime, dir: string): Promise<SittingLine[]> => {
  const { sittings } = await readSittings(rt, dir);
  const record = await readSittingReview(rt, dir);
  const used = await usedFiles(rt, dir);
  const lines: SittingLine[] = [];
  for (const [id, s] of Object.entries(sittings)) {
    const now = await current(rt, dir, { id, ...s }, false);
    if (!now.files.length) continue;
    const entry = record.sittings[id];
    const fresh = entry !== undefined && now.fingerprint !== undefined && entry.fingerprint === now.fingerprint;
    lines.push({ id, shares: s.shares, files: now.files, missing: s.files.filter((f) => !now.files.includes(f)), status: fresh ? entry.status : 'unchecked', used: used ? now.files.some((f) => used.has(f)) : true, ...(fresh ? { sheets: entry.sheets, ...(entry.note ? { note: entry.note } : {}) } : {}) });
  }
  return lines;
};

/**
 * What stands between the project and its render for delivery: every used sitting has a verdict for its files as they
 * are. A failed or unseen verdict is a warning: what it says goes into the delivery notes unless the clip is made again.
 */
export const sittingProblemsBeforeDelivery = (lines: readonly SittingLine[], project = '<project>'): Problem[] =>
  lines.filter((l) => l.used && l.status !== 'passed').map((l) => {
    const at = 'sitting:' + l.id;
    if (l.status === 'failed') return warning(at, 'The clips of sitting "' + l.id + '" do not keep what they share (' + (l.note ?? 'no note') + ').', 'Make the clip(s) that differ again within the repair allowance the user agreed to (a new file name; --approve-unplanned once covered), then draw the sheet and review again; or, when that is not covered, write the difference into the delivery notes.');
    if (l.status === 'unseen') return warning(at, 'The clips of sitting "' + l.id + '" were not looked at by eye: whoever ran the review cannot look at pictures.', 'Tell the user so, give them the sheet(s) (' + (l.sheets ?? []).join(', ') + ') and record their answer with popost video sitting review ' + project + ' --sitting ' + l.id + ' --passed|--failed --by user --note "<their words>"; until then say it in the delivery notes.');
    return error(at, (l.status === 'pending' ? 'The sheet of sitting "' + l.id + '" was drawn and no verdict was given.' : 'The clips of sitting "' + l.id + '" (' + l.files.join(', ') + ') were not looked at side by side as they are now.'),
      'popost video sitting sheet ' + project + ' --sitting ' + l.id + ', open every sheet, hold each row (the sitting\'s picture in the blue frame, then frames of one file) against what the sitting shares ("' + l.shares + '"), then popost video sitting review ' + project + ' --sitting ' + l.id + ' --passed|--failed|--unseen --note "<what you compared and found>".');
  });
