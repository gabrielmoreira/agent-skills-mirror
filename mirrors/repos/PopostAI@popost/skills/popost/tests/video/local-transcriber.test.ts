/**
 * The local transcriber and the work that goes on without credits (src/video/speech/local.ts, src/video/afford.ts):
 * which transcriber a command gets, what `popost video transcriber prepare | status | remove` do, and that describe
 * and the final render never stop for a balance that does not cover popost.ai's part while an account that can pay
 * still sees the price first. No test downloads anything or runs a model: the programs prepare starts are recorded
 * and answered by a fake, and the platform is the in-memory one. The parts that read a video are skipped without ffmpeg.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { sha256 } from '../../src/core/util';
import type { LocalPrograms, Runtime, SelfInstall } from '../../src/runtime';
import { createDiskRuntime, type DiskRuntime } from '../../src/testing/disk';
import { createTestRuntime, runCli } from '../../src/testing/memory';
import { hasFfmpeg, runFfmpegOk } from '../../src/video/media/ffmpeg';
import { speechGate } from '../../src/video/sound/speech-gate';
import { commandTranscriber, transcriberKind } from '../../src/video/speech/index';
import { localState, MODELS, MODELS_URL_ENV, modelUrl, RUNTIME } from '../../src/video/speech/local';
import { ENV, fakePlatform, wav } from './hosted-fake';

const HOME = '/home/u/.popost';
const DIR = HOME + '/transcriber';
const NODE = '/opt/node/bin/node';
const install = { execPath: NODE } as SelfInstall;

/** A machine whose programs are recorded; `answer` does what the real program would leave on the disk. */
const machine = (env: Record<string, string>, answer?: (argv: readonly string[], rt: Runtime) => Promise<number | void>) => {
  const ran: string[][] = [];
  const base = createTestRuntime({ env: { POPOST_HOME: HOME, ...env } });
  const programs: LocalPrograms = {
    parallelism: 2,
    tempDir: async () => '/scratch',
    run: async (argv) => {
      ran.push([...argv]);
      const code = (await answer?.(argv, base)) ?? 0;
      return { code, stdout: new Uint8Array(), stderr: code ? 'it broke' : '' };
    },
  };
  const rt = Object.assign(base, { programs, install, homeDir: '/home/u' });
  return { rt, ran };
};

/** What npm, the downloader and tar leave behind. */
const installs = async (argv: readonly string[], rt: Runtime): Promise<void> => {
  if (argv.includes('install')) await rt.fs.writeFile(DIR + '/node_modules/' + RUNTIME.name + '/package.json', JSON.stringify({ version: RUNTIME.version }));
  if (argv[1]?.endsWith('fetch.cjs')) await rt.fs.writeFile(argv[3] ?? '', 'bytes');
  if (argv[0] === 'tar') for (const m of MODELS) if (argv[2]?.endsWith(m.file)) for (const f of m.needs) await rt.fs.writeFile(argv[4] + '/' + f, 'model');
};

const prepared = async (rt: Runtime, light = false): Promise<void> =>
  rt.fs.writeFile(DIR + '/state.json', JSON.stringify({ version: 1, runtime: RUNTIME.version, clock: 'clock-dir', ...(light ? {} : { text: 'text-dir' }) }));

