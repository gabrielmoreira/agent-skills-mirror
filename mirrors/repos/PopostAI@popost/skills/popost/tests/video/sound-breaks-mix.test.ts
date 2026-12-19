/**
 * The gaps of a music bed (AudioTrack.gaps, seconds of the video): written by retarget and template fill from the
 * music breaks the bed follows (moved with a re-flow; only silences when the reference's speech is confirmed), checked with the tracks, resolved into the envelope of the
 * sound (Duck.gaps) and applied by the mix as silence with a quick fade before each gap and a quicker one after it.
 * The last part renders a tone with ffmpeg and measures its levels (skipped without it).
 */
import { afterAll, describe, expect, it } from 'vitest';
import { createDiskRuntime } from '../../src/testing/disk';
import { hasFfmpeg, runFfmpegOk } from '../../src/video/media/ffmpeg';
import { writeMusicPlan } from '../../src/video/music/provenance';
import { checkProject } from '../../src/video/project/check';
import { parseProject } from '../../src/video/project/schema';
import { duckFilter, encodeArgs } from '../../src/video/render/encode';
import { retarget, type RetargetPlan } from '../../src/video/retarget/index';
import { fillTemplate, loadTemplate, saveTemplate } from '../../src/video/template/index';
import { SPEECH_FORMAT, type SpeechFile } from '../../src/video/describe/speech-kind';
import { duckAt, duckOf, GAP_DB, gapDepthAt, withGaps } from '../../src/video/timeline/mix';
import { resolve } from '../../src/video/timeline/resolve';
import type { MusicBreak } from '../../src/video/sound/breaks';
import { soundFileOf } from '../../src/video/sound/reading';
import type { AudioTrack, Measure, Project } from '../../src/video/types';

const still = { kind: 'static' as const, zoomPerS: 0, panPerS: [0, 0] as [number, number], confidence: 1 };
/** 10 s at 30 fps, two shots cut at 3 s. */
const measure: Measure = {
  version: 1,
  source: { width: 1280, height: 720, fps: 30, frames: 300, duration: 10, hasAudio: true },
  boundaries: [{ frame: 90, kind: 'cut', start: 89, end: 90, confidence: 1 }],
  shots: [
    { index: 0, start: 0, end: 90, camera: still, background: '', palette: [], events: [] },
    { index: 1, start: 90, end: 300, camera: still, background: '', palette: [], events: [] },
  ],
  rhythm: { step: 3, change: [] },
  signature: { every: 3, width: 16, height: 16, count: 0, data: '' },
};
const plan: RetargetPlan = { shots: [{ color: '#101010' }, { color: '#202020' }], sound: 'assets/music.mp3' };
const STOP: MusicBreak = { from: 6.3, to: 7, kind: 'silence', depthDb: 40 };
const audioOf = (p: Project | undefined): AudioTrack[] => (p?.tracks ?? []).filter((t): t is AudioTrack => t.type === 'audio');

