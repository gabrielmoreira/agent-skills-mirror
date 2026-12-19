/**
 * The music taken out of a generated clip (`popost video music separate`): an AI clip is made with speech, music and
 * effects in one sound track, so a clip that is already made keeps its music, and a new bed has to give way to it.
 * popost.ai takes that sound apart into the music and everything else; the clip is then written again beside the
 * original with everything but the music (the picture is copied as it is, nothing is generated again), and the bed is
 * heard under it.
 *
 * Only on the user's own request, as generated music (hosted.ts), and paid only after their yes to its price. One clip
 * (its bytes) is one order: a receipt beside the result (<out>.separation.json) keeps the job and the hashes, so the
 * same command again keeps the file that is there or downloads the paid tracks again, and nothing is paid twice. A job
 * that failed was refunded and is remembered; the next run asks for a new one.
 *
 * The new clip has the records of the original, for its own bytes: its speech receipt (the same lines at the same times;
 * a measurement of them stays valid, since nothing moves), its cast and what it was made from. Its mode receipt no
 * longer says that it carries music, which is what makes the bed give way.
 */
import { readJson, sha256 } from '../../core/util';
import { AmbiguousSubmitError, PopostApiError } from '../../providers/errors';
import { projectTask } from '../../providers/task';
import { sleep } from '../../providers/time';
import type { Runtime } from '../../runtime';
import { materialReceiptFile, readMaterialReceipt } from '../generate/provenance';
import { withTempDir } from '../host';
import { operationKeyOf, quoteSoundSeparation, readSoundSeparation, runSoundSeparation, startSoundSeparation, uploadWav, type SeparatedTrack, type SoundSeparation } from '../hosted-api';
import { probe, runFfmpeg, runFfmpegOk } from '../media/ffmpeg';
import { recordNativeClips } from '../native-audio';
import { downloadPaid } from '../paid-download';
import { CAST_RECEIPT } from '../project/subject-cast';
import { readModeReceipt, writeModeReceipt } from '../sound/modes';
import { POLL_MS, waitAfter } from '../speech/hosted';
import { ToolError } from '../tool';
import { audioSeconds } from '../voice/index';
import type { PriceItem, Wallet } from '../wallet';

/** What the platform takes: a sound of 2 s to 6 minutes. */
export const MIN_SECONDS = 2;
export const MAX_SECONDS = 360;
const MAX_TRACK_BYTES = 150 * 1024 * 1024;
const WAIT_LIMIT_MS = 20 * 60_000;
const PROGRESS_MS = 30_000;
/** A returned track whose length differs from the clip's sound by more than this (seconds) may have moved the words. */
const DRIFT_SECONDS = 0.1;

const HINT = 'Run the same command again: the same clip reuses the same job.';
const AGAIN = 'Run the same command again: the separation is paid for and is downloaded again without a new charge.';
export const UNAVAILABLE = 'popost.ai could not take the music out of this clip (the service is not available now); nothing was charged. Run the same command again later, or keep the clip with its own music and say so.';

export interface SeparateOrder {
  /** The project directory. */
  dir: string;
  /** The clip and the file to write, as paths in the project. */
  clip: string;
  out: string;
  /** The user's own words: what asked for it, and what said yes to its price. */
  asked: string;
  agreed?: string;
}

interface Receipt {
  version: 1;
  tool: 'popost-hosted-separation';
  clip: string;
  sourceSha256: string;
  operationKey: string;
  asked: string;
  agreed?: string;
  /** The job that was paid for, once the platform has run it. */
  id?: string;
  chargedCredits?: number;
  videoSha256?: string;
  musicFound?: boolean;
  /** Jobs of this order that gave no result (failed and refunded) or whose result is gone, in order. */
  failed: string[];
}