describe('which transcriber hears', () => {
  it('is your own first, then the prepared local one, then popost.ai with an account, else none', async () => {
    const { rt } = machine(ENV);
    expect(await transcriberKind(rt)).toBe('hosted');
    await prepared(rt);
    expect(await transcriberKind(rt)).toBe('local');
    expect(await transcriberKind(Object.assign(machine({}).rt))).toBeUndefined();
    const own = machine({ ...ENV, POPOST_ASR_CMD: 'my-asr' });
    await prepared(own.rt);
    expect(await transcriberKind(own.rt)).toBe('own');
    // A half-finished preparation (no state file) and a host that is not a program of its own are not "prepared".
    const inProcess = createTestRuntime({ homeDir: '/home/u', env: { POPOST_HOME: HOME, ...ENV } });
    await prepared(inProcess);
    expect([await localState(inProcess), await transcriberKind(inProcess)]).toEqual([undefined, 'hosted']);
  });

  it('runs the packaged script with the Node of the CLI and the directory of the models, and asks popost.ai nothing', async () => {
    const platform = fakePlatform({ balance: 0 });
    const { rt, ran } = machine(ENV, async (argv, r) => r.fs.writeFile(argv[3] ?? '', JSON.stringify({ language: 'zh', words: [{ text: '好', start: 0.1, end: 0.3, confidence: 0.9 }] })));
    Object.assign(rt, { fetch: createTestRuntime({ env: ENV, fetchHandler: platform.handler }).fetch });
    await prepared(rt);
    await rt.fs.writeFile('/work/a.wav', wav());
    const heard = await (await commandTranscriber(rt))?.transcribe('/work/a.wav', 'zh');
    expect(heard).toEqual({ language: 'zh', words: [{ text: '好', start: 0.1, end: 0.3, confidence: 0.9 }] });
    expect(ran[0]?.[0]).toBe(NODE);
    expect(ran[0]?.[1]).toMatch(/assets[\\/]video[\\/]local-transcriber[\\/]transcribe\.cjs$/);
    expect(ran[0]?.slice(2)).toEqual(['/work/a.wav', '/scratch/out.json', 'zh']);
    expect(platform.sent).toHaveLength(0);
  });

  it('says what the transcriber said when it stops', async () => {
    const { rt } = machine({}, async () => 1);
    await prepared(rt);
    await rt.fs.writeFile('/work/a.wav', wav());
    await expect((await commandTranscriber(rt))?.transcribe('/work/a.wav')).rejects.toThrow(/The local transcriber stopped \(exit 1\): it broke.*transcriber remove, then popost video transcriber prepare/);
  });
});

