/**
 * What a clip that failed tells the agent (generate/failure.ts): a request the model will never take is not to be sent
 * again unchanged, a refused voice sample is the user's decision, other refused content changes the prompt's words,
 * and only a failure of the service may pass later. `popost video generate` and `popost video materials` on the
 * in-memory platform, plus the rules themselves.
 */
import { describe, expect, it } from 'vitest';
import { run } from '../../src/main';
import type { LocalPrograms, Runtime } from '../../src/runtime';
import type { TestRuntime } from '../../src/testing/memory';
import { failureKind, nextAfter, refusedSound, withSound } from '../../src/video/generate/failure';
import { cli, err, type Json } from '../image-helpers';
import { wav } from './hosted-fake';
import { scene } from './video-api-fake';

const request = async (rt: TestRuntime, body: Json): Promise<string> => {
  await rt.fs.writeFile('/work/req.json', JSON.stringify(body));
  return '/work/req.json';
};

const generate = (rt: TestRuntime, ...args: string[]) => cli(rt, 'video', 'generate', ...args);

const LATER = /later|try again|run again|retry/i;

describe('the rules', () => {
  it('a refusal is of the voice sample when its reason names a sound, or the request had one and the reason names nothing else', () => {
    const refused = (reason: string | undefined, hadSound: boolean) => refusedSound({ code: 'CONTENT_REJECTED', ...(reason ? { reason } : {}) }, hadSound);
    expect(refused('audit block audio', true)).toBe(true);
    expect(refused('audit block audio', false)).toBe(true);
    expect(refused(undefined, true)).toBe(true);
    expect(refused('the request was flagged', true)).toBe(true);
    expect(refused('content[2].image_url: audit block', true)).toBe(false);
    expect(refused('the prompt names a brand', true)).toBe(false);
    expect(refused(undefined, false)).toBe(false);
    expect(refusedSound({ code: 'UPSTREAM_ERROR', reason: 'audio decoder busy' }, true)).toBe(false);
  });

  it('only a failure of the service is told it may pass later', () => {
    const kinds = [
      { code: 'VIDEO_REQUEST_REJECTED', retryable: false },
      { code: 'VIDEO_OPTION_UNSUPPORTED' },
      withSound({ code: 'CONTENT_REJECTED' }, true),
      withSound({ code: 'CONTENT_REJECTED', reason: 'the prompt names a brand' }, true),
      { code: 'UPSTREAM_ERROR', retryable: true },
      { code: 'SOMETHING_NEW', retryable: false },
    ];
    expect(kinds.map(failureKind)).toEqual(['request', 'request', 'sound', 'content', 'later', 'request']);
    for (const f of kinds.filter((k) => failureKind(k) !== 'later')) expect(nextAfter(f)).not.toMatch(/may pass when it is run again later/);
    expect(nextAfter({ code: 'UPSTREAM_ERROR', retryable: true })).toMatch(/may pass when it is run again later/);
  });
});

describe('popost video generate video, for a clip that failed', () => {
  it('a request the model will never take: the reason as given, nothing charged, fails again unchanged, what to change; never "later"', async () => {
    const { rt, api } = await scene({ POPOST_GEN_MAX_CREDITS: '100' });
    const reason = 'content[3].image_url: invalid param: image aspect ratio 0.333 (=362/1086), expected in [0.4, 2.5]';
    api.failWith = { code: 'VIDEO_REQUEST_REJECTED', message: 'The model did not take this request as it is.', retryable: false, reason };
    const r = await generate(rt, 'video', await request(rt, { prompt: 'a bottle', seconds: 5 }), '/work/out.mp4');
    expect(r.code).toBe(1);
    expect(r.stderr.trim().split('\n')).toHaveLength(1);
    expect(r.stderr).toContain(reason);
    expect(r.stderr).toMatch(/\[VIDEO_REQUEST_REJECTED\].*nothing was charged.*Running it again unchanged fails again.*reference picture or frame of a shape or size/);
    expect(r.stderr).not.toMatch(LATER);
    expect(JSON.parse(r.stdout)).toEqual({ error: { code: 'VIDEO_REQUEST_REJECTED', retryable: false, reason, refundedCredits: 25 } });
    expect(api.balance).toBe(500);
  });

  it('a refused voice sample: stop and ask the user; the voice reference is not left out', async () => {
    const s = await scene({ POPOST_GEN_MAX_CREDITS: '100' });
    await s.rt.fs.writeFile('/work/voice.wav', wav({ seconds: 3 }));
    s.api.failWith = { code: 'CONTENT_REJECTED', message: 'The content was refused.', retryable: false, reason: 'audit block audio' };
    const r = await generate(s.rt, 'video', await request(s.rt, { prompt: 'the host says hello', seconds: 5, audios: ['/work/voice.wav'] }), '/work/out.mp4');
    expect(r.code).toBe(1);
    expect(r.stderr).toMatch(/refused the reference sound.*stop and ask the user.*another voice sample.*another model \(one they name\).*Do not leave the voice reference out/);
    expect(JSON.parse(r.stdout).error).toMatchObject({ code: 'CONTENT_REJECTED', sound: true, reason: 'audit block audio' });
  });

  it('other refused content: change the prompt\'s words, and ask before changing the user\'s pictures', async () => {
    const { rt, api } = await scene({ POPOST_GEN_MAX_CREDITS: '100' });
    await rt.fs.writeFile('/work/voice.wav', wav({ seconds: 3 }));
    api.failWith = { code: 'CONTENT_REJECTED', message: 'The content was refused.', retryable: false, reason: 'the prompt names a protected character' };
    const r = await generate(rt, 'video', await request(rt, { prompt: 'a cartoon mouse', seconds: 5, audios: ['/work/voice.wav'] }), '/work/out.mp4');
    expect(r.stderr).toMatch(/content check refused it \(the prompt names a protected character\).*Change the wording of the prompt.*ask the user before changing or leaving out a picture of theirs/);
    expect(JSON.parse(r.stdout).error.sound).toBeUndefined();
  });

  it('a failure of the service: refunded, and the same request may pass later', async () => {
    const { rt, api } = await scene({ POPOST_GEN_MAX_CREDITS: '100' });
    api.failWith = { code: 'UPSTREAM_ERROR', message: 'The generation service failed for now.', retryable: true };
    const r = await generate(rt, 'video', await request(rt, { prompt: 'a desk', seconds: 5 }), '/work/out.mp4');
    expect(r.stderr).toMatch(/\[UPSTREAM_ERROR\].*refunded.*may pass when it is run again later/);
    expect(JSON.parse(r.stdout).error).toMatchObject({ code: 'UPSTREAM_ERROR', retryable: true });
  });

  it('a setting or picture the quote refuses: what and what is allowed, nothing charged, fails again unchanged', async () => {
    const { rt, stub } = await scene({ POPOST_GEN_MAX_CREDITS: '100' });
    stub.set('POST', '/videos/quote', () => err(400, 'VIDEO_OPTION_UNSUPPORTED', 'The model does not take this', { field: 'seconds', allowed: [4, 15] }));
    const r = await generate(rt, 'video', await request(rt, { prompt: 'a desk', seconds: 20 }), '/work/out.mp4');
    expect(r.code).toBe(1);
    expect(r.stderr).toMatch(/does not take this request as it is \(seconds, allowed: \[4,15\]\) \[VIDEO_OPTION_UNSUPPORTED\]\. Nothing was charged\. Running it again unchanged fails again/);
    expect(r.stderr).not.toMatch(LATER);
    expect(JSON.parse(r.stdout)).toEqual({ error: { code: 'VIDEO_OPTION_UNSUPPORTED', retryable: false, reason: 'seconds, allowed: [4,15]' } });
    expect(stub.calls('POST', '/videos/generations')).toHaveLength(0);
  });
});

