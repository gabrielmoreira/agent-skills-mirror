/**
 * Effect sounds taken from a reference (T025). The finder (sfx/extract.ts) on a made-up sound: a low bed with bright
 * bursts at known times; a burst on a spoken word is left out, one on the music's beat too unless a listener named an
 * effect there, a run of keystrokes is one sound, a named effect gives its kind. Then, with ffmpeg on disk: extract cuts
 * the candidates with their receipts, keep puts one in the user's library, list shows it, get brings it into another
 * project, place --prefer reference uses a candidate of the cue's kind before the catalogue, and cloud save refuses a
 * project that plays one.
 */
import { afterAll, describe, expect, it } from 'vitest';
import { createDiskRuntime } from '../../src/testing/disk';
import { runCli } from '../../src/testing/memory';
import { hasFfmpeg } from '../../src/video/media/ffmpeg';
import { projectFiles } from '../../src/video/preview/cloud';
import { cueOfKind, findEffectSounds } from '../../src/video/sfx/extract';
import { wavOf } from '../../src/video/sound/pcm';

const RATE = 22050;
/** A 100 Hz bed at 0.05 with bursts of seeded noise (0.5) of the given lengths at the given seconds. */
const sound = (seconds: number, bursts: readonly [number, number][]): Float32Array => {
  const pcm = new Float32Array(Math.round(seconds * RATE));
  let seed = 7;
  const noise = (): number => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 1073741824 - 1; };
  for (let i = 0; i < pcm.length; i++) pcm[i] = 0.05 * Math.sin((2 * Math.PI * 100 * i) / RATE);
  for (const [at, len] of bursts) for (let i = Math.round(at * RATE); i < Math.round((at + len) * RATE) && i < pcm.length; i++) pcm[i] = (pcm[i] as number) + 0.5 * noise();
  return pcm;
};
const BURSTS: [number, number][] = [[1, 0.08], [2, 0.2], [3, 0.08], [3.6, 0.03], [3.69, 0.03], [3.78, 0.03], [4.2, 0.08], [5, 0.08]];
const ONSETS = [1, 2, 3, 3.6, 3.69, 3.78, 4.2, 5, 5.5].map((t) => ({ t, strength: 1 }));

describe('finding effect sounds in a reference', () => {
  it('keeps the bursts that stand out, leaves words, beats and faint onsets out, and makes a run of keystrokes one sound', () => {
    const { found, passed } = findEffectSounds({ pcm: sound(6, BURSTS), rate: RATE, onsets: ONSETS, speech: [[4.1, 4.5]], beats: [5], effects: [{ at: 2.02, kind: 'whoosh', what: 'air' }] });
    expect(found.map((f) => [f.at, f.cue])).toEqual([[1, undefined], [2, 'whoosh'], [3, undefined], [3.6, undefined]]);
    expect(found.every((f) => f.contrastDb >= 9 && f.start < f.at && f.end > f.at)).toBe(true);
    expect(found[3]?.end).toBeGreaterThan(3.8);
    expect(passed.map((p) => [p.at, p.why])).toEqual([[3.69, 'inside'], [3.78, 'inside'], [4.2, 'speech'], [5, 'beat'], [5.5, 'faint']]);
  });

  it('keeps an effect on the beat when a listener named it there, and the best ones first when there are too many', () => {
    const named = findEffectSounds({ pcm: sound(6, BURSTS), rate: RATE, onsets: ONSETS, beats: [5], effects: [{ at: 5, kind: 'pop', what: 'bubble' }], max: 2 });
    expect(named.found).toHaveLength(2);
    expect(named.found.some((f) => f.at === 5 && f.cue === 'pop')).toBe(true);
    expect(['woosh of air', 'mouse click', 'keyboard typing', 'deep thud', 'camera shutter', 'violin'].map(cueOfKind)).toEqual(['whoosh', 'click', 'type', 'impact', 'shutter', undefined]);
  });
});

const rt = await createDiskRuntime();
afterAll(() => rt.cleanup());
const ffmpeg = await hasFfmpeg(rt);