describe('popost video transcriber', () => {
  it('prepare installs the pinned runtime, downloads each model with its size and checksum, unpacks it, and writes the state last', async () => {
    const { rt, ran } = machine({}, installs);
    expect((await runCli(rt, ['video', 'transcriber', 'prepare'])).code).toBe(0);
    const npm = ran.find((a) => a.includes('install'));
    expect(npm?.slice(-7)).toEqual(['install', '--prefix', DIR, '--no-audit', '--no-fund', '--ignore-scripts', '--save-exact', RUNTIME.name + '@' + RUNTIME.version].slice(-7));
    const fetched = ran.filter((a) => a[1]?.endsWith('fetch.cjs'));
    expect(fetched.map((a) => a.slice(2))).toEqual(MODELS.map((m) => ['https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/' + m.file, DIR + '/models/' + m.file, m.sha256, String(m.bytes)]));
    expect(ran.filter((a) => a[0] === 'tar')).toHaveLength(2);
    expect(await localState(rt)).toMatchObject({ version: 1, runtime: RUNTIME.version, text: expect.stringContaining('qwen3-asr') });
    expect(rt.json()).toMatchObject({ ok: true, prepared: 'full', dir: DIR, downloaded: ['Silero VAD', 'SenseVoice Small', 'Qwen3-ASR 0.6B'], models: [{ model: 'Silero VAD' }, { model: 'SenseVoice Small', by: 'FunAudioLLM (Alibaba Group)' }, { model: 'Qwen3-ASR 0.6B', license: 'Apache-2.0' }] });
    // The archives are deleted once unpacked, and a second run downloads nothing.
    expect(await rt.fs.stat(DIR + '/models/' + MODELS[2]?.file)).toBeNull();
    ran.length = 0;
    expect((await runCli(rt, ['video', 'transcriber', 'prepare'])).code).toBe(0);
    expect(ran.filter((a) => a[1]?.endsWith('fetch.cjs') || a.includes('install'))).toEqual([]);
    expect(rt.json()).toMatchObject({ downloaded: [] });
  });

  it('prepare --light leaves the text model out, a later prepare adds it, and a mirror is taken from the environment', async () => {
    const { rt, ran } = machine({ [MODELS_URL_ENV]: 'https://mirror.example/models/' }, installs);
    expect((await runCli(rt, ['video', 'transcriber', 'prepare', '--light'])).code).toBe(0);
    expect(rt.json()).toMatchObject({ prepared: 'light', downloaded: ['Silero VAD', 'SenseVoice Small'] });
    expect((await localState(rt))?.text).toBeUndefined();
    expect(ran.filter((a) => a[1]?.endsWith('fetch.cjs')).map((a) => a[2])).toEqual(MODELS.slice(0, 2).map((m) => 'https://mirror.example/models/' + m.file));
    expect(modelUrl(rt, MODELS[0]!)).toBe('https://mirror.example/models/silero_vad.onnx');
    expect((await runCli(rt, ['video', 'transcriber', 'prepare'])).code).toBe(0);
    expect(rt.json()).toMatchObject({ prepared: 'full', downloaded: ['Qwen3-ASR 0.6B'] });
    // --light after the full set keeps the full set.
    expect((await runCli(rt, ['video', 'transcriber', 'prepare', '--light'])).code).toBe(0);
    expect(rt.json()).toMatchObject({ prepared: 'full', downloaded: [] });
  });

  it('a download that fails leaves nothing prepared and says to run it again', async () => {
    const { rt } = machine({}, async (argv, r) => { if (argv[1]?.endsWith('fetch.cjs') && argv[2]?.includes('sense-voice')) return 1; return installs(argv, r); });
    const r = await runCli(rt, ['video', 'transcriber', 'prepare']);
    expect(r.code).not.toBe(0);
    expect(r.stderr + JSON.stringify(rt.out)).toMatch(/Downloading SenseVoice Small failed: it broke.*run popost video transcriber prepare again/s);
    expect(await localState(rt)).toBeUndefined();
    expect(await transcriberKind(rt)).toBeUndefined();
  });

  it('status says what is there and which transcriber the commands use; remove deletes it', async () => {
    const { rt } = machine(ENV, installs);
    expect((await runCli(rt, ['video', 'transcriber', 'status'])).code).toBe(0);
    expect(rt.json()).toMatchObject({ ok: true, prepared: false, uses: 'popost.ai', runtime: null, next: expect.stringContaining('popost video transcriber prepare') });
    await runCli(rt, ['video', 'transcriber', 'prepare']);
    expect((await runCli(rt, ['video', 'transcriber', 'status'])).code).toBe(0);
    expect(rt.json()).toMatchObject({ ok: true, prepared: 'full', uses: 'local', runtime: { name: RUNTIME.name, version: RUNTIME.version }, models: [{ present: true }, { present: true }, { present: true }] });
    await rt.fs.rm(DIR + '/models/silero_vad.onnx');
    expect((await runCli(rt, ['video', 'transcriber', 'status'])).code).toBe(2);
    expect(rt.json()).toMatchObject({ ok: false, missing: ['Silero VAD'] });
    expect((await runCli(rt, ['video', 'transcriber', 'remove'])).code).toBe(0);
    expect([await localState(rt), await transcriberKind(rt)]).toEqual([undefined, 'hosted']);
  });

  it('refuses on a host that cannot have one', async () => {
    const rt = createTestRuntime({ homeDir: '/home/u', env: { POPOST_HOME: HOME } });
    const r = await runCli(rt, ['video', 'transcriber', 'prepare']);
    expect(r.code).not.toBe(0);
    expect(r.stderr + JSON.stringify(rt.out)).toContain('The local transcriber cannot be set up here');
  });
});

const probe = await createDiskRuntime();
const ffmpeg = await hasFfmpeg(probe);
await probe.cleanup();

type Described = { chargedCredits: number; speech: boolean; transcribe?: string; leftOut: { part: string; because: string; toAdd?: string }[] };

