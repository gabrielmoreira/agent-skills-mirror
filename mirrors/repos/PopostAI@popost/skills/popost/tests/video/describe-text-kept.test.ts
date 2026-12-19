/**
 * describe keeps the reader's lines of a reference by the bytes of each frame (describe/parts.ts): describing the same
 * video again, into another directory, reads none of its frames and writes the same text.json; another video, another
 * reader and POPOST_VIDEO_CACHE=off read every frame. The reader is a small Node script that writes down how many
 * frames it was given, in the contract of skills/popost/tools/video/. Skipped without ffmpeg.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createDiskRuntime, type DiskRuntime } from '../../src/testing/disk';
import { runCli } from '../../src/testing/memory';
import { describeTextFile } from '../../src/video/describe/parts';
import { runFfmpegOk } from '../../src/video/media/ffmpeg';
import { ffmpegReady } from './read-clips';

const ok = await ffmpegReady();

describe.skipIf(!ok)('describe keeps the text it read of a reference', () => {
  let rt: DiskRuntime;
  const readers: Record<'one' | 'two', string> = { one: '', two: '' };
  const countsFile = (): string => rt.path.join(rt.dir, 'read.txt');
  /** How many frames each run of a reader was given, in order. */
  const counts = async (): Promise<number[]> => (await rt.fs.readText(countsFile()).catch(() => '')).split('\n').filter(Boolean).map(Number);
  const video = (first: string, second: string, out: string) => runFfmpegOk(rt, ['-y', '-loglevel', 'error',
    '-f', 'lavfi', '-i', first + '=s=160x284:r=30:d=1', '-f', 'lavfi', '-i', second + '=s=160x284:r=30:d=1',
    '-filter_complex', '[0:v][1:v]concat=n=2:v=1:a=0,format=yuv420p[v]', '-map', '[v]', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', rt.path.join(rt.dir, out)]);

  beforeAll(async () => {
    rt = await createDiskRuntime();
    for (const name of ['one', 'two'] as const) {
      const file = rt.path.join(rt.dir, 'ocr-' + name + '.mjs');
      await rt.fs.writeFile(file, `import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
const [list, out] = process.argv.slice(2);
const frames = JSON.parse(readFileSync(list, 'utf8'));
appendFileSync(${JSON.stringify(countsFile())}, frames.length + '\\n');
writeFileSync(out, JSON.stringify(frames.map((f) => ({ frame: f.frame, lines: [{ text: f.frame < 30 ? 'first line' : 'second line', confidence: 0.95, box: [0.2, 0.8, 0.6, 0.08] }] }))));
`);
      readers[name] = process.execPath + ' ' + file;
    }
    await video('testsrc2', 'smptebars', 'two.mp4');
    await video('smptebars', 'testsrc2', 'other.mp4');
  }, 60_000);
  afterAll(() => rt.cleanup());

  const describeInto = async (input: string, out: string, env: Record<string, string> = {}): Promise<Record<string, unknown>> => {
    const at = { ...rt, env: { ...rt.env, POPOST_OCR_CMD: readers.one, ...env } };
    expect((await runCli(at, ['video', 'describe', input, '--out', out])).code).toBe(0);
    return rt.json() as Record<string, unknown>;
  };

  it('reads no frame of the same video again, into another directory, and writes the same text', async () => {
    const first = await describeInto('two.mp4', 'a');
    expect(first).toMatchObject({ ok: true, text: true });
    expect(first.textReused).toBeUndefined();
    const [read] = await counts();
    expect(read).toBeGreaterThan(0);
    const again = await describeInto('two.mp4', 'b');
    expect(again).toMatchObject({ ok: true, text: true, textReused: { frames: read, of: read } });
    expect(await counts()).toEqual([read]);
    const text = (dir: string) => rt.fs.readText(rt.path.join(rt.dir, dir, 'text.json'));
    expect(await text('b')).toBe(await text('a'));
    // The lines are kept in the working directory, beside the measurement, not among the files describe writes for a model.
    expect(await rt.fs.stat(await describeTextFile(rt, rt.path.join(rt.dir, 'two.mp4')))).not.toBeNull();
    expect((await rt.fs.readdir(rt.path.join(rt.dir, 'b'))).filter((f) => f.endsWith('.json')).sort()).toEqual((await rt.fs.readdir(rt.path.join(rt.dir, 'a'))).filter((f) => f.endsWith('.json')).sort());
  }, 60_000);

  it('reads every frame of another video, for another reader, and with POPOST_VIDEO_CACHE=off', async () => {
    const before = (await counts()).length;
    expect((await describeInto('other.mp4', 'c')).textReused).toBeUndefined();
    expect((await describeInto('two.mp4', 'd', { POPOST_OCR_CMD: readers.two })).textReused).toBeUndefined();
    const off = { POPOST_VIDEO_CACHE: 'off' };
    expect((await describeInto('two.mp4', 'e', off)).textReused).toBeUndefined();
    expect((await describeInto('two.mp4', 'f', off)).textReused).toBeUndefined();
    const runs = (await counts()).slice(before);
    expect(runs).toHaveLength(4);
    expect(runs.every((n) => n > 0)).toBe(true);
  }, 90_000);
});
