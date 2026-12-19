/**
 * A paid result whose download from its signed link fails on the way (the connection drops, no answer in time, a 5xx)
 * is downloaded again a few times before the command answers; the last error names the host and says the result is
 * paid for and the same command downloads it again without a new charge. A refused link (4xx) is not tried again. The
 * platform is the in-memory fake; the clock moves only when the code sleeps. No network, no spending.
 */
import { describe, expect, it } from 'vitest';
import { createMemoryFileSystem, createTestRuntime, runCli, type FetchHandler } from '../../src/testing/memory';
import { DOWNLOAD_PAUSES_MS, downloadPaid } from '../../src/video/paid-download';
import { ToolError } from '../../src/video/tool';
import { hostedSpeech, selectHostedVoice } from '../../src/video/voice/hosted';
import { Wallet } from '../../src/video/wallet';
import { AUDIO, ENV, fakeAudioPrograms, fakePlatform, timedMp3, wav, type FakeOptions } from './hosted-fake';

const OUT = '/work/p/assets/music.mp3';
const LINE = '/work/line.wav';
const PROMPT = 'warm lo-fi hip hop, relaxed, 80 bpm, soft piano and vinyl crackle';

const clocked = (o: FakeOptions = {}) => {
  const platform = fakePlatform({ balance: 500, musicFile: (s) => timedMp3(s), audio: wav({ rate: 24000 }), ...o });
  const sleeps: number[] = [];
  let t = Date.UTC(2026, 10, 29);
  const { fs } = createMemoryFileSystem();
  const rt = createTestRuntime({ fs, programs: fakeAudioPrograms(fs).programs, env: ENV, fetchHandler: platform.handler, now: () => new Date(t), sleep: async (ms) => { sleeps.push(ms); t += ms; } });
  const make = (...more: string[]) => runCli(rt, ['video', 'music', 'make', '--project', '/work/p', '--prompt', PROMPT, '--seconds', '30', '--out', OUT, '--asked', 'make me some music', '--confirm', '--max-credits', '60', '--agreed', 'yes, go ahead', ...more]);
  const posts = () => platform.sent.filter((s) => s.method === 'POST' && s.path === '/music');
  const speak = async () => hostedSpeech(rt, await selectHostedVoice(rt), 'Hello there', LINE, new Wallet(5));
  const spoken = () => platform.sent.filter((s) => s.path === '/voices/speech');
  return { rt, platform, sleeps, make, posts, speak, spoken };
};

/** A runtime whose every request goes to `handler`; sleeps: the pauses it was asked for (none really taken). */
const answering = (handler: FetchHandler) => {
  const sleeps: number[] = [];
  return { rt: createTestRuntime({ fetchHandler: handler, sleep: async (ms) => void sleeps.push(ms) }), sleeps };
};

describe('downloadPaid', () => {
  it('tries a download that gets no answer in time again, and names the host that did not answer', async () => {
    let tries = 0;
    const { rt, sleeps } = answering((request) => {
      tries += 1;
      return new Promise<Response>((_, reject) => request.signal.addEventListener('abort', () => reject(request.signal.reason)));
    });
    const got = downloadPaid(rt, AUDIO + '/music/m-1.mp3', { what: 'the music', again: 'Run it again.', maxBytes: 1024, tryMs: 5 });
    await expect(got).rejects.toBeInstanceOf(ToolError);
    await expect(got).rejects.toThrow('The music could not be downloaded (audio.example.test did not answer in time; tried 3 times). Run it again.');
    expect([tries, sleeps]).toEqual([3, DOWNLOAD_PAUSES_MS]);
  });

  it('does not try again an address the host blocks, nor an answer larger than the limit', async () => {
    let tries = 0;
    const blocked = answering(() => {
      tries += 1;
      throw Object.assign(new Error('not allowed'), { name: 'BlockedFetchError' });
    });
    await expect(downloadPaid(blocked.rt, AUDIO + '/a.wav', { what: 'the voice audio', again: 'Run it again.', maxBytes: 1024 })).rejects.toThrow('(this environment does not allow connections to audio.example.test). Run it again.');
    const large = answering(() => {
      tries += 1;
      return new Response(new Uint8Array(2048));
    });
    await expect(downloadPaid(large.rt, AUDIO + '/a.wav', { what: 'the voice audio', again: 'Run it again.', maxBytes: 1024 })).rejects.toThrow('(it is larger than');
    expect([tries, blocked.sleeps, large.sleeps]).toEqual([2, [], []]);
  });
});

