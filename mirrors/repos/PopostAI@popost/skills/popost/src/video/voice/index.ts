import { assertSeparateAudio } from '../native-audio';
/**
 * A voice for new lines: each line is spoken into its own clip, the clips' lengths give the timing, and the clips are
 * laid on one track at the frames the timing says. With a connected popost.ai account the lines are spoken there in a
 * platform voice (hosted.ts: `popost:default-male`, `popost:default-female`, `popost:<id>`), paid in credits that the
 * command prices first and spends only with --confirm --max-credits N. A speaker of the user's own goes first for any
 * other voice name: POPOST_TTS_CMD names a command, called as
 *   <command> <text.txt> <out.wav> [voice] [speed]
 * skills/popost/tools/video/tts-sherpa-kokoro is one such command for the development loop.
 */
import type { Runtime } from '../../runtime';
import { runFfmpeg, runFfmpegOk } from '../media/ffmpeg';
import { runTool } from '../tool';
import { NOTHING, type Wallet } from '../wallet';
import { mapLimit, toolCommand, withTempDir } from '../host';
import { sha256 } from '../../core/util';
import { keepLine, keptLine } from './cache';
import { hasHostedVoice, hostedSpeaker, VOICE_JOBS } from './hosted';

export interface Speaker {
  /** Speaks text into a WAV file at out. voice and speed are passed on as given. */
  speak(text: string, out: string, opts?: { voice?: string; speed?: number }): Promise<void>;
  /** True when lines in `voice` are spoken elsewhere (popost.ai): speakLines then speaks several at once. */
  remote?(voice?: string): boolean;
  /**
   * True when the speaker times every word it says in `voice` (<out>.words.json): a narration is then spoken in takes,
   * several lines a call (retarget/takes.ts), and the lines are found in it by those times.
   */
  timed?(voice?: string): boolean | Promise<boolean>;
}

const VARIABLE = 'POPOST_TTS_CMD';

/** Whether lines in `voice` are spoken by popost.ai: a `popost:` voice, or any voice without a speaker of the user's own. */
export const speaksHosted = (rt: Runtime, voice?: string): boolean =>
  hasHostedVoice(rt) && (!toolCommand(rt, VARIABLE) || Boolean(voice?.startsWith('popost:')));

/**
 * The speaker of a command: popost.ai's for a `popost:` voice (or for every voice when POPOST_TTS_CMD is not set), paid
 * within `wallet` (nothing without one); the one behind POPOST_TTS_CMD for other voices; undefined with neither.
 */
export const commandSpeaker = (rt: Runtime, wallet: Wallet = NOTHING()): Speaker | undefined => {
  const custom = toolCommand(rt, VARIABLE);
  if (!custom && !hasHostedVoice(rt)) return undefined;
  const hosted = hostedSpeaker(rt, wallet);
  return {
    remote: (voice) => !custom || Boolean(voice?.startsWith('popost:')),
    timed: (voice) => (!custom || voice?.startsWith('popost:') ? hosted.timed!(voice) : false),
    speak: async (text, out, opts = {}) => { await assertSeparateAudio(rt, rt.project?.dir); return !custom || opts.voice?.startsWith('popost:') ? hosted.speak(text, out, opts) : speakOwn(rt, custom, text, out, opts); },
  };
};

/**
 * A line spoken by the user's own speaker (POPOST_TTS_CMD), kept like popost.ai's (cache.ts) under the name of the
 * command and the voice it was given: a fill run again (another --fit-tempo, a line kept while others changed) takes
 * the lines it already has instead of speaking them again, which a speaker on the network also downloads again. A
 * speaker whose settings live outside its command line (a voice in its own environment) speaks the same line the same
 * way until `.popost/video-cache/voice/` is deleted; POPOST_VIDEO_CACHE=off speaks every line.
 */
