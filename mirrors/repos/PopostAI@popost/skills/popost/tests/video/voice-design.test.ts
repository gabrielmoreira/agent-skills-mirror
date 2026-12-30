/**
 * `popost video voice design`: the one voice of a speaker of AI clips, designed from a description before any clip is
 * made (references/video-sound.md, "One voice per character"). The price first, one charge for the same words, the
 * sample registered as the speaker's voice and cut as a reference sound. The platform is the in-memory fake; the
 * sample is a tone made with ffmpeg (those tests are skipped without it).
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createDiskRuntime, type DiskRuntime } from '../../src/testing/disk';
import { createTestRuntime, runCli } from '../../src/testing/memory';
import { runFfmpegOk } from '../../src/video/media/ffmpeg';
import { designProblem, lineSeconds } from '../../src/video/voice/design';
import { readVoices } from '../../src/video/voice/profile';
import { ENV, fakePlatform, type FakeOptions } from './hosted-fake';
import { ffmpegReady } from './read-clips';

const LINE = 'Welcome back, everybody, it is so good to see all of you here in the shop again today.';
const WORDS = ['--speaker', 'host', '--describe', 'A woman in her thirties, warm and bright, quick, a light smile in the voice', '--line', LINE];

describe('what a design is asked with', () => {
  it('a line long enough to be a reference sound, in the limits of the platform', () => {
    expect(lineSeconds(LINE)).toBeGreaterThan(6);
    expect(lineSeconds('今天的咖啡特别香，你要不要也来一杯尝尝看？我们家新到的豆子，很多客人都说好。')).toBeGreaterThan(6);
    const ask = { speaker: 'host', description: 'A calm man', line: LINE };
    expect(designProblem(ask)).toBeUndefined();
    expect(designProblem({ ...ask, line: 'Hi there.' })).toMatch(/about 0\.8 s of speech.*a line of about 8 s/);
    // Three short exclamations: said in three seconds, with pauses between them.
    expect(designProblem({ ...ask, line: '有多高兴？可以帮我付款吗？来帮我付下款呗。' })).toContain('one or two full sentences');
    expect(designProblem({ ...ask, line: 'word '.repeat(31) })).toContain('at most 150');
    expect(designProblem({ ...ask, description: ' ' })).toContain('--describe says what the voice is like');
    expect(designProblem({ ...ask, speaker: 'the host' })).toContain('Speaker id');
    expect(designProblem({ ...ask, take: 0 })).toContain('--take');
  });

  it('is refused before anything is priced or sent', async () => {
    const platform = fakePlatform({ balance: 10 });
    const rt = createTestRuntime({ env: ENV, fetchHandler: platform.handler });
    expect((await runCli(rt, ['video', 'voice', 'design', '/work/p', '--speaker', 'host', '--describe', 'A calm man', '--line', 'Hi.'])).code).toBe(2);
    expect(String(rt.json().error)).toContain('a line of about 8 s');
    expect(platform.sent).toEqual([]);
    expect((await runCli(rt, ['video', 'voice', '--help'])).stdout).toContain('design');
  });
});

const ok = await ffmpegReady();

describe.skipIf(!ok)('voice design', () => {
  const made: DiskRuntime[] = [];
  let tone: Uint8Array;
  beforeAll(async () => {
    const maker = await createDiskRuntime();
    made.push(maker);
    const file = maker.path.join(maker.dir, 'designed.wav');
    await runFfmpegOk(maker, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=220:duration=5', '-ac', '1', '-ar', '44100', file]);
    tone = await maker.fs.readFile(file);
  });
  afterAll(async () => { for (const rt of made) await rt.cleanup(); });
  const project = async (o: FakeOptions = {}) => {
    const platform = fakePlatform({ balance: 10, audio: tone, ...o });
    const rt = await createDiskRuntime({ env: { ...ENV }, fetchHandler: platform.handler });
    made.push(rt);
    const p = rt.path.join(rt.dir, 'p');
    await rt.fs.mkdir(rt.path.join(p, 'assets'));
    return { rt, p, platform };
  };
  const design = (rt: DiskRuntime, p: string, ...more: string[]) => runCli(rt, ['video', 'voice', 'design', p, ...WORDS, ...more]);

  it('prints its price first, then makes the speaker\'s voice once: the same words are never charged twice', async () => {
    const { rt, p, platform } = await project();
    expect((await design(rt, p)).code).toBe(3);
    expect(rt.json()).toMatchObject({ confirm: { credits: 2, balance: 10, items: [{ kind: 'voice-design', what: 'a voice designed for host', credits: 2 }] } });
    expect(platform.paths()).toEqual(['GET /voices/design']);
    expect((await readVoices(rt, p)).speakers).toEqual([]);
    // Agreed, but for less than it costs: nothing is sent.
    expect((await design(rt, p, '--confirm', '--max-credits', '1')).code).not.toBe(0);
    expect(platform.account.charged).toBe(0);
    expect((await design(rt, p, '--confirm', '--max-credits', '5')).code).toBe(0);
    const out = rt.json() as { profile: { sha256: string }; sample: string; seconds: number; chargedCredits: number; next: string };
    expect(out).toMatchObject({ ok: true, speaker: 'host', sample: 'assets/voices/host.sample.wav', chargedCredits: 2, profile: { id: 'host', mode: 'native-reference', origin: 'designed', designed: { line: LINE } } });
    expect(out.seconds).toBeCloseTo(5, 1);
    expect(out.next).toContain('Listen to assets/voices/host.sample.wav');
    const sent = platform.sent.filter((s) => s.method === 'POST' && s.path === '/voices/design');
    expect(sent[0]?.body).toMatchObject({ description: WORDS[3], text: LINE, maxCredits: 2 });
    expect(sent[0]?.body).not.toHaveProperty('take');
    expect(JSON.parse(await rt.fs.readText(rt.path.join(p, 'assets/voices/host.sample.wav.json')))).toMatchObject({ speaker: 'host', from: 'reference', at: 0 });
    // Again with the same words: the same operation key, no second charge, the same voice.
    expect((await design(rt, p, '--confirm', '--max-credits', '5')).code).toBe(0);
    expect(platform.sent.filter((s) => s.method === 'POST' && s.path === '/voices/design').map((s) => s.body?.operationKey)).toEqual([sent[0]?.body?.operationKey, sent[0]?.body?.operationKey]);
    expect(platform.account.charged).toBe(2);
    expect((rt.json() as { profile: { sha256: string } }).profile.sha256).toBe(out.profile.sha256);
    // Another take is another design: a new key, a new charge, and it replaces the voice.
    expect((await design(rt, p, '--take', '2', '--language', 'en', '--confirm', '--max-credits', '5')).code).toBe(0);
    expect(platform.sent.at(-1)?.body).toMatchObject({ take: 2, language: 'en' });
    expect(platform.sent.at(-1)?.body?.operationKey).not.toBe(sent[0]?.body?.operationKey);
    expect(platform.account.charged).toBe(4);
    expect((await readVoices(rt, p)).speakers).toHaveLength(1);
  }, 60_000);

  it('takes the whole recording as the sample, pauses between its sentences included', async () => {
    // A quick voice: a second of speech, a pause, two seconds more. The longest run alone would be a sample of 2 s.
    const maker = made[0] as DiskRuntime, file = maker.path.join(maker.dir, 'quick.wav');
    await runFfmpegOk(maker, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=220:duration=1', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono:d=0.8', '-f', 'lavfi', '-i', 'sine=frequency=220:duration=2',
      '-filter_complex', '[0:a][1:a][2:a]concat=n=3:v=0:a=1', '-ac', '1', '-ar', '44100', file]);
    const { rt, p } = await project({ audio: await maker.fs.readFile(file) });
    expect((await design(rt, p, '--confirm', '--max-credits', '5')).code).toBe(0);
    expect((rt.json() as { seconds: number }).seconds).toBeCloseTo(3.8, 1);
    const record = JSON.parse(await rt.fs.readText(rt.path.join(p, 'assets/voices/host.sample.wav.json'))) as { at: number; seconds: number };
    expect(record.at).toBe(0);
    expect(record.seconds).toBeCloseTo(3.8, 1);
  }, 60_000);

  it('says what the platform refused and registers nothing', async () => {
    const refused = await project({ designRefusal: true });
    const answer = await design(refused.rt, refused.p, '--confirm', '--max-credits', '5');
    expect(answer.code).not.toBe(0);
    expect(answer.stderr + answer.stdout).toContain('Describe the voice in other words');
    expect(refused.platform.account.charged).toBe(0);
    expect((await readVoices(refused.rt, refused.p)).speakers).toEqual([]);
    const poor = await project({ balance: 1 });
    expect((await design(poor.rt, poor.p, '--confirm', '--max-credits', '5')).code).not.toBe(0);
    expect(String(poor.rt.json().error)).toContain('Not enough credits');
    expect(poor.platform.paths()).toEqual(['GET /voices/design']);
  }, 60_000);
});