describe('the gaps of a music bed in the project', () => {
  it('are written by retarget on the music track at the reference\'s times, and moved with the shots by a re-flow', () => {
    const r = retarget({ measure, plan, musicBreaks: [STOP] });
    expect(audioOf(r.project)).toEqual([{ id: 'sound', type: 'audio', material: 'audio-1', role: 'music', fadeOut: 1, gaps: [[6.3, 7]] }]);
    expect(r.notes.join(' ')).toContain('"gaps" 6.30-7.00 s, at the reference\'s times');
    expect(parseProject(r.project).problems).toEqual([]);
    // A spoken fill: the music lies under the voice, and its gap ends where the music comes back on the re-flowed clock.
    const captions = { step: 3, sampled: 0, cues: [{ text: 'a', start: 0, end: 90, box: [0.1, 0.8, 0.8, 0.06] as [number, number, number, number], role: 'caption' as const, size: 0.05, samples: 1, confidence: 1 }, { text: 'b', start: 150, end: 240, box: [0.1, 0.8, 0.8, 0.06] as [number, number, number, number], role: 'caption' as const, size: 0.05, samples: 1, confidence: 1 }] };
    const spoken = retarget({ measure, text: captions, plan: { ...plan, captions: ['one', 'two'], sound: 'assets/voice.m4a' }, music: 'assets/music.mp3', wordsFile: 'assets/voice.words.json', spoken: { frames: [150, 45] }, musicBreaks: [STOP] });
    const end = (spoken.timing?.map(210) ?? 0) / 30;
    expect(end).not.toBe(7);
    expect(audioOf(spoken.project).find((t) => t.id === 'music')?.gaps).toEqual([[Math.round((end - 0.7) * 100) / 100, Math.round(end * 100) / 100]]);
    expect(audioOf(spoken.project).find((t) => t.id === 'sound')?.gaps).toBeUndefined();
    expect(spoken.notes.join(' ')).toContain('moved with the re-flowed shots');
    // Without a music track there is nothing to stop.
    expect(audioOf(retarget({ measure, plan: { shots: plan.shots }, musicBreaks: [STOP] }).project)).toEqual([]);
  });

  it('are checked: from before to, inside the video', () => {
    const r = retarget({ measure, plan });
    const withGapsOf = (gaps: [number, number][]): Project => ({ ...r.project!, tracks: r.project!.tracks.map((t) => (t.type === 'audio' ? { ...t, gaps } : t)) });
    expect(checkProject(withGapsOf([[1, 2], [9.5, 12]])).filter((p) => p.level === 'error')).toEqual([]);
    const wrong = checkProject(withGapsOf([[2, 1], [10.5, 11]])).filter((p) => p.level === 'error');
    expect(wrong.map((p) => p.at)).toEqual(['tracks[0].gaps[0]', 'tracks[0].gaps[1]']);
    expect(wrong[1]?.message).toContain('starts at 10.5 s, and the video is 10.00 s long');
    expect(parseProject({ ...r.project, tracks: [{ id: 'm', type: 'audio', material: 'audio-1', gaps: [[-1, 2]] }] }).project).toBeUndefined();
  });

  it('are resolved into the envelope of the sound, on top of what it gives way to', () => {
    const r = retarget({ measure, plan, musicBreaks: [STOP] });
    expect(resolve(r.project!, {}).audio).toEqual([{ id: 'sound', src: 'assets/music.mp3', start: 0, gain: 0, fadeOut: 1, duck: { spans: [], db: 18, ramp: 6, gaps: { spans: [[189, 210]], out: 2, in: 1 } } }]);
    // Under a voice: the lowering under its lines stays, the gap is added; a track with a fixed gain is silent in its gaps too.
    const voiced: Project = { ...r.project!, materials: [...r.project!.materials, { id: 'voice', kind: 'audio', file: 'assets/voice.m4a' }], tracks: [{ id: 'voice', type: 'audio', material: 'voice', role: 'voice', lines: [[30, 60]] }, ...r.project!.tracks] };
    expect(resolve(voiced, {}).audio.find((a) => a.id === 'sound')?.duck).toEqual({ spans: [[30, 60]], db: 18, ramp: 6, gaps: { spans: [[189, 210]], out: 2, in: 1 } });
    const fixed: Project = { ...r.project!, tracks: r.project!.tracks.map((t) => (t.type === 'audio' ? { ...t, gain: -6 } : t)) };
    expect(resolve(fixed, {}).audio[0]?.duck?.gaps?.spans).toEqual([[189, 210]]);
  });
});

describe('the gaps in the mix', () => {
  it('silence the sound through a gap, with a fade of about 80 ms before it and 40 ms after it', () => {
    const duck = withGaps(undefined, [[60, 75]], 30);
    expect(duck).toEqual({ spans: [], db: 18, ramp: 6, gaps: { spans: [[60, 75]], out: 2, in: 1 } });
    expect([57, 58, 59, 60, 70, 75, 76, 77].map((f) => gapDepthAt(duck?.gaps, f))).toEqual([0, 0, 0.5, 1, 1, 1, 0, 0]);
    expect([58, 59, 60, 76].map((f) => Math.round(duckAt(duck, f)))).toEqual([0, 6, GAP_DB, 0]);
    expect(withGaps(undefined, [], 30)).toBeUndefined();
    // At 60 frames a second the fades are 5 and 2 frames.
    expect(withGaps(undefined, [[120, 150]], 60)?.gaps).toEqual({ spans: [[120, 150]], out: 5, in: 2 });
    // The filter multiplies the level by 1 minus the gap's depth, beside a lowering under speech.
    expect(duckFilter(duck, 30)).toBe(",asetnsamples=n=64:p=0,volume=volume='(1-min(clip((t-1.933333)/0.066667,0,1),clip((2.533333-t)/0.033333,0,1)))':eval=frame");
    const both = withGaps(duckOf([[0, 30]], 30), [[60, 75]], 30);
    expect(duckFilter(both, 30)).toBe(",asetnsamples=n=64:p=0,volume=volume='pow(10,-18/20*min(clip((t--0.2)/0.2,0,1),clip((1.2-t)/0.2,0,1)))*(1-min(clip((t-1.933333)/0.066667,0,1),clip((2.533333-t)/0.033333,0,1)))':eval=frame");
    expect(duckFilter(duck, 30, 120, 2)).toBe('');
  });
});

const rt = await createDiskRuntime();
afterAll(async () => { await rt.cleanup(); });