/** materials on the built-in generator, run in this process. */
const withPrograms = (rt: TestRuntime): TestRuntime => {
  const none = new Uint8Array();
  const programs: LocalPrograms = {
    parallelism: 1,
    tempDir: async (prefix) => {
      const dir = '/tmp/' + prefix + Math.random().toString(36).slice(2);
      await rt.fs.mkdir(dir);
      return dir;
    },
    run: async (argv, options = {}) => {
      if (argv.slice(0, 3).join(' ') !== 'popost video generate') return { code: 1, stdout: none, stderr: argv[0] + ' is not run in this test' };
      const out: string[] = [], said: string[] = [];
      const inner: Runtime = { ...rt, env: { ...rt.env, ...options.env }, stdout: (t) => void out.push(t), stderr: (t) => void said.push(t) };
      const code = await run(argv.slice(1), inner);
      return { code, stdout: new TextEncoder().encode(out.join('')), stderr: said.join('') };
    },
  };
  return { ...rt, programs, env: { ...rt.env, POPOST_GEN_CMD: 'popost video generate' } };
};

describe('popost video materials, for a clip that failed', () => {
  it('says what failed and what to do next: a refused voice sample stops for the user', async () => {
    const s = await scene();
    const rt = withPrograms(s.rt);
    s.api.readyAfter = 1;
    await rt.fs.mkdir('/work/p/assets');
    await rt.fs.writeFile('/work/p/assets/voice.wav', wav({ seconds: 3 }));
    await rt.fs.writeFile('/work/p/requests.json', JSON.stringify([
      { file: 'assets/a.mp4', prompt: 'a kettle on a stove, and the voice of the sample says the water is ready', seconds: 5, audios: ['assets/voice.wav'] },
      { file: 'assets/b.mp4', prompt: 'a desk by a window', seconds: 5 },
    ]));
    s.api.failTasks.set('vt_1', { code: 'CONTENT_REJECTED', message: 'The content was refused.', retryable: false, reason: 'audit block audio' });
    s.api.failTasks.set('vt_2', { code: 'VIDEO_REQUEST_REJECTED', message: 'The model did not take this request as it is.', retryable: false, reason: 'invalid param: seconds' });
    const r = await cli(rt, 'video', 'materials', '/work/p/requests.json', '--out', '/work/p', '--no-anchor', '--confirm', '--max-credits', '50', '--unattended', 'a test of failures');
    expect(r.code).toBe(2);
    expect(r.data.materials.map((m: Json) => m.failure)).toEqual([
      { code: 'CONTENT_REJECTED', retryable: false, reason: 'audit block audio', refundedCredits: 25, sound: true },
      { code: 'VIDEO_REQUEST_REJECTED', retryable: false, reason: 'invalid param: seconds', refundedCredits: 25 },
    ]);
    const [a, b] = r.data.problems as Json[];
    expect(a).toMatchObject({ at: 'assets/a.mp4', message: 'It could not be made [CONTENT_REJECTED]: audit block audio. Its 25 credits were refunded.', fix: expect.stringMatching(/^The model's content check refused the reference sound.*stop and ask the user/) });
    expect(b).toMatchObject({ at: 'assets/b.mp4', message: 'It could not be made [VIDEO_REQUEST_REJECTED]: invalid param: seconds. Its 25 credits were refunded.', fix: expect.stringMatching(/^Running it again unchanged fails again/) });
    expect(r.data).toMatchObject({ chargedCredits: 0, refundedCredits: 50 });
  });
});
