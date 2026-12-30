/**
 * The measurement of what speaking clips say, and the final video that waits for it (references/video-sound.md, "Did
 * the clip say its lines"): speech-check tries a clip again after a failure that passes by itself (a dropped
 * connection, a timeout, a 5xx, a failed upload), never paying twice, writes each measurement as it is made, and stops
 * with the clips measured and the clips left; the same command again hears only the rest. The final render refuses a
 * project that plays speaking clips without measured speech, unless --draft, whose render is never delivered. The
 * platform is the in-memory fake; the parts that hear a clip make it with ffmpeg and are skipped without it.
 */
import { afterAll, describe, expect, it } from 'vitest';
import { sha256 } from '../../src/core/util';
import { PopostApiError } from '../../src/providers/errors';
import { createDiskRuntime } from '../../src/testing/disk';
import { createTestRuntime, runCli } from '../../src/testing/memory';
import { hasFfmpeg, runFfmpegOk } from '../../src/video/media/ffmpeg';
import { draftFix, draftOf, draftWhy, reviewCompare, reviewRender, SOUNDLESS } from '../../src/video/render/record';
import { CLIP_PAUSES_MS, CLIP_TRIES, retryPassing } from '../../src/video/sound/speech-check';
import { speechGate } from '../../src/video/sound/speech-gate';
import { passesBy, TranscriptionOutcomeUnknown } from '../../src/video/speech/hosted';
import { ToolError } from '../../src/video/tool';
import type { Project } from '../../src/video/types';
import { ENV, fakePlatform, type FakeOptions } from './hosted-fake';

const disk = await createDiskRuntime();
afterAll(() => disk.cleanup());
const ffmpeg = await hasFfmpeg(disk);

const LINE = 'I use it every day.';
const HEARD = [{ text: 'I', start: 0.3, end: 0.4 }, { text: 'use', start: 0.4, end: 0.6 }, { text: 'it', start: 0.6, end: 0.7 }, { text: 'every', start: 0.7, end: 1 }, { text: 'day', start: 1, end: 1.3 }];
const receiptOf = (video: Uint8Array, measured?: Record<string, unknown>) => JSON.stringify({ version: 1, mode: 'native', speaker: 'host', text: LINE, language: 'en-US', lines: [{ speaker: 'host', text: LINE, at: 0.2, to: 1.5 }], videoSha256: sha256(video), ...(measured ? { measured } : {}) });

describe('a failure that passes by itself', () => {
  it('is no answer, a 5xx, a failed upload or a run whose outcome stayed unknown; never a refusal or a failed job', () => {
    const api = (code: string, status?: number) => new PopostApiError('x', { code, ...(status ? { status } : {}) });
    expect([api('NETWORK'), api('TIMEOUT'), api('SERVICE_UNAVAILABLE', 503), api('INTERNAL_ERROR', 500), api('BAD_RESPONSE', 502), api('UPLOAD_FAILED'), api('UPLOAD_FAILED', 503), api('RATE_LIMITED', 429), new TranscriptionOutcomeUnknown('x')].map(passesBy)).toEqual(Array(9).fill(true));
    expect([api('UPLOAD_FAILED', 403), api('BAD_RESPONSE', 404), api('UPSTREAM_ERROR', 502), api('CREDIT_LIMIT_EXCEEDED', 402), api('INVALID_REQUEST', 400), new ToolError('the transcriber failed'), new Error('bug')].map(passesBy)).toEqual(Array(7).fill(false));
  });

  it('is tried again, three tries in all, 5 s and then 20 s apart; any other failure is thrown at once', async () => {
    const sleeps: number[] = [];
    const rt = createTestRuntime({ sleep: async (ms) => void sleeps.push(ms) });
    let calls = 0;
    const said: string[] = [];
    const flaky = async () => { calls += 1; if (calls < 3) throw new PopostApiError('the connection to popost.ai was dropped', { code: 'NETWORK' }); return 'heard'; };
    expect(await retryPassing(rt, 'Hearing assets/a.mp4', flaky, { say: (line) => said.push(line) })).toBe('heard');
    expect([calls, sleeps, CLIP_TRIES, CLIP_PAUSES_MS]).toEqual([3, [5000, 20000], 3, [5000, 20000]]);
    expect(said).toEqual(['Hearing assets/a.mp4 failed (the connection to popost.ai was dropped); trying again in 5 s (try 2 of 3)', 'Hearing assets/a.mp4 failed (the connection to popost.ai was dropped); trying again in 20 s (try 3 of 3)']);
    calls = 0;
    await expect(retryPassing(rt, 'x', async () => { calls += 1; throw new PopostApiError('still down', { code: 'NETWORK' }); })).rejects.toThrow('still down');
    expect(calls).toBe(3);
    calls = 0;
    await expect(retryPassing(rt, 'x', async () => { calls += 1; throw new ToolError('the transcriber failed'); })).rejects.toThrow('the transcriber failed');
    expect(calls).toBe(1);
  });
});

