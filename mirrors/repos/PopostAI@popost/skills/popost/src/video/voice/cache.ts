/**
 * Lines spoken by popost.ai (and by the user's own speaker, voice/index.ts, under the name of its command), kept on
 * this machine by what was asked: the voice, the words and the speed. Speaking the
 * same line again (a fill run again with another --fit-tempo, a line kept while others changed, the same line twice in
 * a script) reads it from here: nothing is sent, nothing is charged, and the clip is byte for byte the one the platform
 * made. Kept under the working directory's .popost/video-cache/voice/, as the measurements are (measure/cache.ts);
 * POPOST_VIDEO_CACHE=off turns it off. An entry that does not match its own record is ignored and the line is spoken
 * again; a cache that cannot be written only loses the reuse.
 */
import { sha256 } from '../../core/util';
import type { Runtime } from '../../runtime';

const FORMAT = 'popost-voice-cache';
const VERSION = 1;

/** A kept line: the WAV as the platform made it, its word times (seconds) when it gave them, and the operation that made it. */
export interface KeptLine { audio: Uint8Array; words?: unknown[]; operationKey: string; variant?: string }

const keyOf = (voiceId: string, text: string, speed: number): string => sha256(JSON.stringify({ format: FORMAT, version: VERSION, voiceId, text, speed }));
const baseOf = (rt: Runtime, key: string): string => rt.path.join(rt.path.resolve(rt.cwd), '.popost', 'video-cache', 'voice', key);
const off = (rt: Runtime): boolean => rt.env.POPOST_VIDEO_CACHE === 'off';

export const keptLine = async (rt: Runtime, voiceId: string, text: string, speed: number): Promise<KeptLine | undefined> => {
  if (off(rt)) return undefined;
  const key = keyOf(voiceId, text, speed);
  const base = baseOf(rt, key);
  try {
    const record = JSON.parse(await rt.fs.readText(base + '.json')) as { format?: string; key?: string; audioSha256?: string; operationKey?: string; words?: unknown; variant?: unknown };
    const audio = await rt.fs.readFile(base + '.wav');
    if (record.format !== FORMAT || record.key !== key || record.audioSha256 !== sha256(audio) || typeof record.operationKey !== 'string') return undefined;
    return { audio, operationKey: record.operationKey, ...(Array.isArray(record.words) ? { words: record.words } : {}), ...(typeof record.variant === 'string' ? { variant: record.variant } : {}) };
  } catch {
    return undefined;
  }
};

/** Keeps a line just spoken. The record goes last: it names the audio's hash, so a half-written entry never matches. */
export const keepLine = async (rt: Runtime, voiceId: string, text: string, speed: number, line: KeptLine): Promise<void> => {
  if (off(rt)) return;
  const key = keyOf(voiceId, text, speed);
  const base = baseOf(rt, key);
  const temporary = base + '.' + rt.randomUUID() + '.tmp';
  try {
    await rt.fs.mkdir(rt.path.dirname(base));
    await rt.fs.writeFile(temporary, line.audio);
    await rt.fs.rename(temporary, base + '.wav');
    const record = { format: FORMAT, key, voiceId, text, speed, operationKey: line.operationKey, audioSha256: sha256(line.audio), ...(line.words ? { words: line.words } : {}), ...(line.variant ? { variant: line.variant } : {}) };
    await rt.fs.writeFile(temporary, JSON.stringify(record));
    await rt.fs.rename(temporary, base + '.json');
  } catch {
    await rt.fs.rm(temporary).catch(() => undefined);
  }
};
