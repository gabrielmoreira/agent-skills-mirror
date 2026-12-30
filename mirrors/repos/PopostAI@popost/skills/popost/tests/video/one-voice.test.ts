/**
 * One voice for the AI clips and the narration (references/video-sound.md, "One voice for clips and narration"):
 * nobody asks the user for a voice; a speaker of several clips has a voice before any clip is made (designed for the
 * character when the user gave none), a speaker of one clip keeps the model's own, and a narration of the other spans speaks
 * with a clone of the clips' voice (or with one recorded fallback voice, said in the delivery notes); a catalog voice the user named
 * or a voice they uploaded is the clips' reference sound and the narration's voice; a catalog voice the agent picked
 * never speaks in AI clips; a wholly AI video still gets no separate speech. The platform is the in-memory fake; the
 * clips are made with ffmpeg (those tests are skipped without it).
 */
import { afterAll, describe, expect, it } from 'vitest';
import { sha256 } from '../../src/core/util';
import { createDiskRuntime, type DiskRuntime } from '../../src/testing/disk';
import { createTestRuntime, runCli } from '../../src/testing/memory';
import { makeMaterials, type Generator, type GenerateRequest, type MaterialRequest } from '../../src/video/generate/index';
import { clipVoices } from '../../src/video/generate/voice-clips';
import { completeCast } from '../../src/video/generate/cast';
import { runFfmpegOk } from '../../src/video/media/ffmpeg';
import { assertSeparateAudio, recordNativeClips } from '../../src/video/native-audio';
import { generatedNarrationProblems } from '../../src/video/template/fill';
import { narrationPlan, recordNarration } from '../../src/video/voice/narration';
import { makeNarrator } from '../../src/video/voice/narrator';
import { readVoices, registerVoice } from '../../src/video/voice/profile';
import { ENV, fakePlatform, MALE, type FakeOptions } from './hosted-fake';
import { ffmpegReady } from './read-clips';

const dir = '/work/p';
const MIXED = { shots: [{ footage: 'assets/ai.mp4' }, { footage: 'assets/screen.mp4' }], captions: ['Said by the clip', 'Read over the screen recording'] };

/** A project whose voices.json has one profile for host, as `voice use` (preset) or an old file writes it. */
const registered = async (rt: ReturnType<typeof createTestRuntime>, extra: Record<string, unknown>): Promise<void> => {
  await rt.fs.writeFile(dir + '/assets/voices/host.wav', 'preview');
  await rt.fs.writeFile(dir + '/voices.json', JSON.stringify({ version: 1, speakers: [{ id: 'host', reference: 'assets/voices/host.wav', sha256: sha256('preview'), mode: 'audio-first', providerVoice: 'popost:catalog-1', ...extra }] }));
};
const speaking = { file: 'assets/ai.mp4', speech: { mode: 'native' as const, speaker: 'host', text: 'Hello there.' } };

describe('a catalog voice in AI clips', () => {
  it('is refused when the agent picked it, and is the reference sound when the user named it', async () => {
    const rt = createTestRuntime();
    await registered(rt, { origin: 'preset' });
    await expect(clipVoices(rt, dir, speaking, false, [])).rejects.toThrow(/not named by the user.*--asked "<the user's words>".*Never ask the user for a voice/);
    // A file written before origins existed: a provider voice without an origin is a catalog voice too.
    await registered(rt, {});
    await expect(clipVoices(rt, dir, speaking, false, [])).rejects.toThrow('not named by the user');
    await registered(rt, { origin: 'preset', chosenByUser: 'use the calm male voice' });
    expect((await clipVoices(rt, dir, speaking, false, [])).map((r) => r.id)).toEqual(['host']);
  });
});