/** The clip cannot be separated as asked. Nothing was sent or charged. */
export class SeparationRefused extends Error {
  override name = 'SeparationRefused';
}
/** The service is switched off, down or not there yet (the platform's 503 or 404 on the quote): said once, never asked in a loop. */
export class SeparationUnavailable extends Error {
  override name = 'SeparationUnavailable';
  constructor() {
    super('Taking the music out of a clip is not available on popost.ai right now; nothing was charged.');
  }
}

export interface Source { sha256: string; seconds: number }

const full = (rt: Runtime, o: Pick<SeparateOrder, 'dir'>, file: string): string => rt.path.resolve(o.dir, file);

/** The clip as it is on disk; SeparationRefused when it has no sound, or a length the platform does not take. */
export const readSource = async (rt: Runtime, o: SeparateOrder): Promise<Source> => {
  const file = full(rt, o, o.clip), p = await probe(rt, file);
  if (!p.hasAudio) throw new SeparationRefused(o.clip + ' has no sound: there is no music to take out.');
  if (p.duration < MIN_SECONDS || p.duration > MAX_SECONDS) throw new SeparationRefused(o.clip + ' is ' + p.duration.toFixed(1) + ' s long; popost.ai separates sounds of ' + MIN_SECONDS + ' to ' + MAX_SECONDS + ' s.');
  return { sha256: sha256(await rt.fs.readFile(file)), seconds: p.duration };
};

const receiptFile = (out: string): string => out + '.separation.json';

const receiptOf = async (rt: Runtime, o: SeparateOrder, source: Source): Promise<Receipt> => {
  const scope = (rt.project ? (await projectTask(rt, rt.project, true).catch(() => undefined))?.id : undefined) ?? full(rt, o, o.out);
  const operationKey = operationKeyOf({ separate: scope, source: source.sha256 });
  const fresh: Receipt = { version: 1, tool: 'popost-hosted-separation', clip: o.clip, sourceSha256: source.sha256, operationKey, asked: o.asked, failed: [] };
  const kept = await readJson<Partial<Receipt>>(rt, receiptFile(full(rt, o, o.out))).catch(() => undefined);
  if (!kept || kept.operationKey !== operationKey) return fresh;
  return {
    ...fresh, ...(typeof kept.asked === 'string' ? { asked: kept.asked } : {}), ...(typeof kept.agreed === 'string' ? { agreed: kept.agreed } : {}), ...(typeof kept.id === 'string' ? { id: kept.id } : {}),
    ...(typeof kept.chargedCredits === 'number' ? { chargedCredits: kept.chargedCredits } : {}), ...(typeof kept.videoSha256 === 'string' ? { videoSha256: kept.videoSha256 } : {}),
    ...(typeof kept.musicFound === 'boolean' ? { musicFound: kept.musicFound } : {}), failed: Array.isArray(kept.failed) ? kept.failed.filter((f): f is string => typeof f === 'string') : [],
  };
};

const keep = async (rt: Runtime, o: SeparateOrder, receipt: Receipt): Promise<void> => {
  const out = full(rt, o, o.out);
  await rt.fs.mkdir(rt.path.dirname(out));
  await rt.fs.writeFile(receiptFile(out), JSON.stringify(receipt, null, 2) + '\n');
};

const nextKey = (r: Receipt): string => {
  const last = r.failed[r.failed.length - 1];
  return last === undefined ? r.operationKey : operationKeyOf({ separate: r.operationKey, after: last });
};

const quoted = (rt: Runtime, seconds: number): Promise<number> =>
  quoteSoundSeparation(rt, seconds).catch((e: unknown) => {
    if (e instanceof PopostApiError && e.code === 'UPSTREAM_ERROR' && (e.status === 503 || e.status === undefined)) throw new SeparationUnavailable();
    if (e instanceof PopostApiError && (e.code === 'NOT_FOUND' || e.status === 404)) throw new SeparationUnavailable();
    throw e;
  });

