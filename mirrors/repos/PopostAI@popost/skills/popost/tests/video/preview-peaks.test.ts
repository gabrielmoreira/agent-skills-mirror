/**
 * The waveforms of the Studio's sound bars come from the preview server (preview/peaks.ts): ffmpeg reads the sound,
 * the page gets 500 numbers and never the file. They are kept in .cache/peaks/ by the hash of the file's content.
 */
import { request } from 'node:http';
import { afterAll, describe, expect, it } from 'vitest';
import { serverProcesses } from './make-fixtures';
import { createDiskRuntime } from '../../src/testing/disk';
import { sha256 } from '../../src/core/util';
import { hasFfmpeg, runFfmpegOk } from '../../src/video/media/ffmpeg';
import { binPeaks, PEAK_COUNT, PEAKS_DIR, soundPeaks } from '../../src/video/preview/peaks';
import { startPreview } from '../../src/video/preview/index';
import { wavOf } from '../../src/video/sound/pcm';

const rt = await createDiskRuntime({ processes: serverProcesses });
afterAll(() => rt.cleanup());
const ffmpeg = await hasFfmpeg(rt);

const get = (url: string, path: string): Promise<{ status: number; body: string }> => new Promise((resolve, reject) => {
  const u = new URL(url);
  request({ host: u.hostname, port: u.port, path, agent: false }, (res) => {
    let body = ''; res.on('data', (c: Buffer) => { body += c.toString('utf8'); }); res.on('end', () => resolve({ status: res.statusCode ?? 0, body }));
  }).on('error', reject).end();
});

/** One second of silence, then one second at 0.5. */
const steps = (rate = 8000): Uint8Array => wavOf(Float32Array.from({ length: 2 * rate }, (_, i) => (i < rate ? 0 : (i % 2 ? 0.5 : -0.5))), rate);

describe('peaks of a sound', () => {
  it('bins the running maxima into the peaks of each share of the file, to three places', () => {
    expect(binPeaks(Float32Array.from([0.1, 0.9, 0.2, 0.3]), 2)).toEqual([0.9, 0.3]);
    expect(binPeaks(Float32Array.from([0.12345]), 3)).toEqual([0.123, 0.123, 0.123]);
    expect(binPeaks(new Float32Array(0), 3)).toEqual([]);
  });

  it.skipIf(!ffmpeg)('measures the first sound of a file with ffmpeg, and none for a video without sound', async () => {
    const dir = rt.path.join(rt.cwd, 'peaks-files'); await rt.fs.mkdir(dir);
    await rt.fs.writeFile(rt.path.join(dir, 'steps.wav'), steps());
    const peaks = await soundPeaks(rt, rt.path.join(dir, 'steps.wav'));
    expect(peaks).toHaveLength(PEAK_COUNT);
    expect(Math.max(...peaks.slice(0, 240))).toBe(0);
    expect(peaks.slice(260).every((p) => Math.abs(p - 0.5) < 0.01)).toBe(true);
    await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc2=size=64x64:rate=10:duration=1', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', rt.path.join(dir, 'mute.mp4')]);
    expect(await soundPeaks(rt, rt.path.join(dir, 'mute.mp4'))).toEqual([]);
  });
});

describe.skipIf(!ffmpeg)('GET /api/peaks', () => {
  it('answers the peaks of a project file, keeps them by content hash, and refuses what is not a file of the project', async () => {
    const dir = rt.path.join(rt.cwd, 'peaks-project'); await rt.fs.mkdir(rt.path.join(dir, 'assets'));
    const wav = steps();
    await rt.fs.writeFile(rt.path.join(dir, 'assets', 'tone one.wav'), wav);
    await rt.fs.writeFile(rt.path.join(dir, 'video.json'), JSON.stringify({ version: 1, canvas: { width: 64, height: 64, fps: 30 },
      materials: [{ id: 'tone', kind: 'audio', file: 'assets/tone one.wav' }], segments: [{ id: 'a', frames: 60, base: { color: '#000000' } }],
      tracks: [{ id: 'bed', type: 'audio', material: 'tone' }] }));
    const first = await startPreview(rt, { projectDir: dir });
    try {
      const r = await get(first.url, '/api/peaks?file=' + encodeURIComponent('assets/tone one.wav'));
      expect(r.status).toBe(200);
      const peaks = (JSON.parse(r.body) as { peaks: number[] }).peaks;
      expect(peaks).toHaveLength(PEAK_COUNT);
      expect(peaks.at(-1)).toBeCloseTo(0.5, 2);
      const saved = rt.path.join(dir, PEAKS_DIR, sha256(wav) + '.json');
      expect(JSON.parse(await rt.fs.readText(saved))).toMatchObject({ version: 1, count: PEAK_COUNT, peaks });
      expect((await get(first.url, '/api/peaks')).status).toBe(400);
      expect((await get(first.url, '/api/peaks?file=' + encodeURIComponent('../outside.wav'))).status).toBe(403);
      expect((await get(first.url, '/api/peaks?file=assets/none.wav')).status).toBe(404);
    } finally { await first.close(); }
    // The next session reads them from the disk, for this file under any name: what is kept there is what it answers.
    const saved = rt.path.join(dir, PEAKS_DIR, sha256(wav) + '.json');
    await rt.fs.writeFile(saved, JSON.stringify({ version: 1, count: PEAK_COUNT, peaks: Array(PEAK_COUNT).fill(0.25) }));
    await rt.fs.writeFile(rt.path.join(dir, 'assets', 'copy.wav'), wav);
    const next = await startPreview(rt, { projectDir: dir });
    try {
      const r = await get(next.url, '/api/peaks?file=assets/copy.wav');
      expect((JSON.parse(r.body) as { peaks: number[] }).peaks).toEqual(Array(PEAK_COUNT).fill(0.25));
    } finally { await next.close(); }
  });
});
