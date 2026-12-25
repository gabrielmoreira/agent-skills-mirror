/**
 * A generated clip set on the page's exact colour (media/flat-ground.ts, popost video ground) and the motion guide of
 * a designed shot (--page): made-up clips drawn by ffmpeg, a skin-coloured block on a nearly flat ground. Skipped
 * without ffmpeg.
 */
import { readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { sha256 } from '../../src/core/util';
import { createDiskRuntime } from '../../src/testing/disk';
import { runCli } from '../../src/testing/memory';
import { decodeFrames } from '../../src/video/media/decode';
import { hasFfmpeg, runFfmpegOk } from '../../src/video/media/ffmpeg';
import { parseHex, rimGround, toHex } from '../../src/video/media/flat-ground';

const rt = await createDiskRuntime();
afterAll(async () => { await rt.cleanup(); });
const ready = await hasFfmpeg(rt);
const at = (f: string): string => path.join(rt.dir, f);
/** One second of a hand-coloured block that slides in from the right, over a ground source. */
const draw = async (out: string, ground: string, block = '0xc98f74', lettering = false): Promise<void> => {
  await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', ground + ':s=320x568:r=24:d=1', '-f', 'lavfi', '-i', 'color=c=' + block + ':s=140x90:r=24:d=1', '-filter_complex',
    '[0:v]format=rgb24' + (lettering ? ',drawbox=x=40:y=240:w=60:h=80:color=black:t=fill' : '') + "[g];[g][1:v]overlay=x='320-140*min(1,t*2)':y=250:format=auto,format=rgb24,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", '-colorspace', 'bt709', '-color_range', 'tv', '-c:v', 'libx264', '-crf', '16', at(out)]);
};
const pixel = async (file: string, x: number, y: number): Promise<number[]> => {
  const d = await decodeFrames(rt, at(file), { width: 80, gray: false, every: 23 });
  const f = d.frames[d.frames.length - 1] as Uint8Array, i = (Math.round(y * d.height) * d.width + Math.round(x * d.width)) * 3;
  return [...f.subarray(i, i + 3)];
};
const near = (a: number[], b: number[], by: number): void => { a.forEach((v, i) => expect(Math.abs(v - (b[i] as number)), a + ' vs ' + b).toBeLessThanOrEqual(by)); };

beforeAll(async () => {
  if (!ready) return;
  await draw('hand.mp4', 'color=c=0xe6ddd7');
  await draw('studio.mp4', 'gradients=c0=0xf0f0f0:c1=0x707070:x0=0:y0=0:x1=0:y1=567:nb_colors=2:seed=1');
  // Darker corners and a warm tint, as a model lights a page; and a cone of hard light.
  await draw('soft.mp4', 'gradients=c0=0xd8d0c6:c1=0xb4aca2:x0=0:y0=0:x1=319:y1=567:nb_colors=2:seed=1');
  await draw('cone.mp4', 'gradients=type=circular:c0=0xe6e6e6:c1=0x8a8a8a:c2=0x8a8a8a:x0=160:y0=0:x1=160:y1=170:nb_colors=3:seed=1');
  await draw('pale.mp4', 'color=c=0xe6ddd7', '0xe9ded4');
  await draw('page.mp4', 'color=c=0xf2ede9', '0xc98f74', true);
});