/** What this order costs (a free quote), as a line of the command's price; nothing when its job was paid for already. */
export const separationPrice = async (rt: Runtime, o: SeparateOrder, source: Source): Promise<PriceItem[]> =>
  (await receiptOf(rt, o, source)).id ? [] : [{ kind: 'separation', what: 'the music taken out of ' + o.clip, credits: await quoted(rt, source.seconds), seconds: Math.round(source.seconds * 100) / 100 }];

/** The job of this order is over without a result: the next run takes a new key, and its price is agreed anew. */
const over = (rt: Runtime, o: SeparateOrder, r: Receipt, id: string): Promise<void> => {
  const { id: _id, chargedCredits: _credits, videoSha256: _video, musicFound: _music, agreed: _agreed, ...order } = r;
  return keep(rt, o, { ...order, failed: [...r.failed, id] });
};

/** A job that failed, or a refusal of its run: remembered, then reported. */
const failed = async (rt: Runtime, o: SeparateOrder, r: Receipt, id: string, failure: string | null): Promise<never> => {
  await over(rt, o, r, id);
  throw new ToolError(failure === 'rejected' ? 'popost.ai refused the sound of this clip; nothing was charged. Keep the clip with its own music and say so.' : UNAVAILABLE);
};

/** The job paid for by an earlier run. The platform keeps its tracks for some days: after that only a new separation helps. */
const paidJob = async (rt: Runtime, o: SeparateOrder, r: Receipt, id: string): Promise<SoundSeparation> => {
  try {
    return await readSoundSeparation(rt, id);
  } catch (e) {
    if (!(e instanceof PopostApiError && (e.code === 'NOT_FOUND' || e.status === 404))) throw e;
    await over(rt, o, r, id);
    throw new ToolError('popost.ai no longer keeps the sound it separated for this clip, and ' + o.out + ' is not there as it was written. Nothing was charged. Run the same command again: it prints the price of a new separation.');
  }
};

/** The clip's sound from the first picture on, as the platform takes it: a WAV of 48 kHz, stereo, 16-bit. */
const soundOf = (rt: Runtime, clip: string): Promise<Uint8Array> =>
  withTempDir(rt, 'popost-separate-', async (temp) => {
    const wav = rt.path.join(temp, 'sound.wav');
    // A mono sound goes to both sides at its own level: ffmpeg's own step from one channel to two makes it 3 dB quieter.
    const mono = /Audio: [^\n]*\bmono\b/.test((await runFfmpeg(rt, ['-i', clip])).stderr);
    await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-i', clip, '-map', '0:a:0', '-vn', '-af', (mono ? 'pan=stereo|c0=c0|c1=c0,' : '') + 'aresample=async=1:first_pts=0', '-ac', '2', '-ar', '48000', '-c:a', 'pcm_s16le', '-map_metadata', '-1', wav]);
    return rt.fs.readFile(wav);
  });

/** A new order: quoted and held against what is left, the sound uploaded, the job run (charged once). */
const ordered = async (rt: Runtime, o: SeparateOrder, source: Source, receipt: Receipt, wallet: Wallet): Promise<SoundSeparation> => {
  wallet.check(await quoted(rt, source.seconds), 'Taking the music out of ' + o.clip + ' with popost.ai');
  const wav = await soundOf(rt, full(rt, o, o.clip));
  const job = await startSoundSeparation(rt, { operationKey: nextKey(receipt), sizeBytes: wav.length });
  if (job.uploadUrl) await uploadWav(rt, job.uploadUrl, wav, 'the sound of ' + o.clip);
  try {
    return await runSoundSeparation(rt, job.id, wallet.left, HINT);
  } catch (e) {
    if (e instanceof AmbiguousSubmitError) throw new ToolError(e.message);
    if (e instanceof PopostApiError && e.code === 'CONTENT_REJECTED') return failed(rt, o, receipt, job.id, 'rejected');
    if (e instanceof PopostApiError && e.code === 'UPSTREAM_ERROR' && e.status !== 503) return failed(rt, o, receipt, job.id, null);
    if (e instanceof PopostApiError && e.code === 'UPSTREAM_ERROR') throw new ToolError(UNAVAILABLE);
    throw e;
  }
};