const speakOwn = async (rt: Runtime, command: readonly string[], text: string, out: string, opts: { voice?: string; speed?: number }): Promise<void> => {
  const voice = 'command:' + sha256(command.join(' ')) + ':' + (opts.voice ?? '');
  const speed = opts.speed ?? 1;
  const kept = await keptLine(rt, voice, text, speed);
  if (kept) {
    await rt.fs.writeFile(out, kept.audio);
    if (kept.words?.length) await rt.fs.writeFile(out + '.words.json', JSON.stringify({ words: kept.words }) + '\n');
    return;
  }
  await withTempDir(rt, 'popost-video-tts-', async (dir) => {
    const file = rt.path.join(dir, 'text.txt');
    await rt.fs.writeFile(file, text);
    await runTool(rt, VARIABLE, 'The speaker', [file, out, opts.voice ?? '', String(speed)]);
  });
  const words = await rt.fs.readText(out + '.words.json').then((t) => (JSON.parse(t) as { words?: unknown }).words, () => undefined);
  await keepLine(rt, voice, text, speed, { audio: await rt.fs.readFile(out), operationKey: 'local', ...(Array.isArray(words) ? { words } : {}) });
};

/** Length of an audio file in seconds, by decoding it to nothing and reading the last time ffmpeg reports. */
export const audioSeconds = async (rt: Runtime, file: string): Promise<number> => {
  const r = await runFfmpeg(rt, ['-i', file, '-vn', '-f', 'null', '-']);
  const times = [...r.stderr.matchAll(/time=(\d+):(\d+):([\d.]+)/g)];
  const last = times[times.length - 1];
  if (r.code !== 0 || !last) throw new Error('Could not read the length of ' + file + '.');
  return Number(last[1]) * 3600 + Number(last[2]) * 60 + Number(last[3]);
};

export interface VoiceLine {
  text: string;
  /** The clip of this line, or undefined for an empty line. */
  file?: string;
  /** Length of the clip in frames, silence at both ends removed; 0 for an empty line. */
  frames: number;
  /**
   * The words of the clip with their times in seconds from its first sound, when the speaker gave them (it wrote
   * <out.wav>.words.json: { "words": [{ "text", "start", "end" }] }, seconds from the start of the file it wrote).
   */
  words?: SpokenTime[];
}

export interface SpokenTime { text: string; start: number; end: number }

/** The word times a speaker left beside its clip, moved so that the first word starts at 0 (the clip is trimmed to its first sound). */
const wordsBeside = async (rt: Runtime, clip: string): Promise<SpokenTime[] | undefined> => {
  const file = clip + '.words.json';
  const raw = await rt.fs.readText(file).then((t) => JSON.parse(t) as { words?: unknown }, () => undefined);
  await rt.fs.rm(file);
  const list = Array.isArray(raw?.words) ? (raw.words as Partial<SpokenTime>[]).filter((w): w is SpokenTime => typeof w.text === 'string' && typeof w.start === 'number' && typeof w.end === 'number') : [];
  const first = list[0];
  if (!first) return undefined;
  return list.map((w) => ({ text: w.text, start: Math.max(0, w.start - first.start), end: Math.max(0, w.end - first.start) }));
};

/** Silence at the start and at the end of a clip is cut off, so that a line starts on its first sound. */
const TRIM = 'silenceremove=start_periods=1:start_threshold=-45dB:detection=peak,areverse,silenceremove=start_periods=1:start_threshold=-45dB:detection=peak,areverse';

/**
 * Speaks every non-empty line into dir/line-NN.wav (48 kHz mono, trimmed) and measures it. popost.ai speaks VOICE_JOBS
 * lines at once (Speaker.remote); a speaker on this machine one at a time. The lines come back in their order.
 */
