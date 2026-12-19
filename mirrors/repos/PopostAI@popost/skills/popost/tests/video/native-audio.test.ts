import { describe, expect, it } from 'vitest';
import { createTestRuntime, runCli } from '../../src/testing/memory';
import { sha256 } from '../../src/core/util';
import { assertSeparateAudio, generatedClip, nativeBeatFacts, nativeBeats, nativeOnly, recordNativeClips, uploadedMusic, uploadedSound } from '../../src/video/native-audio';
import { ownSound, writeMusicPlan } from '../../src/video/music/provenance';
import { clipSoundOf } from '../../src/video/generate/clip-sound';
import { nativeAudioRecords, speechOverlap } from '../../src/video/project/check-sound';
import { retarget } from '../../src/video/retarget/index';
import type { Measure } from '../../src/video/types';
import { resolve } from '../../src/video/timeline/resolve';
import { dialogueOf } from '../../src/video/template/speech-rules';
import { generatedNarrationProblems } from '../../src/video/template/fill';
import { hostedSpeech } from '../../src/video/voice/hosted';
import { musicPrice } from '../../src/video/music/hosted';
import { NOTHING } from '../../src/video/wallet';
import { ENV, fakePlatform, MALE, timedMp3 } from './hosted-fake';
import { spokenLinesOf } from '../../src/video/retarget/speak';
import type { TemplatePackage } from '../../src/video/template/types';
import type { Project } from '../../src/video/types';

const dir = '/work/p';
const plan = { shots: [{ footage: 'assets/ai.mp4' }, { footage: 'assets/filmed.mp4' }], captions: ['Native model words', 'Existing narration'] };
const beats = [{ start: 0, end: 30 }, { start: 30, end: 60 }];
const pkg = { template: { frames: 60, shots: [{ frames: 30 }, { frames: 30 }], captions: { beats } } } as TemplatePackage;
const project = (): Project => ({ version: 1, canvas: { width: 64, height: 64, fps: 30 }, materials: [
  { id: 'ai', kind: 'video', file: 'assets/ai.mp4' }, { id: 'filmed', kind: 'video', file: 'assets/filmed.mp4' }, { id: 'bed', kind: 'audio', file: 'assets/music.mp3' },
], segments: [{ id: 'first', frames: 30, base: { material: 'ai' } }, { id: 'second', frames: 30, base: { material: 'filmed' } }], tracks: [{ id: 'music', type: 'audio', material: 'bed', role: 'music', during: { segment: 'second', from: 0, to: 30 } }] });
const facts = { width: 64, height: 64, fps: 30, frames: 60, hasAudio: true };