const untilDone = async (rt: Runtime, job: SoundSeparation): Promise<SoundSeparation> => {
  const started = rt.now().getTime();
  let last = job, said = started, failures = 0, pause = POLL_MS;
  while (last.state === 'running') {
    const now = rt.now().getTime();
    if (now - started >= WAIT_LIMIT_MS) throw new ToolError('popost.ai is still separating the sound after 20 min; run the same command again later: it waits for the same job, without a new charge.');
    if (now - said >= PROGRESS_MS) {
      rt.stderr('popost.ai is taking the music out of the clip (' + Math.round((now - started) / 1000) + ' s so far)\n');
      said = now;
    }
    await sleep(rt, pause);
    try {
      last = await readSoundSeparation(rt, job.id);
      failures = 0;
      pause = POLL_MS;
    } catch (e) {
      if (!(e instanceof PopostApiError && e.code === 'RATE_LIMITED')) failures += 1;
      const wait = waitAfter(e, failures);
      if (wait === undefined) throw e;
      pause = wait;
    }
  }
  return last;
};

const isWav = (b: Uint8Array): boolean => b.length > 44 && new TextDecoder('latin1').decode(b.slice(0, 4)) === 'RIFF' && new TextDecoder('latin1').decode(b.slice(8, 12)) === 'WAVE';

/** The clip again with these tracks as its only sound (mixed at their own level), the picture copied; returns the longest difference in length. */
const remade = (rt: Runtime, clip: string, out: string, tracks: readonly SeparatedTrack[], seconds: number): Promise<number> =>
  withTempDir(rt, 'popost-separate-', async (temp) => {
    const files: string[] = [];
    let drift = 0;
    for (const [i, t] of tracks.entries()) {
      const bytes = await downloadPaid(rt, t.audioUrl, { what: 'the separated sound', again: AGAIN, maxBytes: MAX_TRACK_BYTES });
      if (!isWav(bytes)) throw new ToolError('popost.ai did not return a WAV for the separated sound. ' + AGAIN);
      const file = rt.path.join(temp, 'track-' + i + '.wav');
      await rt.fs.writeFile(file, bytes);
      files.push(file);
      drift = Math.max(drift, Math.abs((await audioSeconds(rt, file).catch(() => seconds)) - seconds));
    }
    const made = rt.path.join(temp, 'clip' + rt.path.extname(out));
    const sound = files.length === 0 ? ['-an']
      : files.length === 1 ? ['-map', '1:a:0', '-c:a', 'aac', '-b:a', '192k']
      : ['-filter_complex', files.map((_, i) => '[' + (i + 1) + ':a:0]').join('') + 'amix=inputs=' + files.length + ':normalize=0[a]', '-map', '[a]', '-c:a', 'aac', '-b:a', '192k'];
    await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-i', clip, ...files.flatMap((f) => ['-i', f]), '-map', '0:v:0', ...sound, '-c:v', 'copy', '-movflags', '+faststart', made]);
    await rt.fs.mkdir(rt.path.dirname(out));
    await rt.fs.writeFile(out, await rt.fs.readFile(made));
    return drift;
  });

