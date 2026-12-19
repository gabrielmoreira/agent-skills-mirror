/**
 * A paid request whose outcome is unknown (the connection drops after the platform took it, no answer in time) is asked
 * again with the same key a few times before the command answers, and its last error says the same command is safe to
 * run again. The platform is the in-memory fake; the clock moves only when the code sleeps. No network, no spending.
 */
import { describe, expect, it } from 'vitest';
import { AmbiguousSubmitError, PopostApiError } from '../../src/providers/errors';
import { createMemoryFileSystem, createTestRuntime, runCli } from '../../src/testing/memory';
import { sendIdempotent } from '../../src/video/submit-retry';
import { hostedSpeech, selectHostedVoice } from '../../src/video/voice/hosted';
import { Wallet } from '../../src/video/wallet';
import { ENV, fakeAudioPrograms, fakePlatform, timedMp3, wav, type FakeOptions } from './hosted-fake';

const OUT = '/work/p/assets/music.mp3';
const PROMPT = 'warm lo-fi hip hop, relaxed, 80 bpm, soft piano and vinyl crackle';

const clocked = (o: FakeOptions = {}) => {
  const platform = fakePlatform({ balance: 500, musicFile: (s) => timedMp3(s), audio: wav({ rate: 24000 }), ...o });
  const sleeps: number[] = [];
  let t = Date.UTC(2026, 10, 29);
  const { fs } = createMemoryFileSystem();
  const rt = createTestRuntime({ fs, programs: fakeAudioPrograms(fs).programs, env: ENV, fetchHandler: platform.handler, now: () => new Date(t), sleep: async (ms) => { sleeps.push(ms); t += ms; } });
  const make = () => runCli(rt, ['video', 'music', 'make', '--project', '/work/p', '--prompt', PROMPT, '--seconds', '30', '--out', OUT, '--asked', 'make me some music', '--confirm', '--max-credits', '60', '--agreed', 'yes, go ahead']);
  const posts = () => platform.sent.filter((s) => s.method === 'POST' && s.path === '/music');
  return { rt, platform, sleeps, make, posts };
};

const lost = () => new AmbiguousSubmitError('The popost.ai request was sent but its outcome is unknown (network error).');
/** A request whose answers are these, in order: an Error is thrown, anything else answered. */
const replay = (answers: readonly unknown[]) => {
  const left = [...answers];
  return async (): Promise<unknown> => {
    const next = left.shift();
    if (next instanceof Error) throw next;
    return next;
  };
};

describe('sendIdempotent', () => {
  it('asks again after an unknown outcome, pausing 2 s then 4 s, and gives up after the third try with the safe-again hint', async () => {
    const { rt, sleeps } = clocked();
    expect(await sendIdempotent(rt, replay([lost(), 'made']))).toBe('made');
    expect(sleeps).toEqual([2000]);
    let sent = 0;
    const never = sendIdempotent(rt, async () => { sent += 1; throw lost(); });
    await expect(never).rejects.toBeInstanceOf(AmbiguousSubmitError);
    await expect(never).rejects.toThrow('outcome is unknown (network error). Asked 3 times with the same key. Running the same command again is safe');
    expect([sent, sleeps]).toEqual([3, [2000, 2000, 4000]]);
  });

  it('never sends a refusal again, and takes "still working" for unknown only on a later try', async () => {
    const { rt } = clocked();
    const refusal = new PopostApiError('Slow down.', { code: 'RATE_LIMITED' });
    const busy = (e: unknown) => e instanceof PopostApiError && e.code === 'RATE_LIMITED';
    let sent = 0;
    await expect(sendIdempotent(rt, async () => { sent += 1; throw refusal; }, { stillWorking: busy })).rejects.toBe(refusal);
    expect(sent).toBe(1);
    expect(await sendIdempotent(rt, replay([lost(), refusal, 'spoken']), { stillWorking: busy })).toBe('spoken');
    await expect(sendIdempotent(rt, replay([lost(), refusal, refusal]), { stillWorking: busy })).rejects.toThrow('popost.ai is still working on the request sent before (Slow down.). Asked 3 times');
  });
});

describe('a music order whose connection drops', () => {
  it('is asked again with the same key and charged once', async () => {
    const { rt, platform, sleeps, make, posts } = clocked({ dropMusic: [1] });
    expect((await make()).code).toBe(0);
    expect(rt.json()).toMatchObject({ ok: true, file: OUT, chargedCredits: 54 });
    const [first, again] = posts().map((p) => p.body);
    expect(posts()).toHaveLength(2);
    expect(again).toEqual(first);
    expect([platform.tracks.size, platform.account.charged, sleeps[0]]).toEqual([1, 54, 2000]);
    expect(await rt.fs.readFile(OUT)).toEqual(timedMp3(30));
  });

  it('that keeps dropping ends in the error that says the same command is safe; running it again is not charged twice', async () => {
    const { rt, platform, make, posts } = clocked({ dropMusic: [1, 2, 3] });
    expect((await make()).code).not.toBe(0);
    const error = String(rt.json().error);
    expect(error).toContain('the connection to platform.example.test was dropped');
    expect(error).toContain('Asked 3 times with the same key. Running the same command again is safe');
    expect(new Set(posts().map((p) => p.body?.operationKey)).size).toBe(1);
    expect([posts().length, platform.tracks.size, platform.account.charged]).toEqual([3, 1, 54]);
    expect((await make()).code).toBe(0);
    expect(posts().map((p) => p.body?.operationKey)).toEqual(Array(4).fill(posts()[0]?.body?.operationKey));
    expect([platform.tracks.size, platform.account.charged]).toEqual([1, 54]);
  });
});

describe('a line of hosted speech whose connection drops', () => {
  it('is asked again with the same operation key, waits while the platform says it is still speaking, and is charged once', async () => {
    const { rt, platform, sleeps } = clocked({ dropSpeech: [1], busySpeech: [2], speechPrice: 2 });
    const voice = await selectHostedVoice(rt);
    expect(await hostedSpeech(rt, voice, 'Hello there', '/work/line.wav', new Wallet(5))).toBe(2);
    const spoken = platform.sent.filter((s) => s.path === '/voices/speech').map((s) => s.body?.operationKey);
    expect(spoken).toEqual(Array(3).fill(spoken[0]));
    expect([platform.account.charged, sleeps]).toEqual([2, [2000, 4000]]);
    expect(await rt.fs.stat('/work/line.wav')).not.toBeNull();
  });

  it('that keeps dropping says the same command is safe, and the next run is not charged again', async () => {
    const { rt, platform } = clocked({ dropSpeech: [1, 2, 3] });
    const voice = await selectHostedVoice(rt);
    await expect(hostedSpeech(rt, voice, 'Hello there', '/work/line.wav', new Wallet(5))).rejects.toThrow('Running the same command again is safe');
    expect(await rt.fs.stat('/work/line.wav')).toBeNull();
    await hostedSpeech(rt, voice, 'Hello there', '/work/line.wav', new Wallet(5));
    expect(platform.sent.filter((s) => s.path === '/voices/speech')).toHaveLength(4);
    expect(platform.account.charged).toBe(1);
  });
});
