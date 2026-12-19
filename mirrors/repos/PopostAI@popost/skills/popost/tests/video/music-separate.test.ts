/**
 * `popost video music separate`: the music taken out of a generated clip. Only with the user's words that asked for it,
 * and paid only with their yes to the printed price: without it nothing is uploaded or charged, whatever --confirm and
 * --max-credits say. The result is a new clip with everything but the music and the records of the original for its own
 * bytes; the same command again pays nothing twice. The platform is the in-memory fake; the clips are made with ffmpeg.
 */
import { afterAll, describe, expect, it } from 'vitest';
import { readJson, sha256 } from '../../src/core/util';
import { createDiskRuntime, type DiskRuntime } from '../../src/testing/disk';
import { runCli } from '../../src/testing/memory';
import { readMaterialReceipt } from '../../src/video/generate/provenance';
import { hasFfmpeg, probe, runFfmpegOk } from '../../src/video/media/ffmpeg';
import { speechReading } from '../../src/video/media/footage';
import { generatedClip } from '../../src/video/native-audio';
import { readModeReceipt, writeModeReceipt } from '../../src/video/sound/modes';
import { ENV, fakePlatform, type FakeOptions } from './hosted-fake';

const made: DiskRuntime[] = [];
afterAll(async () => void (await Promise.all(made.map((d) => d.cleanup()))));
const probeDisk = await createDiskRuntime();
made.push(probeDisk);
const ffmpeg = await hasFfmpeg(probeDisk);

const ASKED = 'take the music out of this clip and use my own song';
const CLIP = 'assets/talk.mp4', OUT = 'assets/talk-no-music.mp4';
const YES = ['--confirm', '--max-credits', '20', '--agreed', 'yes, 5 credits is fine'];

/** A project with one generated speaking clip of 4 s: a 300 Hz "voice" and a 2000 Hz "music" in one sound track. */
const setup = async (o: FakeOptions & { seconds?: number } = {}) => {
  const tone = async (rt: DiskRuntime, hz: number, seconds: number): Promise<Uint8Array> => {
    const file = rt.path.join(rt.dir, hz + '.wav');
    await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', `sine=frequency=${hz}:duration=${seconds}`, '-af', 'pan=stereo|c0=c0|c1=c0', '-ar', '48000', '-c:a', 'pcm_s16le', file]);
    return rt.fs.readFile(file);
  };
  const seconds = o.seconds ?? 4;
  const voice = await tone(probeDisk, 300, seconds), music = await tone(probeDisk, 2000, seconds);
  const platform = fakePlatform({ balance: 500, separation: { voice_effects: voice, music }, ...o });
  let t = Date.UTC(2026, 11, 17);
  const rt = await createDiskRuntime({ env: ENV, fetchHandler: platform.handler, now: () => new Date(t), sleep: async (ms) => void (t += ms) });
  made.push(rt);
  const at = (f: string): string => rt.path.join(rt.dir, 'p', f), clip = at(CLIP);
  await rt.fs.mkdir(at('assets'));
  await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', `testsrc=size=160x90:rate=25:duration=${seconds}`, '-f', 'lavfi', '-i', `sine=frequency=300:duration=${seconds}`, '-f', 'lavfi', '-i', `sine=frequency=2000:duration=${seconds}`,
    '-filter_complex', '[1:a][2:a]amix=inputs=2:normalize=0[a]', '-map', '0:v', '-map', '[a]', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', clip]);
  const hash = sha256(await rt.fs.readFile(clip));
  await rt.fs.writeFile(clip + '.material.json', JSON.stringify({ version: 1, pipeline: 'popost video materials', provider: 'popost.ai', sha256: hash, requestHash: 'a'.repeat(64) }));
  await rt.fs.writeFile(clip + '.speech.json', JSON.stringify({ version: 1, text: 'hello there', videoSha256: hash, lines: [{ at: 0.5, to: 2 }], measured: { spans: [[0.6, 1.9]], videoSha256: hash } }));
  await writeModeReceipt(rt, clip, { sound: 'speech', clipMusic: 'model-native' });
  const run = (...more: string[]) => runCli(rt, ['video', 'music', 'separate', '--project', at(''), '--clip', CLIP, '--asked', ASKED, ...more]);
  const paths = () => platform.paths().filter((p) => p.includes('/sound-separations'));
  return { rt, platform, at, clip, run, paths };
};

