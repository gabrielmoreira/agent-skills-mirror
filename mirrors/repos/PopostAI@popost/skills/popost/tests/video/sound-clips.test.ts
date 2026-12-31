/**
 * The sound of generated clips (references/video-sound.md): a silent clip asked for without a sound track only on a
 * model that can (audioOptional), reference sounds held to the model's limits, one voice sample per character (popost
 * video voice sample), the speech check of what a clip really said (popost video speech-check, paid as describe pays
 * its transcription), captions that follow the measured lines, and a generated track cut to the video's length. The
 * platform is the in-memory fake; the parts that cut or render sound need ffmpeg.
 */
import { afterAll, describe, expect, it } from 'vitest';
import { sha256 } from '../../src/core/util';
import { createDiskRuntime } from '../../src/testing/disk';
import { runCli } from '../../src/testing/memory';
import { makeMaterials, type Generator, type GenerateRequest } from '../../src/video/generate/index';
import { completeCast } from '../../src/video/generate/cast';
import { hasFfmpeg, runFfmpegOk } from '../../src/video/media/ffmpeg';
import { audioSeconds } from '../../src/video/voice/index';
import { speechSpans } from '../../src/video/media/footage';
import { fitTrack } from '../../src/video/music/hosted';
import { retarget } from '../../src/video/retarget/index';
import { lineTimes, matchSpeech, MATCH_FLOOR, speechMatchProblems, spokenSpans } from '../../src/video/sound/speech-check';
import { heardShifts } from '../../src/video/template/speech-rules';
import { OBSERVED_SPEECH, readObservedSpeech } from '../../src/video/replication/speech-observed';
import type { Measure } from '../../src/video/types';
import { readVoices, registerVoice } from '../../src/video/voice/profile';
import { sampleSecondsFor, sampleStart, VOICE_NAMED } from '../../src/video/voice/sample';
import { VOICE_LATE, voicesOwed } from '../../src/video/generate/voice-clips';
import { cli, err, ok, type Json } from '../image-helpers';
import { ENV, fakePlatform, wav } from './hosted-fake';
import { scene } from './video-api-fake';

const disk = await createDiskRuntime();
afterAll(() => disk.cleanup());
const ffmpeg = await hasFfmpeg(disk);

describe('a silent clip on the platform', () => {
  const models = (more: Json) => ok({ models: [{ id: 'video-a', label: 'Video A', resolutions: ['480p'], seconds: { min: 4, max: 15 }, aspectRatios: ['16:9'], maxReferenceImages: 4, credits: { '480p': 5 }, ...more }], default: 'video-a' });

  it('is asked for without a sound track only on a model whose audioOptional is true, and the key says so', async () => {
    const keyOf = async (audioOptional: boolean, audio?: false): Promise<{ quoted: Json; key: string }> => {
      const { rt, stub } = await scene({ POPOST_GEN_MAX_CREDITS: '100' });
      stub.set('GET', '/videos/models', () => models({ audioOptional }));
      await rt.fs.writeFile('/work/req.json', JSON.stringify({ prompt: 'a quiet street', seconds: 5, ...(audio === false ? { audio } : {}) }));
      const r = await cli(rt, 'video', 'generate', 'video', '/work/req.json', '/work/out.mp4');
      expect(r.code).toBe(0);
      return { quoted: stub.calls('POST', '/videos/quote')[0]?.json as Json, key: String(r.data.key) };
    };
    const optional = await keyOf(true, false), always = await keyOf(false, false), plain = await keyOf(true);
    expect(optional.quoted).toMatchObject({ generateAudio: false });
    expect(always.quoted.generateAudio).toBeUndefined();
    expect(plain.quoted.generateAudio).toBeUndefined();
    // A model that always makes a sound track is asked as usual: the same key as a request that never said "audio".
    expect(always.key).toBe(plain.key);
    expect(optional.key).not.toBe(plain.key);
  });

  it('refuses reference sounds the model does not take before anything is uploaded or priced', async () => {
    const { rt, stub } = await scene({ POPOST_GEN_MAX_CREDITS: '100' });
    stub.set('GET', '/videos/models', () => models({ maxReferenceAudios: 0 }));
    await rt.fs.writeFile('/work/voice.wav', wav({ seconds: 3 }));
    await rt.fs.writeFile('/work/req.json', JSON.stringify({ prompt: 'a host speaks', seconds: 5, audios: ['/work/voice.wav'] }));
    const r = await cli(rt, 'video', 'generate', 'video', '/work/req.json', '/work/out.mp4');
    expect(r.code).toBe(2);
    expect(r.stderr).toContain('takes no reference sounds');
    // The model is the user's choice, and the voice sample is not dropped without them.
    expect(r.stderr).toMatch(/Ask the user whether to use a model that takes them .*set POPOST_VIDEO_MODEL only to a model the user names.*do not leave it out on your own/);
    expect(stub.calls('POST', '/videos/uploads')).toEqual([]);
    expect(stub.calls('POST', '/videos/quote')).toEqual([]);
    // A list that cannot be read is no reason to refuse: the platform checks then.
    stub.set('GET', '/videos/models', () => err(500, 'INTERNAL', 'down'));
    expect((await cli(rt, 'video', 'generate', 'video', '/work/req.json', '/work/out.mp4')).code).toBe(0);
  });
});

