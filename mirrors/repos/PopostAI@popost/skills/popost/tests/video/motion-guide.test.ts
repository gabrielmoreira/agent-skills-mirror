/**
 * The motion guide: a span of a reference without who is in it, and the one kind of reference clip a new cast may
 * follow. Media is synthesized with ffmpeg; those tests are skipped without it.
 */
import { afterAll, describe, expect, it } from 'vitest';
import { createDiskRuntime } from '../../src/testing/disk';
import { runCli } from '../../src/testing/memory';
import { checkRequests, makeMaterials, type GenerateRequest, type MaterialRequest } from '../../src/video/generate/index';
import { decodeFrames } from '../../src/video/media/decode';
import { hasFfmpeg, probe, runFfmpegOk } from '../../src/video/media/ffmpeg';
import { guideReceipt, guideSentence, guideSizes, guideSoundProblems, makeMotionGuide } from '../../src/video/media/motion-guide';
import { writeMusicPlan } from '../../src/video/music/provenance';

const rt = await createDiskRuntime();
afterAll(async () => { await rt.cleanup(); });
const dir = rt.path.join(rt.dir, 'project');
const at = (f: string): string => rt.path.join(dir, f);
const ask = (r: Partial<MaterialRequest>): MaterialRequest => ({ file: 'assets/dance.mp4', prompt: 'The dancer turns and points.', seconds: 4, cast: ['dancer'], ...r });

/** A light ground with a large dark block that travels and, on it, a pattern as small as the features of a face. */
const reference = async (seconds: number): Promise<string> => {
  const file = rt.path.join(rt.dir, 'reference-' + seconds + '.mp4');
  await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=0xd0d0d0:s=360x640:r=30:d=' + seconds, '-f', 'lavfi', '-i', 'color=c=0x303030:s=140x220:r=30:d=' + seconds, '-f', 'lavfi', '-i', 'sine=d=' + seconds,
    '-filter_complex', '[1:v]drawbox=x=40:y=60:w=8:h=8:c=white:t=fill,drawbox=x=80:y=60:w=8:h=8:c=white:t=fill[b];[0:v][b]overlay=x=20+40*t:y=200', '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-shortest', file]);
  return file;
};

it('writes a guide in the shape of its source and never under what a model takes', () => {
  for (const [w, h] of [[576, 1024], [1080, 1080], [1920, 1080], [640, 480]] as const) {
    const [ow, oh] = guideSizes(w, h).out;
    expect([ow % 2, oh % 2, ow * oh >= 409_600, Math.abs(ow / oh - w / h) < 0.01]).toEqual([0, 0, true, true]);
  }
});

it('refuses a silent clip that waits for the reference\'s music, and leaves every other clip and plan alone', () => {
  const guides = new Set(['assets/ok.guide.mp4']), silent = ask({ sound: 'silent', videos: ['assets/ok.guide.mp4'] });
  expect(guideSoundProblems(silent, '[0]', guides, 'reference')).toMatchObject([{ level: 'error', at: '[0].sound', fix: expect.stringContaining('--native-clips') }]);
  for (const plan of ['own', 'generated', 'none', undefined]) expect(guideSoundProblems(silent, '[0]', guides, plan)).toEqual([]);
  for (const other of [ask({ videos: ['assets/ok.guide.mp4'] }), ask({ sound: 'silent' }), ask({ sound: 'silent', videos: ['assets/raw.mp4'] })]) expect(guideSoundProblems(other, '[0]', guides, 'reference')).toEqual([]);
});