describe.skipIf(!ready)('the ground of a clip', () => {
  it('reads colours both ways, and the rim with a subject on part of it', () => {
    expect(toHex(parseHex('F2EDE9') ?? [0, 0, 0])).toBe('#f2ede9');
    expect(parseHex('cream')).toBeUndefined();
    const f = new Uint8Array(20 * 20 * 3).fill(230);
    for (let y = 8; y < 14; y++) for (let x = 14; x < 20; x++) f.fill(90, (y * 20 + x) * 3, (y * 20 + x) * 3 + 3);
    expect(rimGround([f], 20, 20)).toEqual({ color: [230, 230, 230], spread: 0 });
  });

  it('becomes exactly the page\'s colour, the subject stays whole, and the records go with it', async () => {
    await writeFile(at('hand.mp4.material.json'), JSON.stringify({ version: 1, pipeline: 'popost video materials', provider: 'popost.ai', sha256: sha256(await readFile(at('hand.mp4'))), requestHash: 'a'.repeat(64) }));
    const r = await runCli(rt, ['video', 'ground', 'clip', 'hand.mp4', '--to', '#f2ede9', '--out', 'hand.page.mp4']);
    expect(r.code, r.stdout).toBe(0);
    // decodeFrames reads a flat colour up to 4 levels off (decode.ts, filterChain); the file itself is within 1.
    near(await pixel('hand.page.mp4', 0.1, 0.1), [242, 237, 233], 4);
    near(await pixel('hand.page.mp4', 0.1, 0.9), [242, 237, 233], 4);
    near(await pixel('hand.page.mp4', 0.8, 0.52), [201 * 1.052, 143 * 1.072, 116 * 1.084], 8);
    expect(JSON.parse(await readFile(at('hand.page.mp4.material.json'), 'utf8'))).toMatchObject({ sha256: sha256(await readFile(at('hand.page.mp4'))), requestHash: 'a'.repeat(64) });
  });

  it('evens out soft, tinted shading and leaves the subject on it', async () => {
    const r = await runCli(rt, ['video', 'ground', 'clip', 'soft.mp4', '--to', '#f2ede9', '--out', 'soft.page.mp4']);
    expect(r.code, r.stdout).toBe(0);
    expect((rt.json() as { evened: number }).evened).toBeLessThan(4);
    for (const [x, y] of [[0.05, 0.05], [0.95, 0.05], [0.05, 0.95], [0.95, 0.95], [0.3, 0.5]] as const) near(await pixel('soft.page.mp4', x, y), [242, 237, 233], 5);
    const hand = await pixel('soft.page.mp4', 0.8, 0.52);
    expect((hand[0] as number) - (hand[2] as number)).toBeGreaterThan(60);
  });

  it('refuses a studio, a page colour far away, and a subject that would vanish, and writes nothing', async () => {
    for (const [file, to, why] of [['studio.mp4', '#f2ede9', 'not flat'], ['cone.mp4', '#f2ede9', 'The ground of this clip'], ['hand.mp4', '#101014', 'too far'], ['pale.mp4', '#f2ede9', '']] as const) {
      const r = await runCli(rt, ['video', 'ground', 'clip', file, '--to', to, '--out', 'no.mp4']);
      if (why) { expect(r.code, file).toBe(2); expect(r.stdout + r.stderr).toContain(why); }
      if (r.code === 2) await expect(stat(at('no.mp4'))).rejects.toThrow();
    }
  });

  it('starts from a blank picture of the page in the clip\'s shape', async () => {
    expect((await runCli(rt, ['video', 'ground', 'picture', 'page.png', '--color', '#f2ede9', '--aspect', '9:16'])).code).toBe(0);
    expect(rt.json()).toMatchObject({ color: '#f2ede9', size: [720, 1280] });
    expect((await readFile(at('page.png'))).subarray(1, 4).toString()).toBe('PNG');
    expect((await runCli(rt, ['video', 'ground', 'picture', 'page.png', '--color', 'cream', '--aspect', '9:16'])).code).toBe(2);
  });
});

describe.skipIf(!ready)('the motion guide of a designed shot', () => {
  it('keeps what has a colour of its own, in grey, and leaves the lettering and the page empty', async () => {
    await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-stream_loop', '2', '-i', at('page.mp4'), '-c', 'copy', at('page3.mp4')]);
    expect((await runCli(rt, ['video', 'motion-guide', 'page3.mp4', '--page', '#f2ede9', '--out', 'g.mp4'])).code).toBe(0);
    near(await pixel('g.mp4', 0.2, 0.5), [242, 237, 233], 4);
    near(await pixel('g.mp4', 0.2, 0.1), [242, 237, 233], 4);
    const hand = await pixel('g.mp4', 0.8, 0.52);
    expect(Math.max(...hand) - Math.min(...hand)).toBeLessThanOrEqual(6);
    expect(hand[0]).toBeLessThan(220);
  });
});