/** The records of the original clip, written for the new one's bytes. */
const carryRecords = async (rt: Runtime, o: SeparateOrder, silent: boolean): Promise<void> => {
  const from = full(rt, o, o.clip), to = full(rt, o, o.out), videoSha256 = sha256(await rt.fs.readFile(to));
  const speech = silent ? undefined : await readJson<Record<string, unknown>>(rt, from + '.speech.json').catch(() => undefined);
  // An exhibit silences the bed too: without its music the clip is heard as speech or as ambience.
  const kept = (await readModeReceipt(rt, from))?.sound;
  await writeModeReceipt(rt, to, { sound: silent ? 'silent' : kept && kept !== 'exhibit' ? kept : speech ? 'speech' : 'ambience' });
  if (speech) {
    const wav = to + '.speech.wav', was = speech.videoSha256, measured = speech.measured as Record<string, unknown> | undefined;
    await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-i', to, '-map', '0:a:0', '-vn', '-ac', '1', '-ar', '48000', '-c:a', 'pcm_s16le', wav]);
    await rt.fs.writeFile(to + '.speech.json', JSON.stringify({
      ...speech, videoSha256, audioSha256: sha256(await rt.fs.readFile(wav)), audio: rt.path.basename(wav), separatedFrom: o.clip,
      ...(measured ? { measured: measured.videoSha256 === was ? { ...measured, videoSha256 } : measured } : {}),
    }, null, 2));
  }
  const cast = await rt.fs.readFile(from + CAST_RECEIPT).catch(() => undefined);
  if (cast) await rt.fs.writeFile(to + CAST_RECEIPT, cast);
  const material = await readMaterialReceipt(rt, from);
  if (material) await rt.fs.writeFile(materialReceiptFile(to), JSON.stringify({ ...material, sha256: videoSha256 }, null, 2) + '\n');
  await recordNativeClips(rt, o.dir, [o.out]);
};

export interface Separated {
  chargedCredits: number;
  /** Whether a music track came back: without one the clip had none to take out. */
  musicFound: boolean;
  /** Nothing but music came back: the new clip is silent. */
  silent?: true;
  /** The returned sound is this many seconds longer or shorter than the clip's: the words may have moved off the lips. */
  drift?: number;
  /** The separation was paid for by an earlier run. */
  kept?: true;
}

/**
 * The clip without its music in o.out. Paid for before: the file that is there, or the same tracks downloaded again, for
 * nothing. Otherwise it is quoted, held against what is left in `wallet`, uploaded, run, waited for and written.
 */
export const separate = async (rt: Runtime, o: SeparateOrder, source: Source, wallet: Wallet): Promise<Separated> => {
  const kept = await receiptOf(rt, o, source), out = full(rt, o, o.out);
  const paidBefore = kept.id !== undefined;
  if (paidBefore && kept.videoSha256 && (await rt.fs.readFile(out).then((b) => sha256(b) === kept.videoSha256, () => false))) return { chargedCredits: 0, musicFound: kept.musicFound ?? true, kept: true };
  const first = kept.id !== undefined ? await paidJob(rt, o, kept, kept.id) : await ordered(rt, o, source, kept, wallet);
  const receipt: Receipt = { ...kept, ...(o.agreed ? { agreed: o.agreed } : {}), id: first.id };
  const charged = paidBefore || first.state === 'failed' ? 0 : first.chargedCredits;
  if (!paidBefore && first.state !== 'failed') {
    await keep(rt, o, receipt);
    wallet.pay(charged);
  }
  const job = await untilDone(rt, first);
  if (job.state === 'failed') {
    if (!paidBefore) wallet.refund(charged);
    return failed(rt, o, kept, job.id, job.failure);
  }
  if (job.state !== 'ready') throw new ToolError('The popost.ai job is ' + (job.state || 'not ready') + '; run the same command again.');
  const rest = job.tracks.filter((t) => t.kind !== 'music'), musicFound = rest.length < job.tracks.length;
  const drift = await remade(rt, full(rt, o, o.clip), out, rest, job.seconds || source.seconds);
  await carryRecords(rt, o, rest.length === 0);
  await keep(rt, o, { ...receipt, chargedCredits: job.chargedCredits, videoSha256: sha256(await rt.fs.readFile(out)), musicFound });
  return { chargedCredits: charged, musicFound, ...(rest.length ? {} : { silent: true as const }), ...(drift > DRIFT_SECONDS ? { drift: Math.round(drift * 100) / 100 } : {}), ...(paidBefore ? { kept: true as const } : {}) };
};