export const speakLines = async (rt: Runtime, o: { lines: string[]; dir: string; speaker: Speaker; fps: number; voice?: string; speed?: number; name?: string }): Promise<VoiceLine[]> => {
  await rt.fs.mkdir(o.dir);
  const jobs = o.speaker.remote?.(o.voice) ? VOICE_JOBS : 1;
  return mapLimit(o.lines, jobs, async (raw, i): Promise<VoiceLine> => {
    const text = raw.trim();
    if (!text) return { text, frames: 0 };
    const rawFile = rt.path.join(o.dir, 'raw-' + (o.name ?? 'line') + '-' + String(i + 1).padStart(2, '0') + '.wav');
    const file = rt.path.join(o.dir, (o.name ?? 'line') + '-' + String(i + 1).padStart(2, '0') + '.wav');
    await o.speaker.speak(text, rawFile, { ...(o.voice ? { voice: o.voice } : {}), ...(o.speed ? { speed: o.speed } : {}) });
    const words = await wordsBeside(rt, rawFile);
    await runFfmpegOk(rt, ['-y', '-i', rawFile, '-af', TRIM, '-ar', '48000', '-ac', '1', '-c:a', 'pcm_s16le', file]);
    await rt.fs.rm(rawFile);
    return { text, file, frames: Math.max(1, Math.ceil((await audioSeconds(rt, file)) * o.fps)), ...(words ? { words } : {}) };
  });
};

/** A stretch of a clip laid on the track: seconds from .. to of file (to: its end), heard from second at of the track. */
export interface VoicePiece { file: string; from: number; to?: number; at: number }

/** A piece cut out of a clip fades in and out over this long (seconds): a cut, even in a pause, never clicks. */
const CUT_FADE_SECONDS = 0.008;

/** Lays pieces of clips on one track of `seconds`. Writes AAC (or WAV, by the extension of out). */
export const mixPieces = async (rt: Runtime, o: { pieces: readonly VoicePiece[]; seconds: number; out: string }): Promise<void> => {
  if (!o.pieces.length) throw new Error('There is no spoken line to mix.');
  await rt.fs.mkdir(rt.path.dirname(o.out));
  const fades = (p: VoicePiece): string => {
    const fade = p.to === undefined ? CUT_FADE_SECONDS : Math.min(CUT_FADE_SECONDS, Math.max(0, p.to - p.from) / 2);
    return (p.from > 0 ? 'afade=t=in:st=0:d=' + fade.toFixed(6) + ',' : '') + (p.to === undefined ? '' : 'afade=t=out:st=' + Math.max(0, p.to - p.from - fade).toFixed(6) + ':d=' + fade.toFixed(6) + ',');
  };
  const cut = (p: VoicePiece): string => (p.from > 0 || p.to !== undefined ? 'atrim=start=' + p.from.toFixed(6) + (p.to === undefined ? '' : ':end=' + p.to.toFixed(6)) + ',asetpts=PTS-STARTPTS,' + fades(p) : '');
  const chains = o.pieces.map((p, i) => '[' + i + ':a]' + cut(p) + 'aresample=48000,adelay=delays=' + Math.round(p.at * 48000) + 'S:all=1[a' + i + ']');
  const mix = o.pieces.map((_p, i) => '[a' + i + ']').join('') + (o.pieces.length > 1 ? 'amix=inputs=' + o.pieces.length + ':normalize=0:dropout_transition=0,' : '') +
    'aresample=async=1:first_pts=0,apad=whole_dur=' + o.seconds.toFixed(6) + ',atrim=end=' + o.seconds.toFixed(6) + '[out]';
  const codec = o.out.endsWith('.wav') ? ['-c:a', 'pcm_s16le'] : ['-c:a', 'aac', '-b:a', '160k'];
  await runFfmpegOk(rt, ['-y', ...o.pieces.flatMap((p) => ['-i', p.file]), '-filter_complex', [...chains, mix].join(';'), '-map', '[out]', ...codec, o.out]);
};

/** Lays the clips on one track: clip i starts at frame starts[i]. Writes AAC (or WAV, by the extension of out). */
export const mixLines = (rt: Runtime, o: { lines: VoiceLine[]; starts: number[]; fps: number; totalFrames: number; out: string }): Promise<void> =>
  mixPieces(rt, { pieces: o.lines.flatMap((l, i) => (l.file ? [{ file: l.file, from: 0, at: (o.starts[i] ?? 0) / o.fps }] : [])), seconds: o.totalFrames / o.fps, out: o.out });
