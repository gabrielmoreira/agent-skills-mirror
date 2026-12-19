/**
 * The finished length of a video made from a reference against the reference's (project/check-length.ts): more than
 * a tenth longer or shorter is an error that names the shots, and only a length the user asked for lifts it.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { createDiskRuntime } from '../../src/testing/disk';
import { runCli } from '../../src/testing/memory';
import { finishedLengthProblems, type LengthInput } from '../../src/video/project/check-length';

const rt = await createDiskRuntime();
afterAll(async () => { await rt.cleanup(); });

/** A 20 s reference of four 5 s shots at 30 fps, re-made at 30 fps with segments of the given seconds. */
const input = (seconds: number[], o: Partial<LengthInput> = {}): LengthInput => {
  let at = 0;
  const segments = seconds.map((s, k) => { const start = at; at += Math.round(s * 30); return { id: 'shot-0' + (k + 1), start, end: at }; });
  return { timeline: { canvas: { fps: 30 }, frames: at, segments }, shots: { fps: 30, shots: [0, 1, 2, 3].map((index) => ({ index, segment: 'shot-0' + (index + 1), frames: 150 })) }, ...o };
};

describe('the finished length against the reference', () => {
  it('passes within a tenth either way', () => {
    expect(finishedLengthProblems(input([5, 5, 5, 5]))).toEqual([]);
    expect(finishedLengthProblems(input([5.5, 5.5, 5.5, 5.5]))).toEqual([]);
    expect(finishedLengthProblems(input([4.5, 4.5, 4.5, 4.5]))).toEqual([]);
  });

  it('refuses a longer video and names the shots that add most, largest first', () => {
    const [p] = finishedLengthProblems(input([8, 5.2, 7, 5]));
    expect(p).toMatchObject({ level: 'error', at: '(length)' });
    expect(p?.message).toContain('The video is 25.2 s; its reference is 20.0 s (without the end card or platform mark the template left out): 26% longer, more than 10%.');
    expect(p?.message).toContain('The shots that add most: shot 1 (shot-01): 8.0 s for the reference\'s 5.0 s (+3.0 s); shot 3 (shot-03): 7.0 s for the reference\'s 5.0 s (+2.0 s).');
    expect(p?.fix).toContain('--length-asked');
    expect(p?.fix).toContain('A timing table or a note does not change the length');
  });

  it('refuses a shorter one and names the shots that lose most', () => {
    const [p] = finishedLengthProblems(input([5, 2, 5, 5]));
    expect(p?.message).toContain('15% shorter');
    expect(p?.message).toContain('The shots that lose most: shot 2 (shot-02): 2.0 s for the reference\'s 5.0 s (-3.0 s).');
  });

  it('counts a segment made of several reference shots against all of them', () => {
    const merged = input([13, 5, 5]);
    const shots = { fps: 30, shots: [{ index: 0, segment: 'shot-01', frames: 150 }, { index: 1, segment: 'shot-01', frames: 150 }, { index: 2, segment: 'shot-02', frames: 150 }, { index: 3, segment: 'shot-03', frames: 150 }] };
    expect(finishedLengthProblems({ ...merged, shots })[0]?.message).toContain('shots 1, 2 (shot-01): 13.0 s for the reference\'s 10.0 s (+3.0 s)');
  });

  it('is held to the length the user asked for when they asked, and to nothing else', () => {
    const asked = { seconds: 25, asked: 'make it 25 seconds, slower' };
    expect(finishedLengthProblems(input([8, 5.2, 7, 5], { asked }))).toEqual([]);
    // The reference's own length no longer passes: the user wanted 25 s.
    expect(finishedLengthProblems(input([5, 5, 5, 5], { asked }))[0]?.message).toContain('the length the user asked for is 25.0 s ("make it 25 seconds, slower"): 20% shorter');
  });

  it('uses the measured length of the reference when the project keeps no shots, and holds nothing without a reference', () => {
    const { shots: _shots, ...bare } = input([8, 5.2, 7, 5]);
    expect(finishedLengthProblems(bare)).toEqual([]);
    expect(finishedLengthProblems({ ...bare, referenceSeconds: 20 })[0]?.message).toContain('26% longer');
    // A render knows its length and not its shots: the check command names them.
    expect(finishedLengthProblems({ ...input([8, 5.2, 7, 5]), timeline: { canvas: { fps: 30 }, frames: 756, segments: [] } })[0]?.message).toContain('popost video check names the shots that add most.');
  });
});

describe('popost video check', () => {
  const project = async (name: string, seconds: number[]): Promise<string> => {
    const dir = path.join(rt.dir, name);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, 'video.json'), JSON.stringify({
      version: 1, canvas: { width: 180, height: 320, fps: 30 }, materials: [], tracks: [],
      segments: seconds.map((s, k) => ({ id: 'shot-0' + (k + 1), frames: Math.round(s * 30), base: { color: '#101010' } })),
    }));
    await writeFile(path.join(dir, 'reference.facts.json'), JSON.stringify({ format: 'popost-video-reference-facts', version: 1, template: { name: 'ref', label: 'ref', measure: 'x' }, canvas: { width: 180, height: 320, fps: 30 }, shots: seconds.map((_s, index) => ({ index, segment: 'shot-0' + (index + 1), frames: 60, source: 'design' })) }));
    return dir;
  };
  const check = async (dir: string): Promise<{ code: number; out: { ok: boolean; problems: { at: string; level: string; message: string }[] } }> => {
    const r = await runCli(rt, ['video', 'check', dir]);
    return { code: r.code, out: JSON.parse(r.stdout) as { ok: boolean; problems: { at: string; level: string; message: string }[] } };
  };

  it('refuses a project made from a reference that runs a quarter longer, until the user\'s length is recorded; a mapping table does not lift it', async () => {
    const dir = await project('long', [3, 2, 2.5]);
    // A table from the reference's clock to the new one, written by hand, is not the user's wish.
    await writeFile(path.join(dir, 'replication.timing.json'), JSON.stringify({ format: 'popost-video-retiming', version: 1, frames: [0, 225] }));
    const first = await check(dir);
    expect(first.code).toBe(2);
    expect(first.out.problems.filter((p) => p.at === '(length)').map((p) => p.message)[0]).toContain('The video is 7.5 s; its reference is 6.0 s');
    await mkdir(path.join(dir, 'production'), { recursive: true });
    await writeFile(path.join(dir, 'production/length-asked.json'), JSON.stringify({ version: 1, seconds: 7.5, asked: 'about seven and a half seconds' }));
    const second = await check(dir);
    expect(second.out.problems.filter((p) => p.at === '(length)')).toEqual([]);
  });

  it('says nothing of a project as long as its reference', async () => {
    const ok = await check(await project('same', [2, 2, 2]));
    expect(ok.out.problems.filter((p) => p.at === '(length)')).toEqual([]);
  });
});