describe('the voice sample', () => {
  it('is cut from the cleanest run of speech, an equal share of the reference sounds for each speaker', () => {
    expect(sampleStart([[2, 3]], 8, 10)).toEqual({ at: 3, seconds: 5 });
    expect(sampleStart([[2, 2.2]], 8, 10)).toEqual({ at: 0, seconds: 8 });
    expect(sampleStart([], 30, 10)).toEqual({ at: 0, seconds: 10 });
    expect([1, 2, 3, 10].map((n) => sampleSecondsFor(n))).toEqual([10, 7, 5, 2]);
  });

  it.skipIf(!ffmpeg)('popost video voice sample cuts it from the registered voice, a recording of the user\'s or a clip, and goes to every speaking clip', async () => {
    const dir = disk.path.join(disk.dir, 'voiced');
    await disk.fs.mkdir(dir);
    const tone = async (name: string, seconds: number, video = false): Promise<string> => {
      const out = disk.path.join(dir, name);
      await runFfmpegOk(disk, ['-y', '-loglevel', 'error', ...(video ? ['-f', 'lavfi', '-i', 'color=c=gray:s=64x36:r=30:d=' + seconds] : []), '-f', 'lavfi', '-i', 'sine=frequency=330:duration=' + seconds, ...(video ? ['-shortest', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac'] : []), out]);
      return out;
    };
    await registerVoice(disk, dir, 'host', await tone('host.wav', 12), 'audio-first');
    const sample = (...more: string[]) => runCli(disk, ['video', 'voice', 'sample', dir, '--speaker', 'host', ...more]);
    expect((await sample()).code).toBe(0);
    expect(disk.json()).toMatchObject({ ok: true, sample: 'assets/voices/host.sample.wav', from: 'reference', at: 0, seconds: 10 });
    expect((await sample('--from', await tone('mine.wav', 8), '--start', '1', '--end', '4.5')).code).toBe(0);
    expect(disk.json()).toMatchObject({ from: 'file', source: 'mine.wav', at: 1, seconds: 3.5 });
    expect(await audioSeconds(disk, disk.path.join(dir, 'assets/voices/host.sample.wav'))).toBeCloseTo(3.5, 1);
    expect((await sample('--from', await tone('take.mp4', 4, true))).code).toBe(0);
    expect(disk.json()).toMatchObject({ from: 'clip', source: 'take.mp4' });
    expect((await sample('--from', disk.path.join(dir, 'mine.wav'), '--start', '0', '--end', '12')).code).toBe(2);
    expect(String(disk.json().error)).toContain('2 to 10 s');
    expect((await runCli(disk, ['video', 'voice', 'sample', dir, '--speaker', 'nobody'])).code).toBe(2);
    // The sample on record goes with every speaking clip of the speaker, whatever way the voice was registered.
    const asked: GenerateRequest[] = [];
    const generator: Generator = { make: async (_k, r, out) => { asked.push(r); await runFfmpegOk(disk, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=gray:s=64x36:r=30:d=2', '-f', 'lavfi', '-i', 'sine=frequency=300:duration=2', '-shortest', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', out]); return {}; } };
    await disk.fs.writeFile(disk.path.join(dir, 'cast.json'), JSON.stringify({ version: 1, roles: [{ id: 'host', description: 'A fictional presenter' }] }));
    const made = await makeMaterials(disk, { dir, generator, requests: [{ file: 'assets/talk.mp4', prompt: 'A presenter at a desk', seconds: 4, cast: ['host'], speech: { mode: 'native', speaker: 'host', text: 'Hello there.' } }] });
    expect(made.problems).toEqual([]);
    expect(asked[0]?.audios).toEqual([disk.path.join(dir, 'assets/voices/host.sample.wav')]);
    expect(asked[0]?.prompt).toContain('The voice of host is @audio1');
  }, 90_000);

  it.skipIf(!ffmpeg)('is owed before any clip is made by a speaker of several clips, and a designed voice goes to every clip of theirs, the first included', async () => {
    const dir = disk.path.join(disk.dir, 'voice-first');
    await disk.fs.mkdir(dir);
    await disk.fs.writeFile(disk.path.join(dir, 'cast.json'), JSON.stringify({ version: 1, roles: [{ id: 'host', description: 'A fictional presenter' }, { id: 'guest', description: 'A fictional guest' }] }));
    await runFfmpegOk(disk, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=gray:s=64x64', '-frames:v', '1', disk.path.join(dir, 'host.png')]);
    await completeCast(disk, dir, 'host', disk.path.join(dir, 'host.png'), 'test-image-tool');
    await completeCast(disk, dir, 'guest', disk.path.join(dir, 'host.png'), 'test-image-tool');
    const asked = new Map<string, GenerateRequest>();
    const generator: Generator = { make: async (_k, r, out, env) => {
      asked.set(String(env?.POPOST_GEN_FILE), r);
      await runFfmpegOk(disk, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=gray:s=64x36:r=30:d=4', '-f', 'lavfi', '-i', 'sine=frequency=300:duration=4', '-shortest', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', out]);
      return {};
    } };
    const APART = { apart: 'voice test: look and place are not under test' };
    const talk = (file: string) => ({ file, prompt: 'Two people at a desk', seconds: 4, cast: ['host', 'guest'], sitting: APART, speech: { mode: 'native' as const, language: 'en-US', pace: 0.5, paceAsked: 'voice test: take your time', lines: [{ speaker: 'host', text: 'Hello there.' }, { speaker: 'guest', text: 'Glad to be here.' }] } });
    // The guest speaks alone in the last clip only after two clips with the host: no clip gives anybody a voice.
    const requests = [talk('assets/a.mp4'), { file: 'assets/street.mp4', prompt: 'A quiet street', seconds: 4 }, talk('assets/b.mp4'), { file: 'assets/c.mp4', prompt: 'The guest alone', seconds: 4, cast: ['guest'], sitting: APART, speech: { mode: 'native' as const, speaker: 'guest', text: 'See you soon.', pace: 0.5, paceAsked: 'voice test: take your time' } }];
    // Nobody has a voice: the list is refused before anything is made, the clip without speech included.
    const owed = await makeMaterials(disk, { dir, generator, requests, anchor: false });
    expect(owed.problems.map((p) => [p.level, p.at])).toEqual([['error', 'speech']]);
    expect(owed.problems[0]?.message).toMatch(/host speaks in 2 AI clips \(assets\/a\.mp4, assets\/b\.mp4\); guest speaks in 3 AI clips .*none of them has a voice yet.*popost video voice design .*--describe.*--line.*Nothing was made or charged/);
    expect(asked.size).toBe(0);
    // One of the two is not enough.
    const sample = async (id: string, hz: number): Promise<void> => {
      const wav = disk.path.join(disk.dir, id + '-designed.wav');
      await runFfmpegOk(disk, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=' + hz + ':duration=6', wav]);
      await registerVoice(disk, dir, id, wav, 'native-reference', undefined, 'designed', undefined, { description: 'A calm fictional voice', line: 'A line of about five seconds, said calmly.' });
    };
    await sample('host', 200);
    expect((await makeMaterials(disk, { dir, generator, requests, anchor: false })).problems[0]?.message).toMatch(/^guest speaks in 3 AI clips .*, and has no voice yet/);
    await sample('guest', 400);
    // Each speaker's own sample, in the order they speak, in every clip of theirs: no clip waits for another.
    const made = await makeMaterials(disk, { dir, generator, requests, anchor: false });
    expect(made.problems.filter((p) => p.level === 'error')).toEqual([]);
    expect(made.materials.filter((m) => m.queued || m.waitsFor)).toEqual([]);
    const voice = (id: string) => disk.path.join(dir, 'assets/voices/' + id + '.sample.wav');
    for (const file of ['assets/a.mp4', 'assets/b.mp4']) {
      expect(asked.get(file)?.audios).toEqual([voice('host'), voice('guest')]);
      expect(asked.get(file)?.prompt.startsWith(VOICE_NAMED(['host', 'guest'], 1).trim())).toBe(true);
      expect(asked.get(file)?.prompt).toContain('@image1 (host) speaks with @audio1');
      expect(asked.get(file)?.prompt).toContain('@image2 (guest) speaks with @audio2');
    }
    expect(asked.get('assets/c.mp4')?.audios).toEqual([disk.path.join(dir, 'assets/voices/guest.sample.wav')]);
    expect(asked.get('assets/c.mp4')?.prompt).toContain('The voice of guest is @audio1');
    expect(asked.get('assets/street.mp4')?.audios).toBeUndefined();
    expect((await readVoices(disk, dir)).speakers).toMatchObject([{ id: 'host', origin: 'designed', designed: { line: 'A line of about five seconds, said calmly.' } }, { id: 'guest', origin: 'designed' }]);
    // A second run makes nothing again: the clips keep the signature they were made with.
    const again = await makeMaterials(disk, { dir, generator, requests, anchor: false });
    expect(again.materials.filter((m) => m.error || m.made)).toEqual([]);
  }, 90_000);

  it('leaves a speaker whose clips were partly made before they had a voice as they are, and says so', () => {
    const says = (file: string, speaker: string) => ({ file, speech: { mode: 'native' as const, speaker, text: 'Hello.' } });
    const list = [says('a.mp4', 'host'), says('b.mp4', 'host'), says('c.mp4', 'guest'), { file: 'street.mp4' }];
    const carries = () => true;
    expect(voicesOwed(list, new Set(), carries)).toEqual({ owed: [{ speaker: 'host', clips: ['a.mp4', 'b.mp4'] }], late: [] });
    // A voice of their own, one speaking clip only, or clips that cannot take a reference sound: nothing is owed.
    expect(voicesOwed(list, new Set(['host']), carries).owed).toEqual([]);
    expect(voicesOwed(list, new Set(), () => false).owed).toEqual([]);
    // One clip is there already: a voice set now is not the one heard in it.
    const late = voicesOwed(list, new Set(), carries, new Set(['a.mp4']));
    expect(late).toEqual({ owed: [], late: [{ speaker: 'host', clips: ['a.mp4'] }] });
    expect(VOICE_LATE(late.late)[0]).toMatch(/host has no voice of their own and a\.mp4 is made already.*only on the user's word/);
    expect(voicesOwed(list, new Set(), carries, new Set(['a.mp4', 'b.mp4']))).toEqual({ owed: [], late: [] });
  });
});

describe('the speech check', () => {
  it('holds the heard words against the script, in order, and gives each line its measured time', () => {
    expect(matchSpeech('I use it every single day.', 'i use it every day')).toEqual({ script: 6, heard: 5, matched: 5, share: 0.83, missing: ['single'], extra: [] });
    expect(matchSpeech('我每天都用', '我每天用').matched).toBe(4);
    expect(matchSpeech('', 'anything').share).toBe(1);
    const words = [{ text: 'I', start: 0.6, end: 0.7 }, { text: 'use', start: 0.7, end: 0.9 }, { text: 'it', start: 0.9, end: 1 }, { text: 'Really', start: 2, end: 2.3 }, { text: 'every', start: 2.3, end: 2.6 }, { text: 'day', start: 2.6, end: 2.9 }];
    expect(lineTimes(['I use it.', 'Really every day.', 'Never said.'], words)).toEqual([{ at: 0.6, to: 1 }, { at: 2, to: 2.9 }, null]);
    expect(spokenSpans(words)).toEqual([[0.6, 1], [2, 2.9]]);
    expect(MATCH_FLOOR).toBe(0.8);
    expect(speechMatchProblems('assets/a.mp4', matchSpeech('one two three four five', 'one two three four five'))).toEqual([]);
    expect(speechMatchProblems('assets/a.mp4', matchSpeech('one two three four five', 'one two three four'))).toMatchObject([{ level: 'warning' }]);
    expect(speechMatchProblems('assets/a.mp4', matchSpeech('one two three four five', 'one two'))).toMatchObject([{ level: 'warning', message: expect.stringContaining('speech-not-as-written') }]);
  });

  it('tells a word said twice from a word said as another, and both from a word left out', () => {
    // A real clip: the script's "背景音乐" said as "配乐", and "音效" said twice.
    const m = matchSpeech('最后字幕、音效、背景音乐一条龙配齐', '最后字幕、音效、音效、配乐一条龙配齐');
    expect(m).toMatchObject({ script: 15, heard: 15, matched: 13, repeated: ['音效'], said: [{ script: '背景音', heard: '配' }], missing: [], extra: [] });
    expect(speechMatchProblems('assets/a.mp4', m)[0]?.message).toContain('said twice: 音效; said differently: 背景音 → 配');
    // A substitution is not counted again as a word missing and a word besides; a word the script says twice is no repetition.
    expect(matchSpeech('我让它开口', '我让他开口')).toMatchObject({ matched: 4, said: [{ script: '它', heard: '他' }], missing: [], extra: [] });
    expect(matchSpeech('谢谢你', '谢谢你').repeated).toBeUndefined();
    expect(matchSpeech('try it now', 'try it it now')).toMatchObject({ repeated: ['it'], extra: [] });
    expect(matchSpeech('one two three', 'one three')).toEqual({ script: 3, heard: 2, matched: 2, share: 0.67, missing: ['two'], extra: [] });
  });

  it.skipIf(!ffmpeg)('popost video speech-check prices the transcription first, measures each speaking clip once, and the mix and the captions follow it', async () => {
    const heard = [{ text: 'I', start: 0.7, end: 0.8 }, { text: 'use', start: 0.8, end: 1 }, { text: 'it', start: 1, end: 1.1 }, { text: 'every', start: 1.1, end: 1.3 }, { text: 'single', start: 1.3, end: 1.5 }, { text: 'day', start: 1.5, end: 1.7 }, { text: 'Try', start: 2.4, end: 2.6 }, { text: 'it', start: 2.6, end: 2.8 }];
    const platform = fakePlatform({ balance: 100, heard });
    const rt = await createDiskRuntime({ env: { ...ENV }, fetchHandler: platform.handler });
    try {
      const dir = rt.path.join(rt.dir, 'p');
      await rt.fs.mkdir(rt.path.join(dir, 'assets'));
      const clip = rt.path.join(dir, 'assets', 'talk.mp4');
      await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=gray:s=64x36:r=30:d=3', '-f', 'lavfi', '-i', 'sine=frequency=300:duration=3', '-shortest', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', clip]);
      const lines = [{ speaker: 'host', text: 'I use it every single day.', at: 0.5, to: 1.6, beat: 2 }, { speaker: 'host', text: 'Try it.', at: 2.2, to: 2.7, beat: 3 }];
      await rt.fs.writeFile(clip + '.speech.json', JSON.stringify({ version: 1, mode: 'native', speaker: 'host', text: lines.map((l) => l.text).join(' '), language: 'en-US', lines, videoSha256: sha256(await rt.fs.readFile(clip)) }));
      const check = (...more: string[]) => runCli(rt, ['video', 'speech-check', dir, ...more]);
      expect((await check()).code).toBe(3);
      expect(rt.json()).toMatchObject({ ok: false, confirm: { credits: 1, items: [{ kind: 'transcription', what: 'the speech of assets/talk.mp4' }] } });
      expect(platform.account.charged).toBe(0);
      expect((await check('--confirm', '--max-credits', '5')).code).toBe(0);
      expect(rt.json()).toMatchObject({ ok: true, chargedCredits: 1, clips: [{ file: 'assets/talk.mp4', share: 1, matched: 8, script: 8, lines: [{ at: 0.7, to: 1.7 }, { at: 2.4, to: 2.8 }] }], problems: [] });
      // Measured once: the same clip is not heard, or paid for, again.
      const posts = platform.sent.filter((s) => s.path === '/transcriptions').length;
      expect((await check()).code).toBe(0);
      expect(rt.json()).toMatchObject({ chargedCredits: 0, clips: [{ kept: true }] });
      expect(platform.sent.filter((s) => s.path === '/transcriptions').length).toBe(posts);
      // What was heard is also the clip's speech observation, which a strict replication times its speech by.
      expect((await readObservedSpeech(rt, dir, 'assets/talk.mp4')).spans).toEqual([[0.7, 1.7], [2.4, 2.8]]);
      const observation = await rt.fs.readText(clip + OBSERVED_SPEECH);
      expect((await check()).code).toBe(0);
      expect(await rt.fs.readText(clip + OBSERVED_SPEECH)).toBe(observation);
      // The mix reads the measured stretches; the captions of the clip's beats move by what was measured.
      expect(await speechSpans(rt, clip, 3)).toEqual([[0.7, 1.7], [2.4, 2.8]]);
      expect(await heardShifts(rt, { shots: [{ footage: 'assets/talk.mp4' }] }, dir)).toEqual({ 2: { start: 0.2, end: 0.1 }, 3: { start: 0.2, end: 0.1 } });
      // A model that omits words keeps its output and reports an honest limitation.
      const short = fakePlatform({ balance: 100, heard: heard.slice(0, 2) });
      const other = await createDiskRuntime({ env: { ...ENV }, fetchHandler: short.handler });
      try {
        const copy = other.path.join(other.dir, 'q', 'assets');
        await other.fs.mkdir(copy);
        await other.fs.writeFile(other.path.join(copy, 'talk.mp4'), await rt.fs.readFile(clip));
        const receipt = JSON.parse(await rt.fs.readText(clip + '.speech.json')) as Record<string, unknown>;
        const { measured: _m, ...fresh } = receipt;
        await other.fs.writeFile(other.path.join(copy, 'talk.mp4.speech.json'), JSON.stringify(fresh));
        expect((await runCli(other, ['video', 'speech-check', other.path.join(other.dir, 'q'), '--confirm', '--max-credits', '5'])).code).toBe(0);
        expect(other.json()).toMatchObject({ ok: true, problems: [{ level: 'warning', at: 'assets/talk.mp4', message: expect.stringContaining('speech-not-as-written') }] });
      } finally { await other.cleanup(); }
    } finally { await rt.cleanup(); }
  }, 90_000);
});

describe('captions of the lines a clip says', () => {
  const still = { kind: 'static' as const, zoomPerS: 0, panPerS: [0, 0] as [number, number], confidence: 1 };
  const measure: Measure = {
    version: 1, source: { width: 1280, height: 720, fps: 30, frames: 300, duration: 10, hasAudio: true },
    boundaries: [{ frame: 90, kind: 'cut', start: 89, end: 90, confidence: 1 }],
    shots: [{ index: 0, start: 0, end: 90, camera: still, background: '', palette: [], events: [] }, { index: 1, start: 90, end: 300, camera: still, background: '', palette: [], events: [] }],
    rhythm: { step: 3, change: [] }, signature: { every: 3, width: 16, height: 16, count: 0, data: '' },
  };
  const cue = (text: string, start: number, end: number) => ({ text, start, end, box: [0.1, 0.8, 0.8, 0.06] as [number, number, number, number], role: 'caption' as const, size: 0.05, samples: 1, confidence: 1 });
  const text = { step: 3, sampled: 0, cues: [cue('a', 0, 90), cue('b', 150, 240)] };

  it('follow the time a line was measured at, by its offset from the asked slot; the others stay', () => {
    const during = (heard?: Record<number, { start: number; end: number }>) => {
      const r = retarget({ measure, text, plan: { shots: [{ color: '#101010' }, { color: '#202020' }], captions: ['one', 'two'] }, dialogue: [1], ...(heard ? { heard } : {}) });
      const track = r.project?.tracks.find((t) => t.type === 'caption');
      return track && track.type === 'caption' ? track.cues.map((c) => [c.during.from, c.during.to]) : [];
    };
    expect(during()).toEqual([[0, 90], [150, 240]]);
    expect(during({ 1: { start: 0.2, end: 0.3 } })).toEqual([[0, 90], [156, 249]]);
    expect(during({ 0: { start: -0.5, end: 0.5 } })).toEqual([[0, 105], [150, 240]]);
  });
});

describe.skipIf(!ffmpeg)('a generated track longer than the video', () => {
  it('is cut to the video\'s length with a fade-out, and a track that fits is kept as it came', async () => {
    const file = disk.path.join(disk.dir, 'track.mp3');
    await runFfmpegOk(disk, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=8', '-ar', '44100', '-c:a', 'libmp3lame', file]);
    expect(await fitTrack(disk, file, 5.4)).toEqual({ seconds: 8, fadeOut: 1 });
    expect(await audioSeconds(disk, file)).toBeCloseTo(5.4, 1);
    const pcm = (await runFfmpegOk(disk, ['-loglevel', 'error', '-i', file, '-ac', '1', '-ar', '8000', '-f', 's16le', 'pipe:1'])).stdout;
    const samples = new Int16Array(pcm.buffer, pcm.byteOffset, Math.floor(pcm.length / 2));
    const level = (from: number, to: number): number => {
      let sum = 0;
      for (let i = Math.round(from * 8000); i < Math.round(to * 8000); i++) sum += ((samples[i] ?? 0) / 32768) ** 2;
      return 10 * Math.log10(sum / Math.max(1, Math.round((to - from) * 8000)) + 1e-12);
    };
    expect(level(1, 2) - level(5.3, 5.38)).toBeGreaterThan(15);
    expect(await fitTrack(disk, file, 6)).toBeUndefined();
    await disk.fs.writeFile(disk.path.join(disk.dir, 'not-audio.mp3'), 'x');
    expect(await fitTrack(disk, disk.path.join(disk.dir, 'not-audio.mp3'), 2)).toBeUndefined();
  }, 60_000);
});