describe.skipIf(!ffmpeg)('describe with a balance that does not cover popost.ai', () => {
  const made: DiskRuntime[] = [];
  let reference: Uint8Array;
  beforeAll(async () => {
    const rt = await createDiskRuntime();
    made.push(rt);
    await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=0x204060:s=96x96:r=30:d=6', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=6', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', rt.path.join(rt.dir, 'ref.mp4')]);
    reference = await rt.fs.readFile(rt.path.join(rt.dir, 'ref.mp4'));
  }, 120_000);
  afterAll(async () => { for (const rt of made) await rt.cleanup(); });

  const account = async (balance: number, over: Partial<Runtime> = {}) => {
    const platform = fakePlatform({ balance, soundAnalysis: { music: { present: false } } });
    const rt = await createDiskRuntime({ fetchHandler: platform.handler, ...over, env: { ...ENV, ...over.env } });
    made.push(rt);
    await rt.fs.writeFile(rt.path.join(rt.dir, 'ref.mp4'), reference);
    return { rt, platform };
  };
  const paid = (platform: ReturnType<typeof fakePlatform>): string[] => platform.paths().filter((p) => !p.includes('/quote'));

  it('an account that can pay sees the price first, exactly as before', async () => {
    const { rt, platform } = await account(50);
    expect((await runCli(rt, ['video', 'describe', 'ref.mp4', '--out', 'd'])).code).toBe(3);
    expect(rt.json()).toMatchObject({ ok: false, confirm: { credits: 7, items: [{ credits: 1 }, { kind: 'sound-analysis', credits: 6 }] } });
    expect([platform.account.charged, paid(platform)]).toEqual([0, []]);
  }, 120_000);

  it('an account with nothing still gets everything local, and is told what was left out and how to add it', async () => {
    const { rt, platform } = await account(0);
    expect((await runCli(rt, ['video', 'describe', 'ref.mp4', '--out', 'd'])).code).toBe(0);
    const out = rt.json() as Described;
    expect(out).toMatchObject({ ok: true, chargedCredits: 0, speech: false });
    expect(out.transcribe).toBeUndefined();
    const speech = out.leftOut.find((l) => l.part === 'speech'), sound = out.leftOut.find((l) => l.part.startsWith('sound analysis'));
    expect(speech?.because).toContain('does not cover the transcription (it needs 1 credit and the balance is 0)');
    // The ways forward, in this order: credits, the local transcriber, the lines by hand.
    expect(speech?.toAdd).toMatch(/Plans and credits: \S+ .*recommended.*popost video transcriber prepare.*take the lines from the captions or from the user/s);
    expect(sound?.because).toContain('no-credits');
    expect([platform.account.charged, paid(platform)]).toEqual([0, []]);
    expect(await rt.fs.readText(rt.path.join(rt.dir, 'd', 'REFERENCE.md'))).toContain('the balance of the popost.ai account did not cover the transcription');
    expect(await rt.fs.stat(rt.path.join(rt.dir, 'd', 'sound.json'))).not.toBeNull();
  }, 120_000);

  it('a balance that covers the transcription but not the listener too prices the transcription alone', async () => {
    const { rt } = await account(3);
    expect((await runCli(rt, ['video', 'describe', 'ref.mp4', '--out', 'd'])).code).toBe(3);
    expect(rt.json()).toMatchObject({ ok: false, confirm: { credits: 1 } });
  }, 120_000);

  it('the local transcriber hears at no charge, and the result says it did', async () => {
    const real = (await createDiskRuntime()).programs as LocalPrograms;
    const programs: LocalPrograms = {
      ...real,
      run: async (argv, options) => {
        if (!argv[1]?.endsWith('transcribe.cjs')) return real.run(argv, options);
        const { writeFile } = await import('node:fs/promises');
        await writeFile(argv[3] ?? '', JSON.stringify({ language: 'en', words: [{ text: 'hello', start: 0.5, end: 0.9, confidence: 0.9 }, { text: 'there', start: 0.9, end: 1.3, confidence: 0.9 }] }));
        return { code: 0, stdout: new Uint8Array(), stderr: '' };
      },
    };
    const home = await createDiskRuntime();
    made.push(home);
    const { rt, platform } = await account(0, { programs, install, homeDir: home.dir, env: { POPOST_HOME: home.dir } });
    await rt.fs.mkdir(rt.path.join(home.dir, 'transcriber'));
    await rt.fs.writeFile(rt.path.join(home.dir, 'transcriber', 'state.json'), JSON.stringify({ version: 1, runtime: RUNTIME.version, clock: 'c', text: 't' }));
    expect((await runCli(rt, ['video', 'describe', 'ref.mp4', '--out', 'd'])).code).toBe(0);
    const out = rt.json() as Described;
    expect(out).toMatchObject({ ok: true, speech: true, transcribe: 'local', chargedCredits: 0 });
    expect(out.leftOut.find((l) => l.part === 'speech')).toBeUndefined();
    expect(platform.paths().filter((p) => p.includes('/transcriptions'))).toEqual([]);
    // With credits and a local transcriber, only the listener is priced.
    const rich = await account(50, { programs, install, homeDir: home.dir, env: { POPOST_HOME: home.dir } });
    expect((await runCli(rich.rt, ['video', 'describe', 'ref.mp4', '--out', 'd'])).code).toBe(3);
    expect(rich.rt.json()).toMatchObject({ confirm: { credits: 6, items: [{ kind: 'sound-analysis' }] } });
  }, 180_000);
});