describe('a fill whose bed follows the music breaks', () => {
  it('writes the gaps the music plan records, the template\'s reading without a plan, and none when the plan turns them off', async () => {
    const dir = rt.path.join(rt.dir, 'template');
    const sound = soundFileOf({ hasAudio: true, analysis: { status: 'skipped' } });
    await saveTemplate(rt, { measure, name: 'breaks', outDir: dir, sound: { ...sound, facts: { ...sound.facts, music: 'yes', musicBreaks: [STOP] } } });
    const fill = async (name: string, more: (project: string) => Promise<void> = async () => undefined): Promise<AudioTrack[]> => {
      const project = rt.path.join(rt.dir, name);
      await rt.fs.writeFile(rt.path.join(project, 'assets/music.mp3'), 'music');
      await more(project);
      const r = await fillTemplate(rt, { templateDir: dir, fill: { ...plan, shots: [{ color: '#101010' }, { color: '#f2f2f2' }] }, outDir: project });
      expect(r.problems.filter((p) => p.level === 'error')).toEqual([]);
      return audioOf(JSON.parse(await rt.fs.readText(rt.path.join(project, 'video.json'))) as Project);
    };
    expect((await fill('from-template'))[0]?.gaps).toEqual([[6.3, 7]]);
    expect((await fill('from-plan', (p) => writeMusicPlan(rt, p, { version: 1, music: 'own', breaks: [{ ...STOP, from: 2, to: 2.5 }] })))[0]?.gaps).toEqual([[2, 2.5]]);
    expect((await fill('off', (p) => writeMusicPlan(rt, p, { version: 1, music: 'own', breaksOff: true })))[0]).not.toHaveProperty('gaps');
  });

  it('keeps only the silences of a reference whose speech is confirmed: its dips are left out of the template', async () => {
    const dir = rt.path.join(rt.dir, 'narrated-template');
    const sound = soundFileOf({ hasAudio: true, analysis: { status: 'skipped' } });
    const dip: MusicBreak = { from: 2, to: 2.5, kind: 'dip', depthDb: 15 };
    const speech: SpeechFile = { format: SPEECH_FORMAT, version: 1, status: 'transcribed', fps: 30, seconds: { spoken: 6, video: 10 }, confirmed: true, kinds: ['narration'], phrases: [] };
    await saveTemplate(rt, { measure, name: 'narrated', outDir: dir, speech, sound: { ...sound, facts: { ...sound.facts, music: 'yes', musicBreaks: [dip, STOP] } } });
    const t = (await loadTemplate(rt, dir)).template;
    expect(t.sound).toMatchObject({ musicBreaks: [STOP], dipsUnderSpeech: 1 });
    const project = rt.path.join(rt.dir, 'narrated');
    await rt.fs.writeFile(rt.path.join(project, 'assets/music.mp3'), 'music');
    const r = await fillTemplate(rt, { templateDir: dir, fill: { ...plan, shots: [{ color: '#101010' }, { color: '#f2f2f2' }] }, outDir: project });
    expect(audioOf(r.project)[0]?.gaps).toEqual([[6.3, 7]]);
  });
});

describe.skipIf(!(await hasFfmpeg(rt)))('the gaps in a render (ffmpeg)', () => {
  it('make the bed silent through its gap and leave it at its level around it', async () => {
    const file = (name: string): string => rt.path.join(rt.dir, name);
    await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=6', '-ar', '48000', '-c:a', 'libmp3lame', file('tone.mp3')]);
    const frames = (await runFfmpegOk(rt, ['-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=black:s=32x32:r=30:d=4', '-c:v', 'png', '-f', 'image2pipe', 'pipe:1'])).stdout;
    // A gap from 2.0 to 2.5 s, and a line of speech from 0.5 to 1.0 s that lowers the bed as before.
    const duck = withGaps(duckOf([[15, 30]], 30), [[60, 75]], 30);
    await runFfmpegOk(rt, encodeArgs({ out: file('gapped.mp4'), fps: 30, from: 0, to: 120, image: 'png', crf: 30, audio: [{ id: 'music', src: file('tone.mp3'), start: 0, gain: 0, ...(duck ? { duck } : {}) }] }), frames);
    const pcm = (await runFfmpegOk(rt, ['-loglevel', 'error', '-i', file('gapped.mp4'), '-vn', '-ac', '1', '-ar', '8000', '-f', 's16le', 'pipe:1'])).stdout;
    const samples = new Int16Array(pcm.buffer, pcm.byteOffset, Math.floor(pcm.length / 2));
    const level = (from: number, to: number): number => {
      let sum = 0;
      for (let i = Math.round(from * 8000); i < Math.round(to * 8000); i++) sum += ((samples[i] ?? 0) / 32768) ** 2;
      return 10 * Math.log10(sum / Math.max(1, Math.round((to - from) * 8000)) + 1e-12);
    };
    const before = level(1.4, 1.9), gap = level(2.06, 2.44), after = level(2.6, 3.4), line = level(0.6, 0.9);
    expect(before - gap).toBeGreaterThan(40);
    expect(Math.abs(before - after)).toBeLessThan(1);
    expect(before - line).toBeCloseTo(18, 0);
    // On the fade out the level lies between the two.
    const fade = level(1.95, 1.985);
    expect(before - fade).toBeGreaterThan(2);
    expect(before - fade).toBeLessThan(30);
  }, 60_000);
});
