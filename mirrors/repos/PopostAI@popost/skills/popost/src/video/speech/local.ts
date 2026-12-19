/**
 * The local transcriber: speech to words with times on this machine, with no account and nothing sent anywhere.
 * `popost video transcriber prepare` puts it in the user's popost directory (`<home>/.popost/transcriber`, moved with
 * POPOST_HOME): the sherpa-onnx runtime for Node (Apache-2.0) and the models it runs on the CPU. Two models hear every
 * stretch of speech: Qwen3-ASR 0.6B (Alibaba Cloud, Apache-2.0) writes the text and SenseVoice Small (FunAudioLLM,
 * FunASR Model Open Source License 1.1) gives a time for every character; the light set is SenseVoice alone. Silero
 * VAD (MIT) finds the stretches. None of this is part of the popost package: prepare downloads it at the user's word,
 * from the addresses below, and nothing is ever downloaded anywhere else.
 *
 * The transcriber itself is assets/video/local-transcriber/transcribe.cjs, started with the Node that runs the CLI:
 * the same contract as a transcriber of the user's own (speech/index.ts), so the engine treats both alike.
 */
import { credentialsDir } from '../../credentials';
import type { Runtime } from '../../runtime';
import { withTempDir } from '../host';
import { lastLines, toolEnv, ToolError } from '../tool';
import type { RawTranscript, Transcriber } from './types';

export const PREPARE = 'popost video transcriber prepare';

/** The runtime, pinned: the transcriber is written against this version's interface. */
export const RUNTIME = { name: 'sherpa-onnx-node', version: '2.0.4', license: 'Apache-2.0' } as const;

/** Where the models come from; a mirror that serves the same files under the same names can stand in. */
export const MODELS_URL_ENV = 'POPOST_TRANSCRIBER_MODELS_URL';
const MODELS_URL = 'https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models';

export interface ModelSpec {
  /** What the model does here: the clock (a time for every character), the text, or finding the stretches of speech. */
  readonly role: 'clock' | 'text' | 'stretches';
  readonly title: string;
  readonly by: string;
  readonly license: string;
  /** The file to download and, for an archive, the directory it unpacks to; a plain file keeps its name. */
  readonly file: string;
  readonly dir?: string;
  readonly bytes: number;
  readonly sha256: string;
  /** What must be there afterwards, under models/. */
  readonly needs: readonly string[];
}

const CLOCK_DIR = 'sherpa-onnx-sense-voice-zh-en-ja-ko-yue-int8-2025-09-09';
const TEXT_DIR = 'sherpa-onnx-qwen3-asr-0.6B-int8-2026-03-25';

export const MODELS: readonly ModelSpec[] = [
  {
    role: 'stretches', title: 'Silero VAD', by: 'Silero Team', license: 'MIT', file: 'silero_vad.onnx', bytes: 643854,
    sha256: '9e2449e1087496d8d4caba907f23e0bd3f78d91fa552479bb9c23ac09cbb1fd6', needs: ['silero_vad.onnx'],
  },
  {
    role: 'clock', title: 'SenseVoice Small', by: 'FunAudioLLM (Alibaba Group)', license: 'FunASR Model Open Source License Agreement 1.1',
    file: CLOCK_DIR + '.tar.bz2', dir: CLOCK_DIR, bytes: 165783878,
    sha256: '7305f7905bfcf77fa0b39388a313f3da35c68d971661a65475b56fb2162c8e63', needs: [CLOCK_DIR + '/model.int8.onnx', CLOCK_DIR + '/tokens.txt'],
  },
  {
    role: 'text', title: 'Qwen3-ASR 0.6B', by: 'Alibaba Cloud (Qwen)', license: 'Apache-2.0',
    file: TEXT_DIR + '.tar.bz2', dir: TEXT_DIR, bytes: 878702423,
    sha256: '393f8a14e2f5fb96746aaab342997a40641001fbd5bf9592a080a8329178ee96',
    needs: [TEXT_DIR + '/conv_frontend.onnx', TEXT_DIR + '/encoder.int8.onnx', TEXT_DIR + '/decoder.int8.onnx', TEXT_DIR + '/tokenizer/vocab.json', TEXT_DIR + '/tokenizer/merges.txt', TEXT_DIR + '/tokenizer/tokenizer_config.json'],
  },
];

/** The models of a set: everything, or without the text model (`--light`). */
export const modelsOf = (set: LocalSet): readonly ModelSpec[] => MODELS.filter((m) => set === 'full' || m.role !== 'text');