/** The level of one frequency in a file's sound, in dB. */
const said = (rt: DiskRuntime): string => rt.out.join('') + rt.err.join('');
const level = async (rt: DiskRuntime, file: string, hz: number): Promise<number> => {
  const r = await runFfmpegOk(rt, ['-i', file, '-vn', '-af', `bandpass=f=${hz}:width_type=h:w=80,bandpass=f=${hz}:width_type=h:w=80,volumedetect`, '-f', 'null', '-']);
  return Number(/mean_volume: (-?[\d.]+) dB/.exec(r.stderr)?.[1]);
};

describe.skipIf(!ffmpeg)('popost video music separate', () => {
  it('prints the price and stops until the user has said yes to it: a budget or the request itself is no yes', async () => {
    const { rt, platform, run, paths, at } = await setup();
    expect((await run()).code).toBe(3);
    expect(rt.json()).toMatchObject({ ok: false, confirm: { credits: 5, balance: 500, items: [{ kind: 'separation', credits: 5 }] }, next: expect.stringContaining('--agreed') });
    expect((await run('--confirm', '--max-credits', '400')).code).toBe(3);
    expect(rt.json()).toMatchObject({ ok: false, confirm: { credits: 5 }, next: expect.stringContaining('the budget agreed for this video does not cover it') });
    expect((await run('--confirm', '--max-credits', '400', '--agreed', ASKED.toUpperCase())).code).toBe(3);
    expect((await run('--confirm', '--max-credits', '4', '--agreed', 'yes')).code).toBe(3);
    expect(new Set(paths())).toEqual(new Set(['POST /sound-separations/quote']));
    expect(platform.puts).toEqual([]);
    expect(platform.account.charged).toBe(0);
    expect(await rt.fs.stat(at(OUT))).toBeFalsy();
  }, 60_000);

  it('writes the clip again without its music, with the original\'s records for the new bytes, and never pays twice', async () => {
    const { rt, platform, run, paths, at, clip } = await setup({ separationReads: 2 });
    const before = sha256(await rt.fs.readFile(clip));
    expect((await run(...YES)).code).toBe(0);
    expect(rt.json()).toMatchObject({ ok: true, file: OUT, from: CLIP, chargedCredits: 5, musicFound: true });
    expect(platform.account.charged).toBe(5);
    expect(platform.puts[0]).toMatchObject({ contentType: 'audio/wav', authorization: null });
    expect(platform.sent.find((s) => s.path === '/sound-separations')?.body).toMatchObject({ userRequested: true, sizeBytes: platform.puts[0]?.bytes.length });
    const out = at(OUT), hash = sha256(await rt.fs.readFile(out));
    expect(sha256(await rt.fs.readFile(clip))).toBe(before);
    expect(await probe(rt, out)).toMatchObject({ width: 160, height: 90, frames: 100, hasAudio: true });
    // What was sent away is as loud as the clip, though the clip's sound has one channel.
    await rt.fs.writeFile(at('sent.wav'), platform.puts[0]?.bytes as Uint8Array);
    expect(Math.abs((await level(rt, clip, 300)) - (await level(rt, at('sent.wav'), 300)))).toBeLessThan(1);
    expect((await level(rt, clip, 2000)) - (await level(rt, out, 2000))).toBeGreaterThan(20);
    expect(Math.abs((await level(rt, clip, 300)) - (await level(rt, out, 300)))).toBeLessThan(2);
    // The bed no longer gives way, and the lines keep their measured times.
    expect(await readModeReceipt(rt, out)).toEqual({ version: 1, sound: 'speech' });
    expect(await readJson(rt, out + '.speech.json')).toMatchObject({ videoSha256: hash, separatedFrom: CLIP, measured: { videoSha256: hash } });
    expect(await speechReading(rt, out, 4)).toEqual({ spans: [[0.6, 1.9]], basis: 'measured' });
    expect(await readMaterialReceipt(rt, out)).toMatchObject({ sha256: hash, requestHash: 'a'.repeat(64) });
    expect(await generatedClip(rt, at(''), OUT)).toBe(true);
    expect(await readJson(rt, out + '.separation.json')).toMatchObject({ asked: ASKED, agreed: 'yes, 5 credits is fine', chargedCredits: 5, videoSha256: hash });

    const calls = paths().length;
    expect((await run()).code).toBe(0);
    expect(rt.json()).toMatchObject({ ok: true, chargedCredits: 0, kept: true });
    expect(paths()).toHaveLength(calls);
    // The file is gone: the paid tracks are downloaded again.
    await rt.fs.rm(out);
    expect((await run()).code).toBe(0);
    expect(rt.json()).toMatchObject({ ok: true, chargedCredits: 0, kept: true });
    expect(await rt.fs.stat(out)).toBeTruthy();
    expect(platform.account.charged).toBe(5);
    // Days later the platform has deleted them: that is said, and a new separation has a price to agree again.
    await rt.fs.rm(out);
    platform.separations.clear();
    expect((await run()).code).toBe(2);
    expect(said(rt)).toContain('no longer keeps the sound');
    expect((await run()).code).toBe(3);
    expect(platform.account.charged).toBe(5);
  }, 60_000);

  it('says when there was no music to take out, and when nothing else was there', async () => {
    const none = await setup();
    const voiceOnly = await setup({ separation: { voice_effects: await none.rt.fs.readFile(none.clip).then(async () => (await runFfmpegOk(none.rt, ['-loglevel', 'error', '-i', none.clip, '-vn', '-ac', '2', '-ar', '48000', '-f', 'wav', 'pipe:1'])).stdout) } });
    expect((await voiceOnly.run(...YES)).code).toBe(0);
    expect(voiceOnly.rt.json()).toMatchObject({ musicFound: false, notes: [expect.stringContaining('No music was found')] });
    const tone = await runFfmpegOk(none.rt, ['-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=2000:duration=4', '-ac', '2', '-ar', '48000', '-f', 'wav', 'pipe:1']);
    const musicOnly = await setup({ separation: { music: tone.stdout } });
    expect((await musicOnly.run(...YES)).code).toBe(0);
    expect(musicOnly.rt.json()).toMatchObject({ musicFound: true, notes: [expect.stringContaining('the result is silent')] });
    expect(await probe(musicOnly.rt, musicOnly.at(OUT))).toMatchObject({ hasAudio: false });
    expect(await readModeReceipt(musicOnly.rt, musicOnly.at(OUT))).toEqual({ version: 1, sound: 'silent' });
  }, 60_000);

  it('gives the credits back when it fails, and asks for a new job the next time', async () => {
    for (const separation of ['fails', 'rejected'] as const)
      for (const separationReads of [0, 2]) {
        const { rt, platform, run, at } = await setup({ separation, separationReads });
        expect((await run(...YES)).code).toBe(2);
        expect(said(rt)).toContain(separation === 'rejected' ? 'refused the sound' : 'nothing was charged');
        expect(platform.account.charged).toBe(0);
        expect(await rt.fs.stat(at(OUT))).toBeFalsy();
        expect((await run()).code).toBe(3);
        expect((await run(...YES)).code).toBe(2);
        expect(platform.separations.size).toBe(2);
      }
  }, 60_000);

  it('is said to be unavailable when the platform has it off or does not know it, and is not asked for', async () => {
    for (const separation of ['off', 'missing'] as const) {
      const { rt, platform, run } = await setup({ separation });
      expect((await run(...YES)).code).toBe(2);
      expect(said(rt)).toContain('not available on popost.ai right now');
      expect(platform.puts).toEqual([]);
    }
  }, 60_000);

  it('takes only a generated clip of the project, with a sound of 2 s to 6 minutes, and a new file', async () => {
    const { rt, run, at, paths } = await setup();
    await rt.fs.writeFile(at('assets/reference.mp4'), await rt.fs.readFile(at(CLIP)));
    const other = (...argv: string[]) => runCli(rt, ['video', 'music', 'separate', '--project', at(''), '--asked', ASKED, ...argv]);
    expect((await other('--clip', 'assets/reference.mp4')).code).toBe(2);
    expect(said(rt)).toContain('is not a clip this project generated');
    expect((await other('--clip', '../p/../../x.mp4')).code).toBe(2);
    expect((await other('--clip', 'assets/none.mp4')).code).toBe(2);
    expect((await run('--out', CLIP)).code).toBe(2);
    expect((await runCli(rt, ['video', 'music', 'separate', '--project', at(''), '--clip', CLIP])).code).toBe(2);
    expect((await runCli(rt, ['video', 'music', 'separate', '--project', at(''), '--clip', CLIP, '--asked', ' '])).code).toBe(2);
    expect(paths()).toEqual([]);
    const short = await setup({ seconds: 1 });
    expect((await short.run()).code).toBe(2);
    expect(said(short.rt)).toContain('2 to 360 s');
    expect(short.paths()).toEqual([]);
  }, 60_000);
});