/** A project with speaking clips made by ffmpeg (a tone each, so that each has a sound of its own) and their receipts. */
const talking = async (o: FakeOptions, clips: readonly string[]) => {
  const platform = fakePlatform({ balance: 100, heard: HEARD, ...o });
  const sleeps: number[] = [];
  const rt = await createDiskRuntime({ env: { ...ENV }, fetchHandler: platform.handler, sleep: async (ms) => void sleeps.push(ms) });
  const dir = rt.path.join(rt.dir, 'p');
  await rt.fs.mkdir(rt.path.join(dir, 'assets'));
  for (const [k, name] of clips.entries()) {
    const clip = rt.path.join(dir, 'assets', name);
    await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=gray:s=64x36:r=10:d=2', '-f', 'lavfi', '-i', 'sine=frequency=' + (300 + 70 * k) + ':duration=2', '-shortest', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', clip]);
    await rt.fs.writeFile(clip + '.speech.json', receiptOf(await rt.fs.readFile(clip)));
  }
  const measured = async (name: string) => (JSON.parse(await rt.fs.readText(rt.path.join(dir, 'assets', name) + '.speech.json')) as { measured?: { spans: unknown } }).measured;
  return { rt, dir, platform, sleeps, measured };
};

describe.skipIf(!ffmpeg)('popost video speech-check on a network that drops', () => {
  it('tries a clip whose upload failed again by itself, and pays for it once', async () => {
    const { rt, dir, platform, sleeps, measured } = await talking({ uploadFaults: ['drop', 503] }, ['a.mp4']);
    try {
      expect((await runCli(rt, ['video', 'speech-check', dir, '--confirm', '--max-credits', '5'])).code).toBe(0);
      expect(rt.json()).toMatchObject({ ok: true, chargedCredits: 1, clips: [{ file: 'assets/a.mp4', share: 1, spans: [[0.3, 1.3]] }] });
      expect(sleeps).toEqual([5000, 20000]);
      expect(rt.err.join('')).toContain('Hearing assets/a.mp4 failed (Uploading the sound to transcribe failed');
      // One job, uploaded on the third try, run and charged once.
      expect([platform.jobs.size, platform.puts.length, platform.account.charged]).toEqual([1, 1, 1]);
      expect(platform.paths().filter((x) => x.endsWith('/run'))).toEqual(['POST /transcriptions/t-1/run']);
      expect(await measured('a.mp4')).toMatchObject({ spans: [[0.3, 1.3]] });
    } finally { await rt.cleanup(); }
  }, 90_000);

  it('stops at a clip that still fails with the clips measured and left, and the same command again hears only the rest', async () => {
    // The first clip's upload goes through; the second's fails three times, then goes through on the next command.
    const { rt, dir, platform, measured } = await talking({ uploadFaults: [null, 503, 503, 503] }, ['a.mp4', 'b.mp4']);
    try {
      expect((await runCli(rt, ['video', 'speech-check', dir, '--confirm', '--max-credits', '5'])).code).toBe(2);
      expect(rt.json()).toMatchObject({ ok: false, error: expect.stringContaining('assets/b.mp4 could not be heard: The storage service refused the upload'), measured: ['assets/a.mp4'], left: ['assets/b.mp4'], chargedCredits: 1, next: expect.stringContaining('only the 1 left are heard and priced') });
      // The clip measured before the failure is written into its receipt; the other is not.
      expect(await measured('a.mp4')).toMatchObject({ spans: [[0.3, 1.3]] });
      expect(await measured('b.mp4')).toBeUndefined();
      const before = platform.sent.length;
      expect((await runCli(rt, ['video', 'speech-check', dir])).code).toBe(3);
      expect(rt.json()).toMatchObject({ confirm: { credits: 1, items: [{ what: 'the speech of assets/b.mp4' }] } });
      expect((await runCli(rt, ['video', 'speech-check', dir, '--confirm', '--max-credits', '4'])).code).toBe(0);
      expect(rt.json()).toMatchObject({ ok: true, chargedCredits: 1, clips: [{ file: 'assets/a.mp4', kept: true }, { file: 'assets/b.mp4' }] });
      expect(platform.sent.slice(before).filter((x) => x.path === '/transcriptions').length).toBe(1);
      expect([platform.jobs.size, platform.account.charged]).toEqual([2, 2]);
    } finally { await rt.cleanup(); }
  }, 120_000);
});

