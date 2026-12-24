/** The level of a separated reference bed: against the new speech (replication/bed-level.ts) and in itself (level-stem.ts). */
import { afterAll, describe, expect, it } from 'vitest';
import { createDiskRuntime } from '../../src/testing/disk';
import { hasFfmpeg, runFfmpegOk } from '../../src/video/media/ffmpeg';
import { bedLevelProblems, bedLevels, BED_UNDER_SPEECH_DB, matchedBedGain, matchReferenceBed, readBedLevels, type BedLevels } from '../../src/video/replication/bed-level';
import { levelReferenceStem } from '../../src/video/replication/level-stem';
import { matchesSourceMix } from '../../src/video/replication/stem-levels';
import type { Project, Resolved } from '../../src/video/types';

const levels = (speech: number, bed: number, lines: [number, number, number, number][] = []): BedLevels =>
  ({ overall: { speech, bed }, lines: lines.map(([a, b, s, m]) => ({ span: [a, b], speech: s, bed: m })) });

describe('the gain of a reference bed', () => {
  it('puts the bed at one distance under the speech, whatever level its file has', () => {
    expect(matchedBedGain(-6, levels(-18, -21))).toBe(-18);
    expect(matchedBedGain(-6, levels(-18, -50))).toBe(11);
    expect(matchedBedGain(0, levels(-18, -33))).toBe(0);
  });
  it('goes lower for a quiet line and never leaves its range', () => {
    // 15 dB under the speech as a whole would leave 4 dB under the line at 30 to 60
    const quietLine = levels(-18, -33, [[0, 30, -16, -33], [30, 60, -29, -33]]);
    expect(matchedBedGain(0, quietLine)).toBe(-7);
    expect(matchedBedGain(0, levels(-18, -69))).toBe(12);
    expect(matchedBedGain(0, levels(-60, -5))).toBe(-40);
  });
  it('reports a bed that covers, competes with or vanishes under the words, with the gain that fits', () => {
    expect(bedLevelProblems('bed', -6, levels(-18, -33), 30)).toEqual([]);
    expect(bedLevelProblems('bed', -6, levels(-18, -20), 30)).toMatchObject([{ level: 'error', at: 'tracks.bed.gain', fix: expect.stringContaining('"gain": -19') }]);
    expect(bedLevelProblems('bed', -6, levels(-18, -26), 30)).toMatchObject([{ level: 'warning', fix: expect.stringContaining('"gain": -13') }]);
    expect(bedLevelProblems('bed', -6, levels(-18, -45), 30)).toMatchObject([{ level: 'warning', message: expect.stringContaining('hardly heard'), fix: expect.stringContaining('"gain": 6') }]);
  });
  it('has nothing to say about the gain the fill chose, also where one quiet line keeps the bed low', () => {
    const at = (gain: number): BedLevels => levels(-18, -33 + gain, [[0, 30, -16, -33 + gain], [30, 60, -34, -33 + gain]]);
    expect(matchedBedGain(0, at(0))).toBe(-12);
    expect(bedLevelProblems('bed', 0, at(0), 30)).toMatchObject([{ level: 'error', fix: expect.stringContaining('"gain": -12') }]);
    expect(bedLevelProblems('bed', -12, at(-12), 30)).toEqual([]);
  });
  it('names the line the bed covers when the rest is clear', () => {
    const [problem] = bedLevelProblems('bed', 0, levels(-18, -33, [[0, 30, -16, -33], [60, 90, -32, -33]]), 30);
    expect(problem).toMatchObject({ level: 'error', message: expect.stringContaining('from 2.00 to 3.00 s') });
  });
});

const disk = await createDiskRuntime();
afterAll(async () => { await disk.cleanup(); });
const tone = async (name: string, expr: string, seconds: number): Promise<string> => {
  const file = disk.dir + '/' + name;
  await runFfmpegOk(disk, ['-y', '-v', 'error', '-f', 'lavfi', '-i', "aevalsrc='" + expr + "':s=48000:d=" + seconds, '-ac', '2', '-c:a', 'pcm_s24le', file]);
  return file;
};
const near = (value: number | undefined, wanted: number, by: number): void => { expect(Math.abs((value ?? Infinity) - wanted)).toBeLessThanOrEqual(by); };