describe.skipIf(!(await hasFfmpeg(rt)))('popost video motion-guide (ffmpeg)', () => {
  it('keeps the large shapes where they are, takes out the small ones and the sound, and writes a receipt', async () => {
    const r = await runCli(rt, ['video', 'motion-guide', await reference(3), '--from', '0.5', '--to', '2.5', '--out', at('assets/dance.guide.mp4')]);
    expect(r.code).toBe(0);
    const p = await probe(rt, at('assets/dance.guide.mp4'));
    expect([p.hasAudio, p.fps, p.frames]).toEqual([false, 24, 48]);
    // The first frame is the source at 0.5 s: the block starts at x = 40 of 360. Its two small squares are gone.
    const d = await decodeFrames(rt, at('assets/dance.guide.mp4'), { width: 360, gray: true, startFrame: 0, frameCount: 1 });
    const px = (x: number, y: number): number => d.frames[0]?.[y * d.width + x] ?? -1;
    expect(Math.abs(px(84, 264) - px(110, 340))).toBeLessThan(6);
    expect(px(10, 264) - px(110, 340)).toBeGreaterThan(80);
    expect(JSON.parse(await rt.fs.readText(guideReceipt(at('assets/dance.guide.mp4'))))).toMatchObject({ kind: 'motion-guide', from: 0.5, to: 2.5 });
  });

  it('refuses a span no model takes as a reference clip', async () => {
    const r = await runCli(rt, ['video', 'motion-guide', await reference(3), '--from', '2', '--out', at('assets/short.guide.mp4')]);
    expect(r.code).toBe(2);
    expect(r.stdout + r.stderr).toContain('2 to 15 s');
  });

  it('lets a new cast follow a guide, and still refuses the reference itself or a guide that was replaced', async () => {
    const video = await reference(3);
    await rt.fs.writeFile(at('assets/raw.mp4'), await rt.fs.readFile(video));
    await makeMotionGuide(rt, { video, out: at('assets/ok.guide.mp4') });
    await makeMotionGuide(rt, { video, out: at('assets/swapped.guide.mp4') });
    await rt.fs.writeFile(at('assets/swapped.guide.mp4'), await rt.fs.readFile(video));
    const refused = async (videos: string[]): Promise<string[]> => (await checkRequests(rt, [ask({ videos })], dir)).filter((p) => p.at === '[0].videos').map((p) => p.fix ?? '');
    expect(await refused(['assets/ok.guide.mp4'])).toEqual([]);
    for (const videos of [['assets/raw.mp4'], ['assets/swapped.guide.mp4'], ['assets/ok.guide.mp4', 'assets/raw.mp4']]) expect((await refused(videos))[0]).toContain('popost video motion-guide');
  });

  it('reads the music plan of the project when a silent clip follows a guide', async () => {
    await makeMotionGuide(rt, { video: await reference(3), out: at('assets/ok.guide.mp4') });
    const found = async (music: 'reference' | 'none'): Promise<string[]> => { await writeMusicPlan(rt, dir, { version: 1, music }); return (await checkRequests(rt, [ask({ sound: 'silent', videos: ['assets/ok.guide.mp4'] })], dir)).map((p) => p.at); };
    expect(await found('reference')).toContain('[0].sound');
    expect(await found('none')).not.toContain('[0].sound');
  });

  it('tells the model what to take from a guide, and says nothing of another reference clip', async () => {
    const video = await reference(3), sent: GenerateRequest[] = [];
    await rt.fs.writeFile(at('assets/raw.mp4'), await rt.fs.readFile(video));
    await makeMotionGuide(rt, { video, out: at('assets/ok.guide.mp4') });
    const generator = { make: async (_k: unknown, request: GenerateRequest, out: string) => { sent.push(request); await rt.fs.writeFile(out, await rt.fs.readFile(video)); return {}; } };
    await makeMaterials(rt, { dir, generator, anchor: false, requests: [ask({ cast: [], videos: ['assets/raw.mp4', 'assets/ok.guide.mp4'] }), ask({ file: 'assets/plain.mp4', cast: [], videos: ['assets/raw.mp4'] })] });
    expect(sent[0]?.prompt).toContain(guideSentence(2));
    expect(sent[1]?.prompt).not.toContain('motion guide');
  });
});