describe('the final video waits for measured speech', () => {
  const VIDEO = new Uint8Array([1, 2, 3, 4]);
  const project = (base: Record<string, unknown> = {}): Project => ({
    version: 1, canvas: { width: 64, height: 36, fps: 30 },
    materials: [{ id: 'talk', kind: 'video', file: 'assets/talk.mp4' }, { id: 'show', kind: 'video', file: 'assets/show.mp4' }],
    segments: [{ id: 's1', frames: 30, base: { material: 'talk', ...base } }, { id: 's2', frames: 30, base: { material: 'show' } }],
    tracks: [],
  });
  const scene = async (env: Record<string, string>, p: Project = project(), measured = false) => {
    const rt = createTestRuntime({ env });
    await rt.fs.writeFile('/work/p/video.json', JSON.stringify(p));
    await rt.fs.writeFile('/work/p/assets/talk.mp4', VIDEO);
    await rt.fs.writeFile('/work/p/assets/show.mp4', new Uint8Array([9]));
    await rt.fs.writeFile('/work/p/assets/talk.mp4.speech.json', receiptOf(VIDEO, measured ? { videoSha256: sha256(VIDEO), language: 'en', words: HEARD, spans: [[0.3, 1.3]], match: {} } : undefined));
    return rt;
  };

  it('refuses the render of a speaking clip without measured speech when something can measure it, naming the clip and the command', async () => {
    const rt = await scene({ POPOST_ASR_CMD: 'my-asr' });
    expect((await runCli(rt, ['video', 'render', '/work/p', '--out', '/work/final.mp4'])).code).toBe(2);
    expect(rt.json()).toMatchObject({
      ok: false, unmeasured: ['assets/talk.mp4'], error: expect.stringContaining('1 speaking clip of the video has no measured speech (assets/talk.mp4)'),
      problems: [{ level: 'error', fix: expect.stringContaining('popost video speech-check /work/p') }], next: 'popost video speech-check /work/p, then render again',
    });
    expect((await speechGate(rt, '/work/p')).problem?.fix).toContain('--draft, which is never delivered');
  });

  it('is a warning when nothing can measure it, and passes a measured clip or one that is not heard', async () => {
    const offline = await speechGate(await scene({}), '/work/p');
    expect(offline).toMatchObject({ playing: ['assets/talk.mp4'], unmeasured: ['assets/talk.mp4'], timing: 'asked-slots', canMeasure: false, problem: { level: 'warning', message: expect.stringContaining('the captions and the cuts follow the slots the lines were asked for') } });
    expect(await speechGate(await scene({ POPOST_ASR_CMD: 'my-asr' }, project(), true), '/work/p')).toEqual({ playing: ['assets/talk.mp4'], unmeasured: [], timing: 'measured', canMeasure: true });
    expect(await speechGate(await scene({ POPOST_ASR_CMD: 'my-asr' }, project({ audio: false })), '/work/p')).toMatchObject({ playing: [], unmeasured: [] });
    // A measurement of other bytes (the clip was made again) is no measurement of this clip.
    const remade = await scene({ POPOST_ASR_CMD: 'my-asr' }, project(), true);
    await remade.fs.writeFile('/work/p/assets/talk.mp4', new Uint8Array([5, 6, 7]));
    expect((await speechGate(remade, '/work/p')).unmeasured).toEqual(['assets/talk.mp4']);
  });

  it('keeps the mark of a draft render with the render, so that compare and readback never take it for the video to deliver', async () => {
    const rt = await scene({ POPOST_ASR_CMD: 'my-asr', POPOST_VIDEO_WORK: '/work/.work' });
    await rt.fs.writeFile('/work/draft.mp4', new Uint8Array([7, 7, 7]));
    await reviewRender(rt, '/work/p', '/work/draft.mp4', { draft: ['assets/talk.mp4'] });
    expect(await draftOf(rt, '/work/draft.mp4')).toEqual(['assets/talk.mp4']);
    expect(await reviewCompare(rt, { file: '/work/draft.mp4', reference: '/work/draft.mp4', worst: [], mean: 1 })).toMatchObject({ round: 1, draft: ['assets/talk.mp4'] });
    // A render made although the video played no sound is a draft too, and says so in its own words.
    await rt.fs.writeFile('/work/mute.mp4', new Uint8Array([9, 9]));
    await reviewRender(rt, '/work/p', '/work/mute.mp4', { draft: [SOUNDLESS] });
    expect(await draftOf(rt, '/work/mute.mp4')).toEqual([SOUNDLESS]);
    expect(draftWhy([SOUNDLESS])).toBe('the video played no sound at all');
    expect(draftWhy(['assets/talk.mp4', SOUNDLESS])).toBe('assets/talk.mp4 had no measured speech and the video played no sound at all');
    expect(draftFix([SOUNDLESS], 'p')).toContain('popost video preflight p');
    expect(draftFix(['assets/talk.mp4'], 'p')).toBe('run popost video speech-check p');
    // The final render of the same project, made once the clip was measured, is no draft.
    await rt.fs.writeFile('/work/final.mp4', new Uint8Array([8, 8, 8]));
    await reviewRender(rt, '/work/p', '/work/final.mp4');
    expect(await draftOf(rt, '/work/final.mp4')).toBeUndefined();
    expect((await reviewCompare(rt, { file: '/work/final.mp4', reference: '/work/draft.mp4', worst: [], mean: 1 }))?.draft).toBeUndefined();
  });
});