describe('the narration of a mixed video', () => {
  const withClip = async () => {
    const rt = createTestRuntime();
    await recordNativeClips(rt, dir, ['assets/ai.mp4']);
    await rt.fs.writeFile(dir + '/assets/ai.mp4', 'clip');
    await rt.fs.writeFile(dir + '/assets/ai.mp4.speech.json', JSON.stringify({ version: 1, mode: 'native', speaker: 'host', text: 'Said by the clip' }));
    return rt;
  };

  it('is refused in a voice nobody in the clips has, and names the speaker instead', async () => {
    const rt = await withClip();
    const other = await narrationPlan(rt, dir, { ...MIXED, voice: 'popost:default-male' }, true);
    expect(other.problems).toMatchObject([{ level: 'error', at: '"voice"', message: expect.stringContaining('two unrelated voices') }]);
    expect(other.problems[0]?.fix).toContain('"voice": "speaker:host"');
    expect((await narrationPlan(rt, dir, MIXED, true)).problems).toHaveLength(1);
    // Before the voice is made: make the clips, then popost video voice narrator.
    const early = await narrationPlan(rt, dir, { ...MIXED, voice: 'speaker:host' }, true);
    expect(early.problems[0]?.fix).toContain('popost video voice narrator <project> --speaker host');
    // Without --speak, and in a video without generated clips, nothing is asked of the voice.
    expect((await narrationPlan(rt, dir, { ...MIXED, voice: 'popost:default-male' }, false)).problems).toEqual([]);
    expect((await narrationPlan(createTestRuntime(), dir, { ...MIXED, voice: 'popost:default-male' }, true)).problems).toEqual([]);
  });

  it('speaks with the speaker\'s voice once it is made, and says so when it is a fallback', async () => {
    const rt = await withClip();
    await recordNarration(rt, dir, { speaker: 'host', voice: 'popost:v-1', from: 'clone', sources: ['assets/ai.mp4'] });
    const named = await narrationPlan(rt, dir, { ...MIXED, voice: 'speaker:host' }, true);
    expect(named).toMatchObject({ problems: [], plan: { voice: 'popost:v-1' } });
    expect(named.notes.join(' ')).toContain('cloned from assets/ai.mp4');
    expect((await narrationPlan(rt, dir, { ...MIXED, voice: 'popost:v-1' }, true)).problems).toEqual([]);
    await recordNarration(rt, dir, { speaker: 'host', voice: 'popost:catalog-1', from: 'fallback', reason: 'host speaks 4.0 s alone in the AI clips, and a voice needs 10 s' });
    const fallback = await narrationPlan(rt, dir, { ...MIXED, voice: 'speaker:host' }, true);
    expect(fallback.plan.voice).toBe('popost:catalog-1');
    expect(fallback.notes.join(' ')).toMatch(/not with the voice host has in the AI clips: host speaks 4\.0 s.*Say so in the delivery notes/);
  });

  it('requires cloning from AI clips even when the speaker has a user-named catalog voice, but uses the catalog voice directly when they are in no AI clip', async () => {
    const rt = await withClip();
    await registered(rt, { origin: 'preset', chosenByUser: 'use the calm male voice' });
    // host speaks in assets/ai.mp4: raw catalog TTS must not be mixed silently against the video model's rendered voice.
    const named = await narrationPlan(rt, dir, { ...MIXED, voice: 'speaker:host' }, true);
    expect(named.problems).toMatchObject([{ level: 'error', at: '"voice"', fix: expect.stringContaining('popost video voice narrator <project> --speaker host') }]);
    const raw = await narrationPlan(rt, dir, { ...MIXED, voice: 'popost:catalog-1' }, true);
    expect(raw.problems).toMatchObject([{ level: 'error', at: '"voice"', message: expect.stringContaining('two unrelated voices') }]);
    // A separate speaker who is in no AI clip still uses their named catalog voice directly.
    await rt.fs.writeFile(dir + '/assets/voices/narrator.wav', 'preview');
    await rt.fs.writeFile(dir + '/voices.json', JSON.stringify({
      version: 1,
      speakers: [
        { id: 'host', reference: 'assets/voices/host.wav', sha256: sha256('preview'), mode: 'audio-first', providerVoice: 'popost:catalog-1', origin: 'preset', chosenByUser: 'use the calm male voice' },
        { id: 'narrator', reference: 'assets/voices/narrator.wav', sha256: sha256('preview'), mode: 'audio-first', providerVoice: 'popost:catalog-2', origin: 'preset', chosenByUser: 'use the calm female voice' },
      ],
    }));
    const separate = await narrationPlan(rt, dir, { ...MIXED, voice: 'speaker:narrator' }, true);
    expect(separate).toMatchObject({ problems: [], plan: { voice: 'popost:catalog-2' } });
    // In a non-AI video (no AI clips for host), the user-named catalog voice is used directly.
    const nonAi = createTestRuntime();
    await registered(nonAi, { origin: 'preset', chosenByUser: 'use the calm male voice' });
    const direct = await narrationPlan(nonAi, dir, { shots: [{ footage: 'assets/screen.mp4' }], captions: ['Read over screen'], voice: 'speaker:host' }, true);
    expect(direct).toMatchObject({ problems: [], plan: { voice: 'popost:catalog-1' } });
  });

  it('a wholly AI video still gets no narration, whatever voice the fill names', async () => {
    const rt = await withClip();
    await recordNarration(rt, dir, { speaker: 'host', voice: 'popost:catalog-1', from: 'chosen' });
    const whole = { shots: [MIXED.shots[0]!], captions: [MIXED.captions[0]!], voice: 'speaker:host' };
    expect(await generatedNarrationProblems(rt, whole, dir, { speak: true })).toMatchObject([{ at: 'speak', level: 'error' }]);
    await rt.fs.writeFile(dir + '/video.json', JSON.stringify({ version: 1, canvas: { width: 64, height: 64, fps: 30 }, materials: [{ id: 'ai', kind: 'video', file: 'assets/ai.mp4' }], segments: [{ id: 's', frames: 30, base: { material: 'ai' } }], tracks: [] }));
    await expect(assertSeparateAudio(rt, dir)).rejects.toThrow('Do not call TTS');
    await expect(makeNarrator(rt, dir, { speaker: 'host', consent: false })).rejects.toThrow('no narration of its own');
  });
});

