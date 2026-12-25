/**
 * `popost video doctor` and `popost video probe`: what this machine can do for video, and what a video file is.
 */
import { printJson } from '../../core/util';
import type { Runtime } from '../../runtime';
import { cpuBudgetOf, toolCommand } from '../host';
import { FfmpegError, ffmpegPath, hasFfmpeg, probe, runFfmpeg } from '../media/ffmpeg';
import { audioSeconds } from '../voice/index';
import { connected } from '../hosted-api';
import { musicEnabled } from '../music/hosted';
import { projectCache } from './clean';
import { localState } from '../speech/local';
import { command, userPath, type Commands } from './shared';

/** The optional tools a user can plug in, and the environment variable that names each. */
const TOOLS = { readText: 'POPOST_OCR_CMD', transcribe: 'POPOST_ASR_CMD', speak: 'POPOST_TTS_CMD', generate: 'POPOST_GEN_CMD' } as const;

const ffmpegVersion = async (rt: Runtime): Promise<string | null> => {
  if (!(await hasFfmpeg(rt))) return null;
  const text = new TextDecoder().decode((await runFfmpeg(rt, ['-version'])).stdout);
  return text.match(/ffmpeg version (\S+)/)?.[1] ?? 'unknown';
};

const canDraw = async (rt: Runtime): Promise<string | true> => {
  try {
    await (await rt.launchBrowser('frames')).close();
    return true;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
};

const HOSTED = 'popost.ai';
const LOCAL = 'local';
const HOSTED_NOTE = {
  speak: 'popost: voices (popost:default-male, popost:default-female: free for a limited time for accounts with a current plan, while the catalog has a free voice; popost:<id> from popost video voice list), paid voices with word times; for non-AI-video or explicit external audio work, never required for model-native clip audio',
  transcribe: 'popost.ai transcribes the speech (a transcriber of your own in POPOST_ASR_CMD goes first when it is set, then the local one when popost video transcriber prepare put it here)',
  music: 'popost video music make: background music generated from a description, only when the user asked for generated music in their own words (popost video music plan --music generated --asked); never proposed or made by default. Priced by its length (popost video music quote). When the generator is not available the quote says so and the plan has no generated bed. popost video music separate: the music taken out of a generated clip, also only when the user asked for it. Both are paid only after the user said yes to their own price (--agreed)',
  paid: 'read live prices before paid work; each paid command prints its price without --confirm (exit code 3) and charges only with --confirm --max-credits N under valid scope/account/cost authorization',
};
const CONNECT = 'When this task needs hosted speech or generation, reuse an existing connection or use popost auth login (recommended). Supported voice-over/transcription then need no local models; the built-in clip generator is selected through POPOST_GEN_CMD="popost video generate". Preserve any selected profile prefix in that command. User tools in POPOST_TTS_CMD / POPOST_ASR_CMD / POPOST_GEN_CMD remain options. Local work needs no account login; connection does not authorize spending.';

/** What a person timing a first run should know: a reader or transcriber may fetch its model then (minutes). */
const FIRST_RUN = 'Prepare only a selected local reader/transcriber this task needs. Its first run may require substantial model downloads: apply the preparation scope first, reuse compatible caches, and verify a short real input before production. Hosted services do not require local speech-model installation; paid checks still need fee authorization.';

const doctor = command(
  'what this machine has for video: ffmpeg, a browser to draw frames with, the CPU budget the work keeps to, and the optional tools named in the environment; run in a video project, also what its caches take on the disk (cache)',
  {},
  async (_args, rt) => {
    const [version, browser] = await Promise.all([rt.programs ? ffmpegVersion(rt) : null, canDraw(rt)]);
    const named = Object.fromEntries(Object.entries(TOOLS).map(([name, variable]) => [name, toolCommand(rt, variable) ? variable : null]));
    // A connected account speaks, transcribes and makes music with popost.ai (the user's own tool goes first where it is set).
    const account = connected(rt);
    // The local transcriber (popost video transcriber prepare) goes before popost.ai's, after the user's own.
    const local = (await localState(rt)) ? LOCAL : null;
    const tools = { ...named, transcribe: named.transcribe ?? local ?? (account ? HOSTED : null), speak: named.speak ?? (account ? HOSTED : null), music: musicEnabled(rt) ? HOSTED : null };
    const offers = account ? { hosted: HOSTED_NOTE } : { connect: CONNECT };
    const missing = [
      ...(rt.programs ? [] : ['this host cannot run local programs, so no video command works here']),
      ...(rt.programs && version === null ? ['ffmpeg was not found: install it or set POPOST_FFMPEG (asked for "' + ffmpegPath(rt) + '")'] : []),
      ...(browser === true ? [] : [browser]),
    ];
    const budget = rt.programs ? cpuBudgetOf(rt) : undefined;
    const cpus = budget ? { budget: budget.cpus, from: budget.source } : null;
    const reading = named.readText !== null || named.transcribe !== null;
    const cache = await projectCache(rt);
    printJson(rt, { ok: missing.length === 0, ffmpeg: version, browser: browser === true, cpus, tools, ...(cache ? { cache } : {}), ...offers, ...(reading ? { note: FIRST_RUN } : {}), ...(missing.length ? { missing, next: 'Keep the Popost route and selected providers. Install missing ordinary FFmpeg/Chrome dependencies from official distributions within task preparation, set POPOST_FFMPEG/POPOST_CHROME if needed, rerun doctor and a minimal render. If browser startup is sandbox-blocked, use an allowed host runtime or report that restriction; do not substitute an Agent-written production pipeline.' } : { next: 'Verify a minimal Popost render in this runtime before paid production. AI video models own native speech and soundtrack by default; no separate audio-provider interview is needed.' }) });
    return missing.length ? 2 : 0;
  },
);

/** A file without a picture that ffmpeg can play (a voice, a song): its length; otherwise the probe's own error. */
const soundOnly = async (rt: Runtime, file: string, e: unknown): Promise<{ hasVideo: false; hasAudio: true; duration: number }> => {
  if (!(e instanceof FfmpegError && e.message.startsWith('No video stream') && /Stream #0:\d+[^\n]*: Audio:/.test(e.stderr))) throw e;
  return { hasVideo: false, hasAudio: true, duration: Math.round((await audioSeconds(rt, file)) * 1000) / 1000 };
};

const probeCommand = command(
  'size, frame rate, exact frame count, duration and sound of a video file; the duration of an audio file',
  { positionals: [{ name: 'video', help: 'a video (or audio) file ffmpeg can read' }] },
  async (args, rt) => {
    const file = userPath(rt, args.req('video'));
    printJson(rt, { ok: true, ...(await probe(rt, file).catch((e: unknown) => soundOnly(rt, file, e))) });
  },
);

export const mediaCommands: Commands = { doctor, probe: probeCommand };
