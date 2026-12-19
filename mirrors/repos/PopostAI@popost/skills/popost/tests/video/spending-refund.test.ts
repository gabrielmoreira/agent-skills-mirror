/**
 * A clip paid when it was sent and refunded when it failed gives its credits back to the budget of the call that paid
 * it: `popost video materials --confirm --max-credits N` on the built-in generator (run in this process as
 * POPOST_GEN_CMD="popost video generate") against the in-memory video endpoints. ffmpeg is faked for the two things the
 * anchor needs: the size of a clip and one of its frames as a picture.
 */
import { describe, expect, it } from 'vitest';
import { run } from '../../src/main';
import type { LocalPrograms, Runtime } from '../../src/runtime';
import type { TestRuntime } from '../../src/testing/memory';
import { cli, tinyPng, type Json } from '../image-helpers';
import { Wallet } from '../../src/video/wallet';
import { scene } from './video-api-fake';

const PROJECT = '/work/p';
/** A frame of a clip, as the fake ffmpeg writes it: large enough for any video model. */
const FRAME = tinyPng([120, 120, 120], 320);

const withPrograms = (rt: TestRuntime): TestRuntime => {
  let dirs = 0;
  const none = new Uint8Array();
  const programs: LocalPrograms = {
    parallelism: 1,
    tempDir: async (prefix) => {
      const dir = '/tmp/' + prefix + ++dirs;
      await rt.fs.mkdir(dir);
      return dir;
    },
    run: async (argv, options = {}) => {
      if (argv.slice(0, 3).join(' ') === 'popost video generate') {
        const out: string[] = [], said: string[] = [];
        const inner: Runtime = { ...rt, env: { ...rt.env, ...options.env }, stdout: (t) => void out.push(t), stderr: (t) => void said.push(t) };
        const code = await run(argv.slice(1), inner);
        return { code, stdout: new TextEncoder().encode(out.join('')), stderr: said.join('') };
      }
      // probe: the size and rate of a clip; the anchor: one frame written as a picture.
      if (argv.includes('framecrc')) return { code: 0, stdout: none, stderr: '  Stream #0:0: Video: h264, yuv420p, 180x320, 30 fps, 30 tbr\n' };
      if (argv.includes('-frames:v')) {
        await rt.fs.writeFile(argv[argv.length - 1] as string, FRAME);
        return { code: 0, stdout: none, stderr: '' };
      }
      return { code: 1, stdout: none, stderr: argv[0] + ' is not run in this test' };
    },
  };
  return { ...rt, programs, env: { ...rt.env, POPOST_GEN_CMD: 'popost video generate' } };
};

const materials = (rt: TestRuntime, ...more: string[]) => cli(rt, 'video', 'materials', PROJECT + '/requests.json', '--out', PROJECT, '--unattended', 'a test of the budget', ...more);

describe('a clip that fails after it was paid', () => {
  it('gives its credits back to the budget of its call, so a clip sent later in the call is made within the agreed N', async () => {
    const s = await scene();
    const { stub, api } = s;
    const rt = withPrograms(s.rt);
    api.readyAfter = 1;
    // a is the anchor; b takes a frame of it, so b is sent once a is there; x stands alone and fails after it was paid.
    await rt.fs.mkdir(PROJECT);
    await rt.fs.writeFile(PROJECT + '/requests.json', JSON.stringify([
      { file: 'assets/a.mp4', prompt: 'a desk by a window', seconds: 5 },
      { file: 'assets/x.mp4', prompt: 'a lamp on a shelf', seconds: 5, anchor: false },
      { file: 'assets/b.mp4', prompt: 'a chair by the same window', seconds: 5 },
    ]));
    api.failTasks.set('vt_2', { code: 'UPSTREAM_ERROR', message: 'The generation service failed for now.', retryable: true });
    // 50 credits pay for a and x; b is sent after x was refunded, with x's 25 credits.
    const r = await materials(rt, '--confirm', '--max-credits', '50');
    expect(r.data.materials.map((m: Json) => [m.file, m.made, m.failure?.code ?? null])).toEqual([['assets/a.mp4', true, null], ['assets/x.mp4', false, 'UPSTREAM_ERROR'], ['assets/b.mp4', true, null]]);
    expect(r.data).toMatchObject({ made: 2, failed: 1, chargedCredits: 50, refundedCredits: 25, anchor: { picture: 'assets/anchor.jpg', from: 'clip' } });
    expect(r.data.materials[1].failure).toMatchObject({ refundedCredits: 25 });
    expect(r.data.confirm).toBeUndefined();
    // x failed for good in this call: it is not sent again in it. b went out with the anchor picture.
    const sent = stub.calls('POST', '/videos/generations');
    expect(sent.map((c) => String(c.json?.prompt).split(' ').slice(0, 4).join(' '))).toEqual(['a desk by a', 'a lamp on a', 'a chair by the']);
    expect(sent[2]?.json?.references).toMatchObject({ images: [expect.any(String)] });
    expect(api.balance).toBe(500 - 50);
    // The next call makes x again, as a new attempt within what is left.
    const again = await materials(rt, '--confirm', '--max-credits', '25');
    expect(again).toMatchObject({ code: 0, data: { made: 1, kept: 2, chargedCredits: 25 } });
    expect(again.data.refundedCredits).toBeUndefined();
    expect(api.balance).toBe(500 - 75);
  });

  it('gives back no more than the call paid: a clip paid by an earlier call that fails now leaves this call\'s budget as it was', async () => {
    const s = await scene();
    const { stub, api } = s;
    const rt = withPrograms(s.rt);
    api.readyAfter = 1;
    await rt.fs.mkdir(PROJECT);
    await rt.fs.writeFile(PROJECT + '/requests.json', JSON.stringify([{ file: 'assets/x.mp4', prompt: 'a lamp on a shelf', seconds: 5 }]));
    const sent = await materials(rt, '--confirm', '--max-credits', '25', '--no-wait');
    expect(sent.data).toMatchObject({ chargedCredits: 25, pending: [{ file: 'assets/x.mp4', task: 'vt_1' }] });
    api.failTasks.set('vt_1', { code: 'UPSTREAM_ERROR', message: 'The generation service failed for now.', retryable: true });
    // Picked up by a call that paid nothing for it: refunded on the platform, nothing comes back to this call.
    const picked = await materials(rt, '--confirm', '--max-credits', '0', '--no-wait');
    expect(picked.data).toMatchObject({ made: 0, failed: 1, chargedCredits: 0 });
    expect(picked.data.refundedCredits).toBeUndefined();
    expect(picked.data.materials[0].failure).toMatchObject({ code: 'UPSTREAM_ERROR', refundedCredits: 25 });
    expect([stub.calls('POST', '/videos/generations').length, api.balance]).toEqual([1, 500]);
  });
});

describe('Wallet.refund', () => {
  it('lets a command spend again what came back, never more than its ceiling', () => {
    const w = new Wallet(50);
    w.pay(50);
    expect(w.left).toBe(0);
    w.refund(25);
    expect(w.left).toBe(25);
    w.refund(100);
    expect([w.spent, w.left]).toEqual([0, 50]);
  });
});