describe('template fill --speak in a mixed video', () => {
  it('refuses a narration in a voice nobody in the clips has, and a speaker voice not made yet, before anything is priced', async () => {
    const rt = await createDiskRuntime();
    try {
      const put = (file: string, value: unknown) => rt.fs.writeFile(rt.path.join(rt.dir, file), JSON.stringify(value));
      const still = { kind: 'static', zoomPerS: 0, panPerS: [0, 0], confidence: 1 };
      const shot = (index: number, start: number, end: number) => ({ index, start, end, camera: still, background: '#203040', palette: [{ hex: '#203040', share: 0.5 }], events: [] });
      const cue = (text: string, start: number, end: number) => ({ text, start, end, box: [0.25, 0.825, 0.5, 0.05], role: 'caption', size: 0.05, samples: 5, confidence: 0.95 });
      await put('ref/measure.json', { version: 1, source: { width: 720, height: 1280, fps: 30, frames: 300, duration: 10, hasAudio: true }, boundaries: [{ frame: 150, kind: 'cut', start: 149, end: 150, confidence: 1 }], shots: [shot(0, 0, 150), shot(1, 150, 300)], rhythm: { step: 3, change: [] }, signature: { every: 3, width: 16, height: 16, count: 0, data: '' } });
      await put('ref/text.json', { step: 6, sampled: 50, cues: [cue('First line here', 0, 90), cue('Second line here', 90, 150), cue('Third line here', 160, 290)] });
      await put('ref/speech.json', { format: 'popost-video-speech', version: 1, status: 'transcribed', fps: 30, seconds: { spoken: 9, video: 10 }, confirmed: true, kinds: ['narration'], phrases: [{ index: 0, start: 0, end: 290, text: 'x', kind: 'narration' }] });
      expect((await runCli(rt, ['video', 'template', 'save', 'ref', '--out', 'tpl', '--name', 'mixed'])).code).toBe(0);
      const p = rt.path.join(rt.dir, 'p');
      await recordNativeClips(rt, p, ['assets/ai.mp4']);
      await rt.fs.writeFile(rt.path.join(p, 'assets/ai.mp4'), 'clip');
      await put('p/assets/ai.mp4.speech.json', { version: 1, mode: 'native', speaker: 'host', text: 'First line here. Second line here.' });
      const fill = (voice: string) => put('fill.json', { shots: [{ footage: 'assets/ai.mp4' }, { color: '#101014' }], captions: ['First new line', 'Second new line', 'Read over the card'], voice });
      await fill('popost:default-male');
      expect((await runCli(rt, ['video', 'template', 'fill', 'tpl', '--fill', 'fill.json', '--out', 'p', '--speak'])).code).toBe(2);
      expect(rt.json().problems).toMatchObject([{ at: '"voice"', message: expect.stringContaining('two unrelated voices'), fix: expect.stringContaining('"voice": "speaker:host"') }]);
      await fill('speaker:host');
      expect((await runCli(rt, ['video', 'template', 'fill', 'tpl', '--fill', 'fill.json', '--out', 'p', '--speak'])).code).toBe(2);
      expect(rt.json().problems).toMatchObject([{ at: '"voice"', fix: expect.stringContaining('popost video voice narrator <project> --speaker host') }]);
      expect(await rt.fs.stat(rt.path.join(p, 'video.json'))).toBeNull();
    } finally {
      await rt.cleanup();
    }
  });
});