export const modelUrl = (rt: Runtime, m: ModelSpec): string => (rt.env[MODELS_URL_ENV]?.trim() || MODELS_URL).replace(/\/+$/, '') + '/' + m.file;

export type LocalSet = 'full' | 'light';

/** What prepare leaves when it has finished: the transcriber reads it, and its presence is what "prepared" means. */
export interface LocalState {
  readonly version: 1;
  readonly runtime: string;
  readonly clock: string;
  readonly text?: string;
}

export const STATE_FILE = 'state.json';
/** The line of the runner's stderr that names the failure (a model that would not load), else its last lines. */
const whyStopped = (stderr: string): string => {
  const named = stderr.split('\n').map((l) => l.trim()).find((l) => /failed|error/i.test(l));
  return named ? named.slice(0, 300) : lastLines(stderr, 2);
};

/** The transcriber's directory; undefined on a host without a home directory (the CLI run in-process). */
export const localHome = (rt: Runtime): string | undefined => {
  const dir = credentialsDir(rt);
  return dir === undefined ? undefined : rt.path.join(dir, 'transcriber');
};

/** The Node that runs the CLI, which also runs the transcriber; undefined where the CLI is not a process of its own. */
export const nodeOf = (rt: Runtime): string | undefined => rt.install?.execPath ?? rt.processes?.selfCommand[0];

/** Why this host cannot have a local transcriber; undefined when it can. */
export const localUnsupported = (rt: Runtime): string | undefined =>
  !rt.programs ? 'this host runs no local programs'
    : localHome(rt) === undefined ? 'this host has no home directory to keep the models in'
      : !nodeOf(rt) ? 'the popost command line is not running as a program of its own here'
        : undefined;

const isState = (v: unknown): v is LocalState =>
  typeof v === 'object' && v !== null && (v as LocalState).version === 1 && typeof (v as LocalState).clock === 'string' && typeof (v as LocalState).runtime === 'string';

/** What prepare finished here, or undefined: read on every command that may transcribe, so it is one small file. */
export const localState = async (rt: Runtime): Promise<LocalState | undefined> => {
  const home = localUnsupported(rt) ? undefined : localHome(rt);
  if (!home) return undefined;
  const parsed: unknown = await rt.fs.readText(rt.path.join(home, STATE_FILE)).then((t) => JSON.parse(t) as unknown, () => undefined);
  return isState(parsed) ? parsed : undefined;
};

export const setOf = (state: LocalState): LocalSet => (state.text ? 'full' : 'light');

/** The script that hears (and the one that downloads), in the package. */
export const scriptOf = (rt: Runtime, name: 'transcribe' | 'fetch'): string => rt.path.join(rt.skillRoot, 'assets', 'video', 'local-transcriber', name + '.cjs');

const isRaw = (v: unknown): v is RawTranscript =>
  typeof v === 'object' && v !== null && typeof (v as RawTranscript).language === 'string' && Array.isArray((v as RawTranscript).words);

/** The prepared local transcriber, or undefined when prepare has not finished here. */
export const localTranscriber = async (rt: Runtime): Promise<Transcriber | undefined> => {
  const state = await localState(rt);
  const home = localHome(rt), node = nodeOf(rt), programs = rt.programs;
  if (!state || !home || !node || !programs) return undefined;
  return {
    transcribe: (file, language) =>
      withTempDir(rt, 'popost-video-asr-', async (dir) => {
        const out = rt.path.join(dir, 'out.json');
        const r = await programs.run([node, scriptOf(rt, 'transcribe'), file, out, ...(language ? [language] : [])], { onStdout: () => undefined, env: { ...toolEnv(rt), POPOST_TRANSCRIBER_HOME: home }, lowPriority: true }).catch((e: unknown) => {
          throw new ToolError('The local transcriber could not be started (' + (e instanceof Error ? e.message : String(e)) + ').');
        });
        if (r.code !== 0) throw new ToolError('The local transcriber stopped (exit ' + r.code + '): ' + whyStopped(r.stderr) + ' | popost video transcriber status says what is installed; popost video transcriber remove, then ' + PREPARE + ', sets it up afresh.');
        const parsed: unknown = JSON.parse(await rt.fs.readText(out));
        if (!isRaw(parsed)) throw new ToolError('The local transcriber wrote something that is not { language, words }.');
        return parsed;
      }),
  };
};