describe.skipIf(!ffmpeg)('popost video sfx extract, keep, get and place --prefer reference', () => {
  it('cuts candidates with receipts, keeps one, brings it into another project, places one by kind; cloud save refuses them', async () => {
    const env = { ...rt.env, HOME: rt.dir, POPOST_SFX_LIBRARY: rt.dir + '/lib', POPOST_SFX_DIR: rt.dir + '/cache' };
    const local = await createDiskRuntime({ env });
    const at = (p: string): string => local.path.join(local.dir, p);
    await local.fs.writeFile(at('ref.wav'), wavOf(sound(6, BURSTS), RATE));
    const video = { version: 1, canvas: { width: 320, height: 180, fps: 30 }, materials: [], segments: [{ id: 's1', frames: 60, base: { color: '#101014' } }, { id: 's2', frames: 120, base: { color: '#202024' }, in: { transition: 'slide', frames: 12 } }], tracks: [] };
    await local.fs.writeFile(at('p/video.json'), JSON.stringify(video));
    await local.fs.writeFile(at('p/reference.facts.json'), '{}');
    await local.fs.writeFile(at('q/video.json'), JSON.stringify(video));
    await local.fs.writeFile(at('R/sound.json'), JSON.stringify({ format: 'popost-video-sound', version: 1, analysis: { status: 'done' }, facts: { music: 'no', ambience: 'no', sfx: 'yes', effects: [{ at: 2.02, kind: 'whoosh', what: 'air' }], plan: { music: 'none', sfx: 'yes', ambience: 'no', says: [] } } }));
    await local.fs.writeFile(at('R/transcript.json'), JSON.stringify({ language: 'en', fps: 30, words: [{ text: 'hello', start: 123, end: 135, confidence: 0.9 }] }));

    expect((await runCli(local, ['video', 'sfx', 'extract', 'p', '--reference', 'ref.wav', '--reading', 'R'])).code).toBe(0);
    const out = local.json() as { candidates: number; sounds: { id: string; file: string; at: number; cue?: string }[]; words: string };
    expect(out.sounds.map((s) => s.cue ?? '-')).toContain('whoosh');
    expect(out.sounds.some((s) => Math.abs(s.at - 4.2) < 0.05)).toBe(false);
    expect(out.words).toContain('left out');
    const whoosh = out.sounds.find((s) => s.cue === 'whoosh');
    const receipt = JSON.parse(await local.fs.readText(at('p/' + whoosh?.file + '.sfx.json'))) as Record<string, unknown>;
    expect(receipt).toMatchObject({ version: 1, source: 'reference', id: whoosh?.id, method: 'onset-contrast-v1', reference: { sha256: expect.stringMatching(/^[0-9a-f]{64}$/) }, note: expect.stringContaining('never uploaded') });
    expect(typeof receipt.start === 'number' && typeof receipt.end === 'number' && typeof receipt.score === 'number').toBe(true);

    expect((await runCli(local, ['video', 'sfx', 'keep', String(whoosh?.id), '--project', 'p', '--name', 'Air Puff'])).code).toBe(0);
    expect(local.json()).toMatchObject({ id: 'mine-air-puff', cue: 'whoosh' });
    expect((await runCli(local, ['video', 'sfx', 'list', '--cue', 'whoosh'])).code).toBe(0);
    expect(local.json().mine).toEqual([expect.objectContaining({ id: 'mine-air-puff', cue: 'whoosh' })]);
    expect((await runCli(local, ['video', 'sfx', 'get', 'mine-air-puff', 'q'])).code).toBe(0);
    expect(local.json()).toMatchObject({ file: 'assets/sfx/mine/air-puff.wav', added: true });

    // A re-make with no music has its decision on record, or the check asks for one.
    await local.fs.writeFile(at('p/music-plan.json'), JSON.stringify({ version: 1, music: 'none' }));
    expect((await runCli(local, ['video', 'sfx', 'place', 'p', '--prefer', 'reference', '--reading', 'R'])).code).toBe(0);
    expect(local.json()).toMatchObject({ placed: 1, fromReference: 1, effects: [{ cue: 'whoosh', sound: whoosh?.id }] });
    expect(local.json().check).toBeUndefined();
    const json = JSON.parse(await local.fs.readText(at('p/video.json'))) as unknown;
    await expect(projectFiles(local, at('p'), json)).rejects.toThrow(/never leaves this machine/);
    await local.cleanup();
  });
});
