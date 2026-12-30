/**
 * Words laid over a reference picture (generate/picture-text.ts): with a text reader they are named before the clip is
 * paid for; without one the pictures nobody read are named, and nothing is claimed about them.
 */
import { describe, expect, it } from 'vitest';
import type { LocalPrograms } from '../../src/runtime';
import { createTestRuntime, runCli, type TestRuntime } from '../../src/testing/memory';
import { captionLike, pictureTextAdvice } from '../../src/video/generate/picture-text';
import { cli, type Json } from '../image-helpers';
import { PRODUCT, scene } from './video-api-fake';

const line = (text: string, box: [number, number, number, number], confidence = 0.95) => ({ text, box, confidence });
const CAPTION = line('我们卖1800', [0.33, 0.76, 0.35, 0.035]);

/** A reader that finds a caption on every picture whose name says so. */
const reader = (rt: TestRuntime): LocalPrograms => ({
  parallelism: 1, tempDir: async (p) => { const dir = '/tmp/' + p + '1'; await rt.fs.mkdir(dir); return dir; },
  run: async (argv) => {
    const [list = '', out = ''] = argv.slice(-2);
    const frames = JSON.parse(await rt.fs.readText(list)) as { frame: number; file: string }[];
    await rt.fs.writeFile(out, JSON.stringify(frames.map((f) => ({ frame: f.frame, lines: /caption/.test(f.file) ? [CAPTION] : [line('SHOP', [0.02, 0.1, 0.1, 0.03])] }))));
    return { code: 0, stdout: new Uint8Array(), stderr: '' };
  },
});

const files = { '/work/p/assets/owner-caption.jpg': PRODUCT, '/work/p/assets/clean.jpg': PRODUCT, '/work/p/assets/product.jpg': PRODUCT };
const list = [
  { file: 'assets/a.mp4', prompt: 'the owner nods', images: ['assets/owner-caption.jpg', 'assets/clean.jpg', 'assets/product.jpg'] },
  { file: 'assets/b.png', prompt: 'a picture', images: ['assets/owner-caption.jpg'] },
];

describe('words on a reference picture', () => {
  it('are caption-like when they are large enough and near the middle, not a sign at the side', () => {
    expect(captionLike(CAPTION)).toBe(true);
    expect(captionLike(line('SHOP', [0.02, 0.1, 0.1, 0.03]))).toBe(false);
    expect(captionLike(line('tiny print here', [0.3, 0.8, 0.4, 0.01]))).toBe(false);
    expect(captionLike(line('我们卖1800', CAPTION.box, 0.4))).toBe(false);
  });

  it('are named with the picture they are on when something reads text', async () => {
    const plain = createTestRuntime({ files, env: { POPOST_OCR_CMD: 'reader' } });
    const rt: TestRuntime = { ...plain, programs: reader(plain) };
    const said = await pictureTextAdvice(rt, list, '/work/p', ['assets/product.jpg']);
    expect(said).toMatchObject([{ level: 'warning', at: 'assets/owner-caption.jpg', message: expect.stringContaining('"我们卖1800"'), fix: expect.stringContaining('crop to the person') }]);
    // A clip that is there is not warned about again.
    await rt.fs.writeFile('/work/p/assets/a.mp4', new Uint8Array([1]));
    expect(await pictureTextAdvice(rt, list, '/work/p')).toEqual([]);
  });

  it('reads every picture a clip goes out with: its sitting\'s, its cast\'s identity images and the anchor', async () => {
    const more = { ...files, '/work/p/assets/sit-caption.jpg': PRODUCT, '/work/p/assets/cast/host-caption.jpg': PRODUCT, '/work/anchor-caption.jpg': PRODUCT,
      '/work/p/cast.json': JSON.stringify({ version: 1, roles: [{ id: 'host', description: 'the host', image: 'assets/cast/host-caption.jpg' }] }) };
    const plain = createTestRuntime({ files: more, env: { POPOST_OCR_CMD: 'reader' } });
    const rt: TestRuntime = { ...plain, programs: reader(plain) };
    const bare = [{ file: 'assets/a.mp4', prompt: 'the host nods', cast: ['host'], sitting: { id: 'desk', shares: 'the desk', picture: 'assets/sit-caption.jpg' } }];
    const said = await pictureTextAdvice(rt, bare, '/work/p', [], { also: ['/work/anchor-caption.jpg'] });
    expect(said.map((p) => p.at).sort()).toEqual(['../anchor-caption.jpg', 'assets/cast/host-caption.jpg', 'assets/sit-caption.jpg']);
  });

  it('is said once for the same pictures by a run that makes clips, and again when a picture changes', async () => {
    const rt = createTestRuntime({ files });
    const once = { once: true };
    expect(await pictureTextAdvice(rt, list, '/work/p', [], once)).toHaveLength(1);
    expect(await pictureTextAdvice(rt, list, '/work/p', [], once)).toEqual([]);
    // The check of a list always says it.
    expect(await pictureTextAdvice(rt, list, '/work/p')).toHaveLength(1);
    await rt.fs.writeFile('/work/p/assets/clean.jpg', new Uint8Array([1, 2, 3]));
    expect(await pictureTextAdvice(rt, list, '/work/p', [], once)).toHaveLength(1);
  });

  it('never stops a run: a reader that writes a line without a place leaves the pictures as they are', async () => {
    const plain = createTestRuntime({ files, env: { POPOST_OCR_CMD: 'reader' } });
    const odd: LocalPrograms = { ...reader(plain), run: async (argv) => {
      const [list_ = '', out = ''] = argv.slice(-2);
      const frames = JSON.parse(await plain.fs.readText(list_)) as { frame: number }[];
      await plain.fs.writeFile(out, JSON.stringify(frames.map((f) => ({ frame: f.frame, lines: [{ text: 'no box', confidence: 0.9 }] }))));
      return { code: 0, stdout: new Uint8Array(), stderr: '' };
    } };
    expect(await pictureTextAdvice({ ...plain, programs: odd }, list, '/work/p')).toEqual([]);
  });

  it('without a reader, the pictures nobody checked are named once, in the check of the list', async () => {
    const rt = createTestRuntime({ files: { ...files, '/work/p/requests.json': JSON.stringify(list.slice(0, 1).map((r) => ({ ...r, seconds: 5, cast: [] }))) } });
    await runCli(rt, ['video', 'materials', '/work/p/requests.json', '--out', '/work/p', '--check']);
    const said = (rt.json().problems as Json[]).filter((p) => p.at === 'images');
    expect(said).toMatchObject([{ level: 'warning', message: expect.stringMatching(/nobody has checked these reference pictures.*assets\/owner-caption\.jpg, assets\/clean\.jpg/) }]);
  });

  it('are said with the price of a clip ordered by hand, before it is paid', async () => {
    const { rt } = await scene();
    await rt.fs.writeFile('/work/owner.png', PRODUCT);
    await rt.fs.writeFile('/work/req.json', JSON.stringify({ prompt: 'the owner nods', seconds: 5, images: ['/work/owner.png'] }));
    const r = await cli(rt, 'video', 'generate', 'video', '/work/req.json', '/work/out.mp4');
    expect(r.code).toBe(3);
    expect(JSON.parse(r.stdout)).toMatchObject({ confirm: { credits: 25 }, problems: [{ level: 'warning', at: 'images', message: expect.stringContaining('owner.png') }] });
  });
});