describe('a paid music track whose download fails on the way', () => {
  it('is downloaded again after a dropped connection and a 5xx, written, and charged once', async () => {
    const { rt, platform, sleeps, make, posts } = clocked({ audioFaults: ['drop', 503] });
    expect((await make()).code).toBe(0);
    expect(rt.json()).toMatchObject({ ok: true, file: OUT, seconds: 30, chargedCredits: 54 });
    expect(await rt.fs.readFile(OUT)).toEqual(timedMp3(30));
    expect([platform.downloads.length, sleeps, posts().length, platform.account.charged]).toEqual([3, [1000, 3000], 1, 54]);
  });

  it('that keeps dropping says it is paid for and free to download again; the same command (--no-wait) then writes it, charged once', async () => {
    const { rt, platform, sleeps, make, posts } = clocked({ audioFaults: ['drop', 'drop', 'drop'] });
    expect((await make('--no-wait')).code).toBe(2);
    expect(rt.json().error).toBe('The music could not be downloaded (the connection to audio.example.test was dropped; tried 3 times). Run the same command again: the track is paid for and is downloaded again without a new charge.');
    expect(await rt.fs.stat(OUT)).toBeNull();
    expect([platform.downloads.length, sleeps, platform.account.charged]).toEqual([3, [1000, 3000], 54]);
    expect((await make('--no-wait')).code).toBe(0);
    expect(rt.json()).toMatchObject({ ok: true, seconds: 30, chargedCredits: 0, kept: true });
    expect(await rt.fs.readFile(OUT)).toEqual(timedMp3(30));
    expect([platform.downloads.length, posts().length, platform.tracks.size, platform.account.charged]).toEqual([4, 1, 1, 54]);
  });

  it('a refused link (403) is not tried again: the same command signs a new one, and downloads the track without a new charge', async () => {
    const { rt, platform, sleeps, make } = clocked({ audioFaults: [403] });
    expect((await make()).code).toBe(2);
    expect(String(rt.json().error)).toContain('The music could not be downloaded (HTTP 403: the link was refused, most likely because it ran out, and the same command signs a new one). Run the same command again: the track is paid for');
    expect([platform.downloads.length, sleeps]).toEqual([1, []]);
    expect((await make()).code).toBe(0);
    expect(rt.json()).toMatchObject({ ok: true, chargedCredits: 0, kept: true });
    expect([platform.downloads.length, platform.account.charged]).toEqual([2, 54]);
  });
});

describe('a paid line of speech whose download fails on the way', () => {
  it('is downloaded again after a dropped connection, written, and charged once', async () => {
    const { rt, platform, sleeps, speak, spoken } = clocked({ audioFaults: ['drop'] });
    expect(await speak()).toBe(1);
    expect(await rt.fs.readFile(LINE)).toEqual(wav({ rate: 24000 }));
    expect([platform.downloads.length, sleeps, spoken().length, platform.account.charged]).toEqual([2, [1000], 1, 1]);
  });

  it('that keeps dropping says the line is paid for; the same call again downloads it under the same key, charged once', async () => {
    const { rt, platform, speak, spoken } = clocked({ audioFaults: ['drop', 'drop', 'drop'] });
    await expect(speak()).rejects.toThrow('The voice audio could not be downloaded (the connection to audio.example.test was dropped; tried 3 times). Run the same command again: the line is paid for, and the same line in the same voice is downloaded again without a new charge.');
    expect(await rt.fs.stat(LINE)).toBeNull();
    await speak();
    expect(await rt.fs.stat(LINE)).not.toBeNull();
    expect(spoken().map((s) => s.body?.operationKey)).toEqual(Array(2).fill(spoken()[0]?.body?.operationKey));
    expect([platform.downloads.length, platform.account.charged]).toEqual([4, 1]);
  });

  it('a link that is not found (404) is not tried again', async () => {
    const { platform, sleeps, speak } = clocked({ audioFaults: [404] });
    await expect(speak()).rejects.toThrow('(HTTP 404: the link was refused');
    expect([platform.downloads.length, sleeps, platform.account.charged]).toEqual([1, [], 1]);
  });
});
