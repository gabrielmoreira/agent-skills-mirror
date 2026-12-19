/**
 * `popost video generate video` fits a picture the model does not take before it uploads it (picture-fit.ts), against
 * the in-memory platform. ffmpeg is faked: it says the size it decodes a picture at and writes the fitted copy at the
 * size the plan asks for (the copy itself is tested with the real ffmpeg in generate-picture-fit.test.ts).
 */
import { describe, expect, it } from 'vitest';
import { sniffImage } from '../../src/core/image';
import { sha256 } from '../../src/core/util';
import type { TestRuntime } from '../../src/testing/memory';
import { cli, ok, tinyPng, type Json } from '../image-helpers';
import { MODEL, scene } from './video-api-fake';

const TALL = tinyPng([200, 10, 10], 362, 1086);

/** ffmpeg as the fit runs it: showinfo gives `decoded`; a fit writes a picture of the canvas its arguments name. */
const withFfmpeg = (rt: TestRuntime, decoded: string, runs: string[][]): TestRuntime => ({
  ...rt,
  programs: {
    parallelism: 1,
    tempDir: async (prefix) => {
      const dir = '/tmp/' + prefix + runs.length;
      await rt.fs.mkdir(dir);
      return dir;
    },
    run: async (argv) => {
      runs.push([...argv]);
      if (argv.includes('showinfo')) return { code: 0, stdout: new Uint8Array(), stderr: '[Parsed_showinfo_0 @ 0x1] n:   0 pts:      0 s:' + decoded + ' i:P\n' };
      const graph = argv.join(' ');
      const size = /crop=(\d+):(\d+)/.exec(graph) ?? /scale=(\d+):(\d+)/.exec(graph);
      await rt.fs.writeFile(argv[argv.length - 1] as string, tinyPng([90, 20, 20], Number(size?.[1]), Number(size?.[2])));
      return { code: 0, stdout: new Uint8Array(), stderr: '' };
    },
  },
});

const request = async (rt: TestRuntime, body: Json): Promise<string> => {
  await rt.fs.writeFile('/work/req.json', JSON.stringify(body));
  return '/work/req.json';
};

const generate = (rt: TestRuntime, ...args: string[]) => cli(rt, 'video', 'generate', ...args);

describe('a picture the video model does not take', () => {
  it('is padded before it is uploaded, the result says so, and the call that picks the clip up fits nothing again', async () => {
    const s = await scene({ POPOST_GEN_MAX_CREDITS: '60' });
    const runs: string[][] = [];
    const rt = withFfmpeg(s.rt, '362x1086', runs);
    await rt.fs.writeFile('/work/tall.png', TALL);
    const req = await request(rt, { prompt: 'a bottle on a desk', seconds: 5, images: ['/work/tall.png'] });
    const sent = await generate(rt, 'video', req, '/work/out.mp4', '--no-wait');
    expect(sent.code, sent.stderr).toBe(4);
    const fitted = [{ file: '/work/tall.png', was: '362x1086', now: '435x1086', how: expect.stringMatching(/^padded left and right to 435x1086 .*blurred, darkened copy.*nothing of the picture was cut/) }];
    expect(sent.data.pending).toMatchObject({ task: 'vt_1', fitted });
    // What went up is the fitted copy; the user's file is as it was.
    const uploaded = s.stub.calls('POST', '/videos/uploads')[0]?.json;
    expect(sniffImage(s.stub.uploads.get('vu_1') as Uint8Array)).toMatchObject({ width: 435, height: 1086 });
    expect(uploaded).toMatchObject({ kind: 'image', mimeType: 'image/png', sha256: sha256(s.stub.uploads.get('vu_1') as Uint8Array) });
    expect(await rt.fs.readFile('/work/tall.png')).toEqual(TALL);
    expect(runs.length).toBe(2);
    const done = await generate(rt, 'video', req, '/work/out.mp4');
    expect(done.code, done.stderr).toBe(0);
    expect(done.data).toMatchObject({ chargedCredits: 0, task: 'vt_1', fitted });
    expect([runs.length, s.stub.calls('POST', '/videos/generations').length]).toEqual([2, 1]);
  });

  it('is held to the limits the models list gives the model, and a picture inside them goes as it is', async () => {
    const s = await scene({ POPOST_GEN_MAX_CREDITS: '60' });
    s.stub.set('GET', '/videos/models', () => ok({ models: [{ ...MODEL, pictureLimits: { minRatio: 0.5, maxRatio: 2, minSide: 320, maxSide: 4096 } }], default: 'video-a' }));
    const runs: string[][] = [];
    const rt = withFfmpeg(s.rt, '450x1000', runs);
    await rt.fs.writeFile('/work/narrow.png', tinyPng([10, 10, 200], 450, 1000));
    await rt.fs.writeFile('/work/square.png', tinyPng([10, 200, 10], 400));
    const r = await generate(rt, 'video', await request(rt, { prompt: 'a lamp', seconds: 5, images: ['/work/narrow.png', '/work/square.png'] }), '/work/out.mp4');
    expect(r.code, r.stderr).toBe(0);
    expect(r.data.fitted).toEqual([{ file: '/work/narrow.png', was: '450x1000', now: '500x1000', how: expect.stringContaining('width/height from 0.5 to 2 and sides of 320 to 4096 px') }]);
    expect(s.stub.uploads.get('vu_2')).toEqual(tinyPng([10, 200, 10], 400));
  });

  it('is refused before anything is sent where no ffmpeg can fit it', async () => {
    const { rt, stub } = await scene({ POPOST_GEN_MAX_CREDITS: '60' });
    await rt.fs.writeFile('/work/tall.png', TALL);
    const r = await generate(rt, 'video', await request(rt, { prompt: 'a bottle', seconds: 5, firstFrame: '/work/tall.png' }), '/work/out.mp4');
    expect(r.code).toBe(2);
    expect(r.stderr).toMatch(/tall\.png is 362x1086 and the video model takes width\/height from 0\.4 to 2\.5 .*padded, never cut.*needs ffmpeg.*Nothing was sent\./);
    expect([stub.calls('POST', '/videos/uploads').length, stub.calls('POST', '/videos/quote').length]).toEqual([0, 0]);
  });
});