describe('native AI audio ownership', () => {
  it('records pending generation intent and blocks standalone services before media exists', async () => {
    const rt = createTestRuntime();
    await assertSeparateAudio(rt, dir);
    await recordNativeClips(rt, dir, ['assets/ai.mp4', 'assets/photo.png']);
    expect(await generatedClip(rt, dir, 'assets/ai.mp4')).toBe(true);
    expect(await generatedClip(rt, dir, 'assets/filmed.mp4')).toBe(false);
    await expect(assertSeparateAudio(rt, dir)).rejects.toThrow('Do not call TTS');
    await expect(assertSeparateAudio(rt, dir, 'music')).rejects.toThrow('standalone music');
  });

  it('refuses the actual hosted TTS and music entry points before any network request', async () => {
    let calls = 0;
    const base = createTestRuntime({ fetch: async () => { calls++; throw new Error('Unexpected service call'); } });
    const rt = { ...base, project: { dir, kind: 'video' as const } };
    await recordNativeClips(rt, dir, ['assets/ai.mp4']);
    const compiled = project();
    compiled.segments = compiled.segments.slice(0, 1);
    await rt.fs.writeFile(dir + '/video.json', JSON.stringify(compiled));
    expect(await nativeOnly(rt, dir)).toBe(true);
    await expect(hostedSpeech(rt, { ...MALE, defaultFor: 'male' }, 'Exact words', dir + '/assets/voice.wav', NOTHING())).rejects.toThrow('Do not call TTS');
    await expect(musicPrice(rt, { prompt: 'Upbeat instrumental', seconds: 30, vocals: false, out: dir + '/assets/music.mp3' })).rejects.toThrow('standalone music');
    expect(calls).toBe(0);
  });

  it('ignores a text narration override and still lets ordinary footage use TTS', async () => {
    const rt = createTestRuntime();
    const fill = { shots: [plan.shots[0]!], captions: [plan.captions[0]!] };
    expect(await generatedNarrationProblems(rt, fill, dir, { speak: true })).toEqual([]);
    await recordNativeClips(rt, dir, ['assets/ai.mp4']);
    expect(await generatedNarrationProblems(rt, fill, dir, { speak: true, voiceAsked: 'Please narrate this' })).toMatchObject([{ at: 'speak', level: 'error' }]);
  });

  it('filters only AI beats from mixed-project TTS: a beat belongs to the AI clip when most of it lies there', async () => {
    const rt = createTestRuntime();
    await recordNativeClips(rt, dir, ['assets/ai.mp4']);
    // 20-35 lies mostly in the AI shot; 25-35 and 28-60 only touch it at the cut and stay with the narration.
    expect(await nativeBeats(rt, dir, plan, [0, 30], 60, [...beats, { start: 20, end: 35 }, { start: 25, end: 35 }, { start: 28, end: 60 }])).toEqual([0, 2]);
    const skipped = await dialogueOf(rt, pkg, plan, dir, 'Please narrate everything');
    expect(spokenLinesOf(plan, skipped)).toEqual(['', 'Existing narration']);
    expect(await generatedNarrationProblems(rt, plan, dir, { speak: true }, pkg)).toEqual([]);
    await rt.fs.writeFile(dir + '/video.json', JSON.stringify(project()));
    expect(await nativeOnly(rt, dir)).toBe(false);
    await assertSeparateAudio(rt, dir);
  });

  it('a clip whose receipt names its beats owns those beats only: the lines beside them are narrated', async () => {
    const rt = createTestRuntime();
    // Shot 1 is an AI clip that says beat 0; shot 2 is a scene with an AI picture-in-picture that says beat 2 only.
    const fill = { shots: [{ footage: 'assets/host.mp4' }, { footage: 'assets/scene.mp4', items: [{ video: 'assets/pip.mp4' }] }], captions: ['Said by the host', 'Before the inset speaks', 'Said by the inset', 'After the inset'] };
    const four = [{ start: 0, end: 25 }, { start: 25, end: 50 }, { start: 50, end: 70 }, { start: 70, end: 90 }];
    await rt.fs.writeFile(dir + '/assets/host.mp4.speech.json', JSON.stringify({ version: 1, mode: 'native', lines: [{ speaker: 'host', text: 'Said by the host', beat: 0 }] }));
    await rt.fs.writeFile(dir + '/assets/pip.mp4.speech.json', JSON.stringify({ version: 1, mode: 'native', lines: [{ speaker: 'host', text: 'Said by the inset', beat: 2 }] }));
    expect(await nativeBeatFacts(rt, dir, fill as never, [0, 30], 90, four)).toEqual({ native: [0, 2], silent: [] });
    expect(spokenLinesOf(fill as never, await nativeBeats(rt, dir, fill as never, [0, 30], 90, four))).toEqual(['', 'Before the inset speaks', '', 'After the inset']);
    // A line without a beat: the receipt no longer tells what the clip says, so its shot's beats stay with the clip.
    await rt.fs.writeFile(dir + '/assets/pip.mp4.speech.json', JSON.stringify({ version: 1, mode: 'native', lines: [{ speaker: 'host', text: 'Said by the inset' }] }));
    expect((await nativeBeatFacts(rt, dir, fill as never, [0, 30], 90, four)).native).toEqual([0, 1, 2, 3]);
  });

  it('warns of a caption over an AI clip made without speech: it is shown and nobody says it', async () => {
    const rt = createTestRuntime();
    await recordNativeClips(rt, dir, ['assets/ai.mp4']);
    await rt.fs.writeFile(dir + '/assets/ai.mp4', 'clip');
    expect(await nativeBeatFacts(rt, dir, plan, [0, 30], 60, beats)).toEqual({ native: [0], silent: [0] });
    expect(await generatedNarrationProblems(rt, plan, dir, { speak: true }, pkg)).toMatchObject([{ level: 'warning', at: 'captions[0]' }]);
    await rt.fs.writeFile(dir + '/assets/ai.mp4.speech.json', JSON.stringify({ version: 1, mode: 'native', speaker: 'host', text: 'Native model words' }));
    expect(await generatedNarrationProblems(rt, plan, dir, { speak: true }, pkg)).toEqual([]);
  });

  it('does not let a stale generated/reference plan turn off native clip music', async () => {
    const rt = createTestRuntime();
    for (const music of ['generated', 'reference', 'own'] as const) {
      await writeMusicPlan(rt, dir, { version: 1, music });
      const sound = await clipSoundOf(rt, dir, { strict: false, clips: true });
      expect(sound.tailOf({ file: 'assets/ai.mp4' }, 'speech')).toContain('Generate the speech, narration, music');
      expect(sound.tailOf({ file: 'assets/ai.mp4' }, 'speech')).not.toContain('supplied separately');
    }
  });

  it('accepts actual uploaded music, preserves native speech, and rejects a changed upload', async () => {
    const rt = createTestRuntime();
    await rt.fs.writeFile('/work/upload.mp3', 'user music');
    await ownSound(rt, { file: '/work/upload.mp3', out: dir + '/assets/nested/music.mp3', given: 'Use my uploaded music' });
    expect(await uploadedMusic(rt, dir)).toBe(true);
    const sound = await clipSoundOf(rt, dir, { strict: false, clips: true });
    const tail = sound.tailOf({ file: 'assets/ai.mp4' }, 'speech');
    expect(tail).toContain('Keep the requested speaker clear');
    expect(tail).toContain('supplied separately');
    await rt.fs.writeFile(dir + '/assets/nested/music.mp3', 'different bytes');
    expect(await uploadedMusic(rt, dir)).toBe(false);
  });

  it('never treats service-generated speech relabeled as an upload as a user music exception', async () => {
    const rt = createTestRuntime();
    const file = dir + '/assets/fake.mp3';
    await rt.fs.writeFile(file, 'tts');
    await rt.fs.writeFile(file + '.sound.json', JSON.stringify({ source: 'user', given: 'music', audioSha256: sha256('tts') }));
    await rt.fs.writeFile(file + '.voice.json', '{}');
    expect(await uploadedSound(rt, file)).toBe(false);
    await rt.fs.rm(file + '.voice.json');
    await rt.fs.writeFile(file + '.music.json', '{}');
    await ownSound(rt, { file, out: dir + '/assets/copied.mp3', given: 'Reused track' });
    expect(await uploadedSound(rt, dir + '/assets/copied.mp3')).toBe(false);
  });

  it('keeps native-only music planning local and refuses standalone generated music', async () => {
    const rt = createTestRuntime();
    await recordNativeClips(rt, dir, ['assets/ai.mp4']);
    expect((await runCli(rt, ['video', 'music', 'plan', '--project', dir])).code).toBe(0);
    expect(rt.json()).toMatchObject({ plan: { music: 'none', clipMusic: [{ basis: 'model-native' }] } });
    expect((await runCli(rt, ['video', 'music', 'plan', '--project', dir, '--music', 'generated'])).code).toBe(2);
    expect(String(rt.json().error)).toContain('only when the user asks for it themselves');
  });

  it('gives AI clips a generated track only when the user asked for it: planned, priced, made, filled and checked', async () => {
    const platform = fakePlatform({ balance: 500, music: timedMp3(30) });
    const rt = createTestRuntime({ env: ENV, fetchHandler: platform.handler });
    await recordNativeClips(rt, dir, ['assets/ai.mp4']);
    const plan = (...more: string[]) => runCli(rt, ['video', 'music', 'plan', '--project', dir, ...more]);
    const file = dir + '/assets/music.mp3';
    const make = () => runCli(rt, ['video', 'music', 'make', '--project', dir, '--prompt', 'Upbeat instrumental', '--seconds', '30', '--out', file, '--confirm', '--max-credits', '60', '--agreed', 'yes, go ahead']);
    expect((await plan()).code).toBe(0);
    expect((await make()).code).not.toBe(0);
    expect(platform.sent.filter((s) => s.path.startsWith('/music'))).toEqual([]);

    expect((await plan('--music', 'generated', '--style', 'upbeat', '--asked', 'use an AI music model for the soundtrack')).code).toBe(0);
    expect(rt.json()).toMatchObject({ plan: { music: 'generated', style: 'upbeat', asked: 'use an AI music model for the soundtrack' }, show: [expect.stringContaining('about 54 credits')], note: expect.stringContaining('already made with music of its own') });
    expect((rt.json().plan as Record<string, unknown>).clipMusic).toBeUndefined();
    // The routine step of a video of AI clips keeps the request.
    expect((await plan('--native-clips')).code).toBe(0);
    expect(rt.json()).toMatchObject({ plan: { music: 'generated' } });
    const sound = await clipSoundOf(rt, dir, { strict: false, clips: true });
    expect(sound.tailOf({ file: 'assets/ai.mp4' }, 'speech')).toContain('supplied separately');
    expect(sound.notes.join(' ')).toContain('The generated music the user asked for');
    // Speech stays the clips' own.
    await expect(assertSeparateAudio(rt, dir)).rejects.toThrow('Do not call TTS');

    expect((await make()).code, JSON.stringify(rt.json())).toBe(0);
    const p = project();
    const t = p.tracks[0]!;
    if (t.type !== 'audio') throw new Error('fixture');
    t.during = undefined;
    const fill = { shots: [{ footage: 'assets/ai.mp4', in: 0 }], sound: 'assets/music.mp3' };
    const problems = async () => [...await nativeAudioRecords(rt, dir, p, resolve(p, { ai: facts, filmed: facts })), ...await generatedNarrationProblems(rt, fill, dir, {})].map((x) => x.at);
    expect(await problems()).toEqual([]);
    const bytes = await rt.fs.readFile(file);
    await rt.fs.writeFile(file, 'another track');
    expect(await problems()).toEqual(['tracks.music', 'sound']);
    await rt.fs.writeFile(file, bytes);
    // Taking the request back makes the clips' own music the soundtrack again.
    expect((await plan('--music', 'none')).code).toBe(0);
    expect(rt.json()).toMatchObject({ plan: { music: 'none', clipMusic: [{ basis: 'model-native' }] } });
    expect(await problems()).toEqual(['tracks.music', 'sound']);
  });

  it('keeps the clips\' own music when the generator is not available', async () => {
    const platform = fakePlatform({ balance: 500, musicOff: true });
    const rt = createTestRuntime({ env: ENV, fetchHandler: platform.handler });
    await recordNativeClips(rt, dir, ['assets/ai.mp4']);
    expect((await runCli(rt, ['video', 'music', 'plan', '--project', dir, '--music', 'generated', '--asked', 'generate the music'])).code).toBe(0);
    expect(rt.json()).toMatchObject({ plan: { music: 'none', unavailable: expect.stringContaining('not available'), clipMusic: [{ basis: 'model-native' }] } });
    expect((await clipSoundOf(rt, dir, { strict: false, clips: true })).tailOf({ file: 'assets/ai.mp4' }, 'speech')).toContain('Generate the speech, narration, music');
  });

  it('checks actual overlap so independent audio remains valid on non-AI spans', async () => {
    const rt = createTestRuntime();
    await recordNativeClips(rt, dir, ['assets/ai.mp4']);
    await rt.fs.writeFile(dir + '/assets/music.mp3', 'music');
    const p = project();
    expect(await nativeAudioRecords(rt, dir, p, resolve(p, { ai: facts, filmed: facts }))).toEqual([]);
    const t = p.tracks[0]!;
    if (t.type !== 'audio') throw new Error('fixture');
    t.during = undefined;
    expect(await nativeAudioRecords(rt, dir, p, resolve(p, { ai: facts, filmed: facts }))).toMatchObject([{ level: 'error', at: 'tracks.music' }]);
    t.gaps = [[0, 1]];
    expect(await nativeAudioRecords(rt, dir, p, resolve(p, { ai: facts, filmed: facts }))).toEqual([]);
    t.gaps = [];
    await ownSound(rt, { file: dir + '/assets/music.mp3', out: dir + '/assets/music.mp3', given: 'Use my uploaded background music' });
    expect(await nativeAudioRecords(rt, dir, p, resolve(p, { ai: facts, filmed: facts }))).toEqual([]);
  });

  it('keeps cross-boundary narration beats and partial-shot AI PiP items free of speech overlap', async () => {
    const rt = createTestRuntime();
    await recordNativeClips(rt, dir, ['assets/ai-host.mp4', 'assets/ai-pip.mp4']);
    const measure: Measure = {
      version: 1,
      source: { width: 1280, height: 720, fps: 30, frames: 360, duration: 12, hasAudio: true },
      boundaries: [
        { frame: 90, start: 90, end: 90, kind: 'cut', confidence: 1 },
        { frame: 180, start: 180, end: 180, kind: 'cut', confidence: 1 },
        { frame: 240, start: 240, end: 240, kind: 'cut', confidence: 1 },
      ],
      shots: [
        { index: 0, start: 0, end: 90, camera: { kind: 'static', zoomPerS: 0, panPerS: [0, 0], confidence: 1 }, background: '#111111', palette: [{ hex: '#111111', share: 1 }], events: [] },
        { index: 1, start: 90, end: 180, camera: { kind: 'static', zoomPerS: 0, panPerS: [0, 0], confidence: 1 }, background: '#111111', palette: [{ hex: '#111111', share: 1 }], events: [] },
        { index: 2, start: 180, end: 240, camera: { kind: 'static', zoomPerS: 0, panPerS: [0, 0], confidence: 1 }, background: '#222222', palette: [{ hex: '#222222', share: 1 }], events: [] },
        { index: 3, start: 240, end: 360, camera: { kind: 'static', zoomPerS: 0, panPerS: [0, 0], confidence: 1 }, background: '#333333', palette: [{ hex: '#333333', share: 1 }], events: [] },
      ],
      rhythm: { step: 1, change: [] },
      signature: { every: 1, width: 8, height: 8, count: 0, data: '' },
    };
    const crossBeats = [
      // Crosses cut 90 into AI shot 2 by 15 frames
      { start: 60, end: 105, shown: true },
      // Said by AI shot 2
      { start: 105, end: 170, shown: true },
      // Starts 5 frames before AI shot 2 ends at 180
      { start: 175, end: 230, shown: true },
      // Precedes AI PiP inside shot 4 (span [0.25, 0.85] -> ref 270..342) and runs 4f over 270
      { start: 245, end: 274, shown: true },
      // Said by AI PiP
      { start: 275, end: 310, shown: true },
      // Follows AI PiP inside shot 4 while PiP span runs to 342
      { start: 320, end: 355, shown: true },
    ];
    const fill = {
      shots: [
        { color: '#111111' },
        { footage: 'assets/ai-host.mp4', in: 0 },
        { color: '#222222' },
        { color: '#333333', items: [{ video: 'assets/ai-pip.mp4', box: [0.05, 0.6, 0.2, 0.3] as [number, number, number, number], span: [0.25, 0.85] as [number, number], in: 0, audio: 0 }] },
      ],
      captions: ['Lead into AI', 'AI host line', 'Trail after AI', 'Before PiP', 'AI PiP line', 'After PiP'],
      sound: 'assets/voice.m4a',
    };
    const r = retarget({
      measure,
      fps: 30,
      beats: crossBeats,
      plan: fill,
      dialogue: [1, 4],
      spoken: { frames: [50, 0, 45, 30, 0, 35] },
      wordsFile: 'assets/voice.words.json',
      nativeClips: ['assets/ai-host.mp4', 'assets/ai-pip.mp4'],
      footage: {
        'assets/ai-host.mp4': { fps: 24, frames: 96 },
        'assets/ai-pip.mp4': { fps: 24, frames: 72 },
      },
      clipSpeech: {
        'assets/ai-host.mp4': { spans: [[0.05, 3.0]], heard: true, beats: { 1: { at: 0.05, to: 3.0 } } },
        'assets/ai-pip.mp4': { spans: [[0.1, 2.6]], heard: true, beats: { 4: { at: 0.1, to: 2.6 } } },
      },
    });
    expect(r.project).toBeDefined();
    const p = r.project!;
    const resolved = resolve(p, {
      'video-1': { ...facts, fps: 24, frames: 96, speech: [[0.05, 3.0]], speechObserved: true },
      'video-2': { ...facts, fps: 24, frames: 72, speech: [[0.1, 2.6]], speechObserved: true },
    });
    expect(speechOverlap(resolved)).toEqual([]);
    expect(await nativeAudioRecords(rt, dir, p, resolved)).toEqual([]);
  });

  it('flags beats of a named AI clip explicitly muted with audio:false and no bed', async () => {
    const rt = createTestRuntime();
    await rt.fs.writeFile(dir + '/assets/muted.mp4.speech.json', JSON.stringify({ version: 1, mode: 'native', lines: [{ speaker: 'host', text: 'Muted line', beat: 0 }] }));
    const mutedPlan = { shots: [{ footage: 'assets/muted.mp4', audio: false as const }, { footage: 'assets/filmed.mp4' }], captions: ['Muted line', 'Narration'] };
    expect(await nativeBeatFacts(rt, dir, mutedPlan as never, [0, 30], 60, beats)).toEqual({ native: [0], silent: [0] });
  });
});