describe.skipIf(!ffmpeg)('the final render and speech nobody can pay to measure', () => {
  const made: DiskRuntime[] = [];
  afterAll(async () => { for (const rt of made) await rt.cleanup(); });
  const talking = async (balance: number | undefined) => {
    const platform = fakePlatform({ ...(balance === undefined ? {} : { balance }) });
    const rt = await createDiskRuntime({ env: { ...ENV }, fetchHandler: platform.handler });
    made.push(rt);
    const dir = rt.path.join(rt.dir, 'p');
    await rt.fs.mkdir(rt.path.join(dir, 'assets'));
    const clip = rt.path.join(dir, 'assets', 'talk.mp4');
    await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=gray:s=64x36:r=10:d=2', '-f', 'lavfi', '-i', 'sine=frequency=300:duration=2', '-shortest', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', clip]);
    await rt.fs.writeFile(clip + '.speech.json', JSON.stringify({ version: 1, mode: 'native', speaker: 'host', text: 'I use it every day.', language: 'en-US', lines: [{ speaker: 'host', text: 'I use it every day.', at: 0.2, to: 1.5 }], videoSha256: sha256(await rt.fs.readFile(clip)) }));
    await rt.fs.writeFile(rt.path.join(dir, 'video.json'), JSON.stringify({ version: 1, canvas: { width: 64, height: 36, fps: 30 }, materials: [{ id: 'talk', kind: 'video', file: 'assets/talk.mp4' }], segments: [{ id: 's1', frames: 30, base: { material: 'talk' } }], tracks: [] }));
    return { rt, dir, platform };
  };

  it('is held back for an account that can pay (and when the balance cannot be read), and only warned for one that cannot', async () => {
    const rich = await talking(100);
    expect(await speechGate(rich.rt, rich.dir)).toMatchObject({ unmeasured: ['assets/talk.mp4'], canMeasure: true, problem: { level: 'error' } });
    const unknown = await talking(undefined);
    expect(await speechGate(unknown.rt, unknown.dir)).toMatchObject({ canMeasure: true, problem: { level: 'error' } });
    const poor = await talking(0);
    const gate = await speechGate(poor.rt, poor.dir);
    expect(gate).toMatchObject({ unmeasured: ['assets/talk.mp4'], timing: 'asked-slots', canMeasure: false, short: { credits: 1, balance: 0 }, problem: { level: 'warning', message: expect.stringContaining('does not cover measuring them (it needs 1 credit and the balance is 0)') } });
    expect(gate.problem?.fix).toMatch(/Plans and credits: \S+ .*popost video transcriber prepare.*popost video speech-check/s);
    expect(poor.platform.account.charged).toBe(0);
  }, 120_000);
});
