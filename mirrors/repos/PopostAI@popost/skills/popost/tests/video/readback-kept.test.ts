/**
 * Readback reads again only the frames whose bytes changed since the last readback (eval/readback-kept.ts): the
 * reader's lines of the others are kept in readback.text.json, for that reader, and only for the last readback's frames.
 */
import { describe, expect, it } from 'vitest';
import { keptReader, TEXT_CACHE } from '../../src/video/eval/readback-kept';
import { createTestRuntime, type TestRuntime } from '../../src/testing/memory';
import type { TextReader } from '../../src/video/text/types';

const FILE = '/work/project/' + TEXT_CACHE;

/** A reader that says what it sees (the bytes of the frame) and records which frames it read. */
const counting = (rt: TestRuntime) => {
  const read: number[][] = [];
  const reader: TextReader = {
    read: async (frames) => {
      read.push(frames.map((f) => f.frame));
      return Promise.all(frames.map(async (f) => ({ frame: f.frame, lines: [{ text: await rt.fs.readText(f.file), confidence: 0.9, box: [0.1, 0.8, 0.8, 0.1] as [number, number, number, number] }] })));
    },
  };
  return { read, reader };
};

/** Frames 0, 1, 2 … with the given picture bytes, in a fresh folder. */
const frames = async (rt: TestRuntime, run: string, pictures: readonly string[]) => {
  const list = pictures.map((p, i) => ({ frame: 10 * i, file: '/tmp/' + run + '/f' + i + '.jpg', p }));
  for (const f of list) await rt.fs.writeFile(f.file, f.p);
  return list.map(({ frame, file }) => ({ frame, file }));
};

const texts = (samples: { frame: number; lines: { text: string }[] }[]) => samples.map((s) => [s.frame, s.lines.map((l) => l.text).join('|')]);

describe('readback keeps the reader\'s lines by the bytes of the frame', () => {
  it('reads only the frames whose bytes changed, in their place, and keeps only the last readback\'s', async () => {
    const rt = createTestRuntime();
    await rt.fs.mkdir('/work/project');
    const { read, reader } = counting(rt);
    const told: [number, number][] = [];
    const kept = keptReader(rt, FILE, reader, (n, of) => told.push([n, of]));
    expect(texts(await kept.read(await frames(rt, 'a', ['title', 'shot 2', 'end'])))).toEqual([[0, 'title'], [10, 'shot 2'], [20, 'end']]);
    expect(read).toEqual([[0, 10, 20]]);
    // The fix changed the second shot, and the video is a frame longer: the frames are read by their bytes, not their numbers.
    expect(texts(await kept.read(await frames(rt, 'b', ['title', 'shot 2, fixed', 'end', 'end'])))).toEqual([[0, 'title'], [10, 'shot 2, fixed'], [20, 'end'], [30, 'end']]);
    expect(read[1]).toEqual([10]);
    expect(told).toEqual([[0, 3], [3, 4]]);
    const file = JSON.parse(await rt.fs.readText(FILE)) as { format: string; frames: Record<string, unknown> };
    expect(file.format).toBe('popost-video-readback-text');
    // "shot 2" is no longer in the video: it is not kept.
    expect(Object.keys(file.frames)).toHaveLength(3);
    await kept.read(await frames(rt, 'c', ['shot 2']));
    expect(read[2]).toEqual([0]);
  });

  it('reads every frame for another reader, a broken file, and with POPOST_VIDEO_CACHE=off (which keeps nothing)', async () => {
    const rt = createTestRuntime({ env: { POPOST_OCR_CMD: 'reader-one' } });
    await rt.fs.mkdir('/work/project');
    const { read, reader } = counting(rt);
    await keptReader(rt, FILE, reader).read(await frames(rt, 'a', ['title', 'end']));
    const other = { ...rt, env: { ...rt.env, POPOST_OCR_CMD: 'reader-two' } };
    await keptReader(other, FILE, reader).read(await frames(rt, 'b', ['title', 'end']));
    expect(read[1]).toEqual([0, 10]);
    await rt.fs.writeFile(FILE, '{ "format": ');
    await keptReader(rt, FILE, reader).read(await frames(rt, 'c', ['title', 'end']));
    expect(read[2]).toEqual([0, 10]);
    await rt.fs.rm(FILE);
    const off = { ...rt, env: { ...rt.env, POPOST_VIDEO_CACHE: 'off' } };
    await keptReader(off, FILE, reader).read(await frames(rt, 'd', ['title', 'end']));
    await keptReader(off, FILE, reader).read(await frames(rt, 'e', ['title', 'end']));
    expect(read.slice(3)).toEqual([[0, 10], [0, 10]]);
    expect(await rt.fs.stat(FILE)).toBeNull();
  });

  it('reads as well when the file cannot be written, and leaves no part of it behind', async () => {
    const rt = createTestRuntime();
    await rt.fs.mkdir('/work/project');
    const { read, reader } = counting(rt);
    const full = { ...rt, fs: { ...rt.fs, rename: () => Promise.reject(new Error('the disk is full')) } };
    expect(texts(await keptReader(full, FILE, reader).read(await frames(rt, 'a', ['title', 'end'])))).toEqual([[0, 'title'], [10, 'end']]);
    expect(read).toEqual([[0, 10]]);
    expect(await rt.fs.readdir('/work/project')).toEqual([]);
  });
});