const ffmpeg = await ffmpegReady();

describe.skipIf(!ffmpeg)('the voice of the clips, for the narration', () => {
  const made: DiskRuntime[] = [];
  afterAll(async () => { for (const rt of made) await rt.cleanup(); });
  const project = async (o: FakeOptions = {}) => {
    const platform = fakePlatform(o);
    const rt = await createDiskRuntime({ env: { ...ENV }, fetchHandler: platform.handler });
    made.push(rt);
    const p = rt.path.join(rt.dir, 'p');
    await rt.fs.mkdir(rt.path.join(p, 'assets'));
    await rt.fs.writeFile(rt.path.join(p, 'cast.json'), JSON.stringify({ version: 1, roles: [{ id: 'host', description: 'A fictional presenter' }] }));
    await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=gray:s=64x64', '-frames:v', '1', rt.path.join(p, 'host.png')]);
    await completeCast(rt, p, 'host', rt.path.join(p, 'host.png'), 'test-image-tool');
    return { rt, p, platform };
  };
  const tone = async (rt: DiskRuntime, file: string, seconds: number): Promise<string> => {
    await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=220:duration=' + seconds, file]);
    return file;
  };
  /** A speaker of several clips has a voice before any clip is made (voice design); here a tone stands for the sample. */
  const voiced = async (rt: DiskRuntime, p: string, ...ids: string[]): Promise<void> => {
    for (const id of ids) await registerVoice(rt, p, id, await tone(rt, rt.path.join(rt.dir, id + '-designed.wav'), 6), 'native-reference', undefined, 'designed', undefined, { description: 'A calm fictional voice', line: 'A line of about five seconds, said calmly.' });
  };
  const generator = (rt: DiskRuntime, seconds: number, asked: Map<string, GenerateRequest>): Generator => ({ make: async (_k, r, out, env) => {
    asked.set(String(env?.POPOST_GEN_FILE), r);
    await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=gray:s=64x36:r=30:d=' + seconds, '-f', 'lavfi', '-i', 'sine=frequency=300:duration=' + seconds, '-shortest', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', out]);
    return {};
  } });
  /** The clips here are as long as a voice sample needs, not as their few words need: the length is not under test (generate/speech-budget.ts). */
  const UNHURRIED = { pace: 0.5, paceAsked: 'voice test: take your time' } as const;
  const says = (file: string, text: string, seconds: number): MaterialRequest => ({ file, prompt: 'A presenter at a desk', seconds, cast: ['host'], speech: { mode: 'native', speaker: 'host', text, ...UNHURRIED } });
  const offscreen = (file: string, seconds: number): MaterialRequest => ({ file, prompt: 'Product close-up with the same host narrating offscreen', cast: [], seconds, speech: { mode: 'native', language: 'en-US', ...UNHURRIED, lines: [{ speaker: 'host', text: 'Look at this.', offscreen: true }] } });
  const narrator = (rt: DiskRuntime, p: string, ...more: string[]) => runCli(rt, ['video', 'voice', 'narrator', p, '--speaker', 'host', ...more]);

  it('clones the model\'s own voice from the speaker\'s clips without asking anyone, after the clips', async () => {
    const { rt, p, platform } = await project();
    const asked = new Map<string, GenerateRequest>();
    // The look of the host is not what these clips test: the list says why they share no sitting (sitting.ts).
    const requests = [{ ...says('assets/a.mp4', 'Hello there.', 6), sitting: { apart: 'voice test: look and place are not under test' } }, offscreen('assets/b.mp4', 6), says('assets/c.mp4', 'See you soon.', 6)];
    // Before the clips: nothing to clone yet, and nothing is made or sent.
    await recordNativeClips(rt, p, requests.map((r) => r.file));
    expect((await narrator(rt, p)).code).toBe(4);
    expect(rt.json()).toMatchObject({ ok: false, pending: true, error: expect.stringContaining('Make the planned clips first') });
    expect(platform.sent).toEqual([]);
    await voiced(rt, p, 'host');
    const result = await makeMaterials(rt, { dir: p, generator: generator(rt, 6, asked), requests, anchor: false });
    expect(result.problems.filter((x) => x.level === 'error')).toEqual([]);
    // The designed sample goes to every clip the host speaks in, the first included.
    expect(asked.get('assets/a.mp4')?.audios).toEqual([rt.path.join(p, 'assets/voices/host.sample.wav')]);
    expect(asked.get('assets/b.mp4')?.audios).toEqual([rt.path.join(p, 'assets/voices/host.sample.wav')]);
    // The first clip alone has 6 s of speech: the spoken stretches of the next clips are joined to it until there is
    // enough (the offscreen line is about a second of its clip), and no --consent is needed.
    expect((await narrator(rt, p)).code).toBe(0);
    const out = rt.json() as { voice: string; from: string; sources: string[]; seconds: number; notes: string[]; next: string };
    expect(out).toMatchObject({ ok: true, voice: 'popost:v-1', from: 'clone', sources: ['assets/a.mp4', 'assets/b.mp4', 'assets/c.mp4'], made: true });
    expect(out.seconds).toBeGreaterThan(12);
    expect(out.seconds).toBeLessThan(16);
    expect(out.next).toContain('"voice": "speaker:host"');
    expect(platform.sent.find((s) => s.path === '/voices')?.body).toMatchObject({ consent: true, language: 'en' });
    expect(platform.puts).toHaveLength(1);
    // Once made it is kept: no second voice.
    expect((await narrator(rt, p)).code).toBe(0);
    expect(rt.json()).toMatchObject({ voice: 'popost:v-1', made: false });
    expect(platform.puts).toHaveLength(1);
    expect((await narrationPlan(rt, p, { shots: [{ footage: 'assets/a.mp4' }, { footage: 'assets/screen.mp4' }], voice: 'speaker:host' }, true)).plan.voice).toBe('popost:v-1');
    // Re-registering host with a catalog voice clears the prior narration record; because host speaks in AI clips,
    // narrator still clones from the AI clips' actual audio rather than mixing raw catalog TTS.
    expect((await runCli(rt, ['video', 'voice', 'use', p, '--speaker', 'host', '--voice', 'default-male', '--asked', 'use the default male voice'])).code).toBe(0);
    expect((await narrator(rt, p)).code).toBe(0);
    expect(rt.json()).toMatchObject({ voice: 'popost:v-1', from: 'clone', made: true });
    // A separate speaker who speaks in no AI clip uses their named catalog voice directly.
    expect((await runCli(rt, ['video', 'voice', 'use', p, '--speaker', 'narrator', '--voice', 'default-male', '--asked', 'use the default male voice'])).code).toBe(0);
    expect((await runCli(rt, ['video', 'voice', 'narrator', p, '--speaker', 'narrator'])).code).toBe(0);
    expect(rt.json()).toMatchObject({ voice: 'popost:' + MALE.id, from: 'chosen', made: false });
  }, 120_000);

  it('gives a speaker with one speaking clip that clip\'s voice, for the narration and any later clip', async () => {
    const { rt, p } = await project();
    await makeMaterials(rt, { dir: p, generator: generator(rt, 11, new Map()), requests: [says('assets/a.mp4', 'Hello there, and welcome.', 11)], anchor: false });
    expect((await readVoices(rt, p)).speakers).toEqual([]);
    expect((await narrator(rt, p)).code).toBe(0);
    expect(rt.json()).toMatchObject({ voice: 'popost:v-1', from: 'clone', sources: ['assets/a.mp4'] });
    expect((rt.json().notes as string[]).join(' ')).toContain('assets/a.mp4: the voice host speaks with here is now theirs');
    expect((await readVoices(rt, p)).speakers).toMatchObject([{ id: 'host', origin: 'native', mode: 'native-reference' }]);
  }, 120_000);

  it('takes a speaker\'s own lines out of a dialogue clip once the clip\'s speech is measured, and asks for that first', async () => {
    const { rt, p, platform } = await project();
    await rt.fs.writeFile(rt.path.join(p, 'cast.json'), JSON.stringify({ version: 1, roles: [{ id: 'host', description: 'A fictional presenter' }, { id: 'guest', description: 'A fictional guest' }] }));
    await completeCast(rt, p, 'host', rt.path.join(p, 'host.png'), 'test-image-tool');
    await completeCast(rt, p, 'guest', rt.path.join(p, 'host.png'), 'test-image-tool');
    const talk = (file: string): MaterialRequest => ({ file, prompt: 'Two people at a desk', seconds: 8, cast: ['host', 'guest'], sitting: { apart: 'voice test: look and place are not under test' },
      speech: { mode: 'native', language: 'en-US', ...UNHURRIED, lines: [{ speaker: 'host', text: 'Hello there, and welcome.', at: 0.5, to: 3 }, { speaker: 'guest', text: 'Glad to be here.', at: 3.5, to: 5 }, { speaker: 'host', text: 'Let us begin now.', at: 5.5, to: 7.5 }] } });
    const requests = [talk('assets/a.mp4'), talk('assets/b.mp4')];
    await voiced(rt, p, 'host', 'guest');
    const result = await makeMaterials(rt, { dir: p, generator: generator(rt, 8, new Map()), requests, anchor: false });
    expect(result.problems.filter((x) => x.level === 'error')).toEqual([]);
    // Not measured: one sound track of two voices, and nothing says whose is heard when. Nothing is made or recorded.
    expect((await narrator(rt, p, '--fallback', 'default-male')).code).toBe(4);
    expect(rt.json()).toMatchObject({ ok: false, pending: true, error: expect.stringMatching(/host speaks together with others in assets\/a\.mp4, assets\/b\.mp4.*popost video speech-check/) });
    expect(platform.puts).toHaveLength(0);
    // Measured (as the speech check writes it): the host's four lines, 9 s in all, and none of the guest's.
    for (const file of requests.map((r) => r.file)) {
      const path = rt.path.join(p, file + '.speech.json'), receipt = JSON.parse(await rt.fs.readText(path)) as { videoSha256: string };
      await rt.fs.writeFile(path, JSON.stringify({ ...receipt, measured: { videoSha256: receipt.videoSha256, spans: [[0.6, 7.4]], lines: [{ at: 0.6, to: 3.1 }, { at: 3.4, to: 5.1 }, { at: 5.4, to: 7.4 }] } }));
    }
    expect((await narrator(rt, p)).code).toBe(0);
    const out = rt.json() as { seconds: number; sources: string[] };
    expect(out).toMatchObject({ ok: true, voice: 'popost:v-1', from: 'clone', sources: ['assets/a.mp4', 'assets/b.mp4'], made: true });
    expect(out.seconds).toBeGreaterThan(8.5);
    expect(out.seconds).toBeLessThan(9.5);
    // The voices of the clips stay the designed ones, each speaker's own.
    expect((await readVoices(rt, p)).speakers.map((v) => [v.id, v.origin])).toEqual([['host', 'designed'], ['guest', 'designed']]);
  }, 120_000);

  it('falls back to one named catalog voice, with the reason, when there is too little speech or the platform refuses', async () => {
    const { rt, p, platform } = await project();
    await makeMaterials(rt, { dir: p, generator: generator(rt, 2, new Map()), requests: [says('assets/a.mp4', 'Hi.', 2)], anchor: false });
    expect((await narrator(rt, p)).code).toBe(2);
    expect(String(rt.json().error)).toMatch(/host speaks [1-2]\.\d s alone in the AI clips, and a voice needs 3 s.*--fallback/);
    expect((await narrator(rt, p, '--fallback', 'default-male')).code).toBe(0);
    expect(rt.json()).toMatchObject({ ok: true, from: 'fallback', voice: 'popost:' + MALE.id, reason: expect.stringContaining('a voice needs 3 s') });
    expect((rt.json().notes as string[]).join(' ')).toContain('Say so in the delivery notes');
    expect(platform.sent.filter((s) => s.path === '/voices' && s.method === 'POST')).toEqual([]);
    // A few seconds are enough for a voice; the answer says that 10 to 20 s gives a closer one.
    const brief = await project();
    await voiced(brief.rt, brief.p, 'host');
    await makeMaterials(brief.rt, { dir: brief.p, generator: generator(brief.rt, 2, new Map()), requests: [says('assets/a.mp4', 'Hi.', 2), offscreen('assets/b.mp4', 2)], anchor: false });
    expect((await narrator(brief.rt, brief.p)).code).toBe(0);
    expect(brief.rt.json()).toMatchObject({ from: 'clone', voice: 'popost:v-1' });
    expect((brief.rt.json().notes as string[]).join(' ')).toMatch(/made from 3\.\d s of speech.*10 to 20 s gives a closer voice/);
    // Enough speech, but the account has no room for another voice.
    const full = await project({ voiceRefusal: 'VOICE_PLAN_LIMIT' });
    await voiced(full.rt, full.p, 'host');
    await makeMaterials(full.rt, { dir: full.p, generator: generator(full.rt, 6, new Map()), requests: [{ ...says('assets/a.mp4', 'Hi.', 6), sitting: { apart: 'voice test: look and place are not under test' } }, says('assets/c.mp4', 'Bye.', 6)], anchor: false });
    expect((await narrator(full.rt, full.p, '--fallback', 'default-male')).code).toBe(0);
    expect(full.rt.json()).toMatchObject({ from: 'fallback', reason: expect.stringContaining('VOICE_PLAN_LIMIT') });
  }, 120_000);

  it('a catalog voice the user named is the clips\' reference sound and its AI-rendered voice is cloned for the narration', async () => {
    const preview = await createDiskRuntime();
    made.push(preview);
    const audio = await preview.fs.readFile(await tone(preview, preview.path.join(preview.dir, 'preview.wav'), 12));
    const { rt, p, platform } = await project({ audio });
    const asked = new Map<string, GenerateRequest>();
    expect((await runCli(rt, ['video', 'voice', 'use', p, '--speaker', 'host', '--voice', 'default-male', '--asked', 'use the default male voice'])).code).toBe(0);
    expect((await readVoices(rt, p)).speakers).toMatchObject([{ id: 'host', origin: 'preset', chosenByUser: 'use the default male voice' }]);
    // Before any AI clip exists, the named catalog voice is used directly for a non-AI video.
    expect((await narrator(rt, p)).code).toBe(0);
    expect(rt.json()).toMatchObject({ voice: 'popost:' + MALE.id, from: 'chosen', made: false });
    // Once AI clips of host are made, the narration must be cloned from those clips' rendered audio, not raw catalog TTS.
    const r = await makeMaterials(rt, { dir: p, generator: generator(rt, 4, asked), requests: [says('assets/a.mp4', 'Hello there.', 4)], anchor: false });
    expect(r.problems.filter((x) => x.level === 'error')).toEqual([]);
    expect(asked.get('assets/a.mp4')?.audios).toEqual([rt.path.join(p, 'assets/voices/host.sample.wav')]);
    expect(asked.get('assets/a.mp4')?.prompt).toContain('The voice of host is @audio1');
    const beforeClone = await narrationPlan(rt, p, { shots: [{ footage: 'assets/a.mp4' }, { footage: 'assets/screen.mp4' }], voice: 'speaker:host' }, true);
    expect(beforeClone.problems).toMatchObject([{ level: 'error', at: '"voice"', fix: expect.stringContaining('popost video voice narrator <project> --speaker host') }]);
    expect((await narrator(rt, p)).code).toBe(0);
    expect(rt.json()).toMatchObject({ ok: true, voice: 'popost:v-1', from: 'clone', sources: ['assets/a.mp4'], made: true });
    expect(platform.puts).toHaveLength(1);
    // Subsequent calls reuse the recorded clone.
    expect((await narrator(rt, p)).code).toBe(0);
    expect(rt.json()).toMatchObject({ voice: 'popost:v-1', from: 'clone', made: false });
    expect(platform.puts).toHaveLength(1);
    expect((await narrationPlan(rt, p, { shots: [{ footage: 'assets/a.mp4' }, { footage: 'assets/screen.mp4' }], voice: 'speaker:host' }, true)).plan.voice).toBe('popost:v-1');
    // When cloning from the AI clips is not possible (e.g. too little speech), it falls back automatically to the named catalog voice with the reason recorded.
    const shortClip = await project({ audio });
    expect((await runCli(shortClip.rt, ['video', 'voice', 'use', shortClip.p, '--speaker', 'host', '--voice', 'default-male', '--asked', 'use the default male voice'])).code).toBe(0);
    await makeMaterials(shortClip.rt, { dir: shortClip.p, generator: generator(shortClip.rt, 2, new Map()), requests: [says('assets/a.mp4', 'Hi.', 2)], anchor: false });
    expect((await narrator(shortClip.rt, shortClip.p)).code).toBe(0);
    expect(shortClip.rt.json()).toMatchObject({ ok: true, voice: 'popost:' + MALE.id, from: 'fallback', made: true, reason: expect.stringContaining('a voice needs 3 s') });
    // The same catalog voice registered without the user's words never speaks in a clip: nothing is sent.
    const picked = await project({ audio });
    expect((await runCli(picked.rt, ['video', 'voice', 'use', picked.p, '--speaker', 'host', '--voice', 'default-male'])).code).toBe(0);
    let sent = 0;
    await expect(makeMaterials(picked.rt, { dir: picked.p, generator: { make: async () => { sent++; return {}; } }, requests: [says('assets/a.mp4', 'Hello there.', 4)], anchor: false })).rejects.toThrow('not named by the user');
    expect(sent).toBe(0);
  }, 120_000);

  it('a voice the user uploaded is the clips\' reference sound and, cloned with their statement, the narration\'s voice', async () => {
    const { rt, p, platform } = await project();
    const asked = new Map<string, GenerateRequest>();
    expect((await runCli(rt, ['video', 'voice', 'add', p, '--speaker', 'host', '--file', await tone(rt, rt.path.join(rt.dir, 'mine.wav'), 12)])).code).toBe(0);
    await makeMaterials(rt, { dir: p, generator: generator(rt, 4, asked), requests: [says('assets/a.mp4', 'Hello there.', 4)], anchor: false });
    expect(asked.get('assets/a.mp4')?.audios).toEqual([rt.path.join(p, 'assets/voices/host.sample.wav')]);
    expect((await narrator(rt, p)).code).toBe(2);
    expect(String(rt.json().error)).toContain('(--consent)');
    expect(platform.sent.filter((s) => s.path === '/voices' && s.method === 'POST')).toEqual([]);
    expect((await narrator(rt, p, '--consent')).code).toBe(0);
    expect(rt.json()).toMatchObject({ ok: true, voice: 'popost:v-1', from: 'clone', sources: ['assets/voices/host.wav'] });
  }, 120_000);
});