describe.skipIf(!(await hasFfmpeg(disk)))('a reference bed measured with ffmpeg', () => {
  // Twelve seconds; speech from 1 to 4 and from 6 to 10, the bed under all of it.
  const FPS = 30, FRAMES = 360, SPOKEN: [number, number][] = [[30, 120], [180, 300]];
  const project = (gain: number, file: string): Project => ({
    version: 1, canvas: { width: 360, height: 640, fps: FPS }, segments: [], materials: [{ id: 'm', kind: 'audio', file }, { id: 'v', kind: 'audio', file: 'voice.wav' }],
    tracks: [{ id: 'bed', type: 'audio', role: 'music', material: 'm', gain }, { id: 'voice', type: 'audio', role: 'voice', material: 'v' }],
  } as unknown as Project);
  const resolved = (p: Project): Resolved => ({
    canvas: p.canvas, frames: FRAMES, speech: { voice: SPOKEN, dialogue: [] },
    audio: p.tracks.flatMap((t) => (t.type === 'audio' ? [{ id: t.id, src: p.materials.find((m) => m.id === t.material)?.file ?? '', start: 0, end: FRAMES, gain: t.gain ?? 0 }] : [])),
  } as unknown as Resolved);
  const beds = new Set(['bed']);

  it('brings a loud and a quiet bed to the same distance under the same voice, and the check agrees', async () => {
    await tone('voice.wav', 'if(between(t,1,4)+between(t,6,10),0.2,0)*sin(2*PI*300*t)', 12);
    for (const [file, amplitude] of [['loud.wav', 0.35], ['quiet.wav', 0.02]] as const) {
      await tone(file, amplitude + '*sin(2*PI*500*t)', 12);
      const before = project(-6, file);
      expect(await bedLevels(disk, disk.dir, before, resolved(before), beds)).toHaveLength(1);
      const matched = await matchReferenceBed(disk, disk.dir, before, file, async (p) => resolved(p));
      const after = await readBedLevels(disk, disk.dir, matched.project, resolved(matched.project), 'bed');
      near(after && after.overall.speech - after.overall.bed, BED_UNDER_SPEECH_DB, 0.5);
      expect(await bedLevels(disk, disk.dir, matched.project, resolved(matched.project), beds)).toEqual([]);
      expect(matched.note).toContain('dB under the speech');
    }
  });
  it('leaves the gain alone and says so when there is no speech to measure', async () => {
    await tone('voice.wav', '0*t', 12);
    const before = project(-6, 'loud.wav'), kept = await matchReferenceBed(disk, disk.dir, before, 'loud.wav', async (p) => resolved(p));
    expect(kept.project).toBe(before);
    expect(kept.note).toContain('stay at -6 dB');
  });

  const at = (result: Awaited<ReturnType<typeof levelReferenceStem>>, seconds: number) => result.windows[Math.round(seconds / 0.05)]!;
  it('evens out a passage without pulling the bed down around a short hit in it', async () => {
    const file = await tone('hit.wav', 'if(lt(t,10),0.12,0.03)*sin(2*PI*440*t)+if(between(t,15,15.03),0.5*sin(2*PI*900*t),0)', 20);
    const result = await levelReferenceStem(disk, file, disk.dir + '/hit-leveled.wav');
    near(at(result, 5).afterDb - at(result, 12).afterDb, 0, 2);
    const gains = [13, 14, 14.5, 14.8, 15, 15.2, 15.5, 16, 17].map((s) => at(result, s).gainDb);
    expect(Math.max(...gains) - Math.min(...gains)).toBeLessThan(0.5);
  });
  it('keeps the height of a one-second effect over a steady bed', async () => {
    const file = await tone('effect.wav', '0.05*sin(2*PI*440*t)+if(between(t,8,9),0.3*sin(2*PI*900*t),0)', 16);
    const result = await levelReferenceStem(disk, file, disk.dir + '/effect-leveled.wav');
    for (const s of [4, 7, 7.5, 8, 8.5, 9, 9.5, 12]) near(at(result, s).gainDb, 0, 0.5);
  });

  const MUSIC = '0.1*sin(2*PI*440*t)+0.06*sin(2*PI*660*t)', LINE = '0.12*sin(2*PI*220*t)*sin(2*PI*3*t)';
  it('accepts a separated stem of a reference with one short line, and refuses copies of the mix', async () => {
    const mix = await tone('mix.wav', MUSIC + '+if(between(t,5,6.5),' + LINE + ',0)', 30), stem = await tone('stem.wav', MUSIC, 30);
    expect(await matchesSourceMix(disk, mix, stem, 30)).toBe(false);
    expect(await matchesSourceMix(disk, mix, mix, 30)).toBe(true);
    const lossy = disk.dir + '/lossy.m4a';
    await runFfmpegOk(disk, ['-v', 'error', '-i', mix, '-af', 'volume=-9dB', '-c:a', 'aac', '-b:a', '64k', lossy]);
    expect(await matchesSourceMix(disk, mix, lossy, 30)).toBe(true);
  });
});
