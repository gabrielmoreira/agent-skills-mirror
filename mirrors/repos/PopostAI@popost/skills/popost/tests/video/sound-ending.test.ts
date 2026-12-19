/**
 * A video with music has it to its end (project/check-sound.ts, musicEnding): a warning when the last music is heard
 * more than a second before the video ends, because the file of a music track runs out (a generated track came back
 * shorter, the video became longer) or its span ends early; none when the music plan records that the video ends
 * without music on purpose (music plan --silent-end). The length of generated music comes from its receipt, without
 * decoding; any other file is measured. The build step (check, preview, replication check) and the render say it.
 */
import { afterAll, describe, expect, it } from 'vitest';
import { sha256 } from '../../src/core/util';
import { createDiskRuntime, hasChrome } from '../../src/testing/disk';
import { createMemoryFileSystem, createTestRuntime, runCli } from '../../src/testing/memory';
import { buildPage } from '../../src/video/compile/index';
import { hasFfmpeg, runFfmpegOk } from '../../src/video/media/ffmpeg';
import { readMusicPlan } from '../../src/video/music/provenance';
import { MUSIC_TAIL_SECONDS, musicEnding, type MusicFile } from '../../src/video/project/check-sound';
import { renderVideo } from '../../src/video/render/index';
import { resolve } from '../../src/video/timeline/resolve';
import type { AudioTrack, Problem, Project } from '../../src/video/types';
import { fakeAudioPrograms, timedMp3 } from './hosted-fake';

/** 43.6 s at 30 fps (1308 frames) in two coloured segments, with a music bed over the whole video unless tracks say otherwise. */
const project = (tracks: AudioTrack[] = [{ id: 'music', type: 'audio', material: 'music', role: 'music', fadeOut: 1 }]): Project => ({
  version: 1, canvas: { width: 180, height: 320, fps: 30 },
  materials: [...new Set(tracks.map((t) => t.material))].map((id) => ({ id, kind: 'audio' as const, file: 'assets/' + id + '.mp3' })),
  segments: [{ id: 's0', frames: 600, base: { color: '#101010' } }, { id: 's1', frames: 708, base: { color: '#202020' } }],
  tracks,
});
const files = (entries: Record<string, number | undefined>): Map<string, MusicFile> =>
  new Map(Object.entries(entries).map(([id, seconds]) => [id, { file: 'assets/' + id + '.mp3', ...(seconds !== undefined ? { seconds } : {}) }]));
const said = (problems: readonly Problem[]): string[] => problems.map((p) => p.level + ' ' + p.at + ': ' + p.message);

describe('the music of a video lasts to its end', () => {
  it('warns when the file of the bed runs out more than a second before the video ends, and names the file and the gap', () => {
    const r = resolve(project(), {});
    const short = musicEnding(r, files({ music: 41.43 }));
    expect(said(short)).toEqual(['warning tracks.music: The music ends at 41.43 s, 2.17 s before the video ends (43.60 s): its last 2.17 s have no music (the file "assets/music.mp3" of track "music" is 41.43 s long).']);
    expect(short[0]?.fix).toMatch(/--seconds.*shorten its last segment by 2\.17 s.*--silent-end/s);
    // Within the second the fade of a track cut to the video takes, a length that cannot be read, a file long enough: nothing.
    expect(MUSIC_TAIL_SECONDS).toBe(1);
    expect(musicEnding(r, files({ music: 42.8 }))).toEqual([]);
    expect(musicEnding(r, files({ music: undefined }))).toEqual([]);
    expect(musicEnding(r, files({ music: 60 }))).toEqual([]);
    expect(musicEnding(r, new Map())).toEqual([]);
    // A video without music has nothing to last.
    expect(musicEnding(resolve(project([]), {}), new Map())).toEqual([]);
  });

  it('counts the part of the file a track skips ("in"), a track whose span ends early, and the music of the track that ends last', () => {
    // From 2 s into a 44 s file, the music runs out at 42 s of the video.
    expect(said(musicEnding(resolve(project([{ id: 'music', type: 'audio', material: 'music', role: 'music', in: 60 }]), {}), files({ music: 44 })))).toEqual([expect.stringContaining('The music ends at 42.00 s, 1.60 s before the video ends')]);
    const early = musicEnding(resolve(project([{ id: 'music', type: 'audio', material: 'music', role: 'music', during: { segment: 's0' } }]), {}), files({ music: 60 }));
    expect(said(early)).toEqual([expect.stringContaining('The music ends at 20.00 s, 23.60 s before the video ends (43.60 s): its last 23.60 s have no music (track "music" ends there).')]);
    // One track after another: the second plays to the end.
    const sequence = project([{ id: 'music', type: 'audio', material: 'music', role: 'music', during: { segment: 's0' } }, { id: 'next', type: 'audio', material: 'next', role: 'music', during: { segment: 's1' } }]);
    expect(musicEnding(resolve(sequence, {}), files({ music: 60, next: 30 }))).toEqual([]);
    expect(said(musicEnding(resolve(sequence, {}), files({ music: 60, next: 20 })))).toEqual([expect.stringContaining('track "next"')]);
    // A sound that is not music (a voice, an effect) is not held to the end.
    expect(musicEnding(resolve(project([{ id: 'music', type: 'audio', material: 'music', role: 'voice' }]), {}), files({ music: 3 }))).toEqual([]);
  });

  it('is part of the build step: generated music by its receipt without decoding, and nothing when the plan records a silent end', async () => {
    const { fs } = createMemoryFileSystem();
    const ffmpeg = fakeAudioPrograms(fs);
    const rt = createTestRuntime({ fs, programs: ffmpeg.programs });
    await rt.fs.writeFile('/work/p/video.json', JSON.stringify(project()));
    const bytes = timedMp3(41.43);
    await rt.fs.writeFile('/work/p/assets/music.mp3', bytes);
    await rt.fs.writeFile('/work/p/assets/music.mp3.music.json', JSON.stringify({ version: 1, tool: 'popost-hosted-music', audioSha256: sha256(bytes), fileSeconds: 41.43 }));
    expect((await runCli(rt, ['video', 'check', 'p'])).code).toBe(0);
    expect(rt.json()).toMatchObject({ ok: true, errors: 0, problems: [{ level: 'warning', at: 'tracks.music', message: expect.stringContaining('2.17 s before the video ends') }] });
    expect(ffmpeg.ran).toEqual([]);
    // The receipt holds for the file it was written for only: another file is measured.
    await rt.fs.writeFile('/work/p/assets/music.mp3', timedMp3(40));
    expect(said((await buildPage(rt, 'p')).problems)).toEqual([expect.stringContaining('"assets/music.mp3" of track "music" is 40.00 s long')]);
    expect(ffmpeg.ran).toHaveLength(1);
    await rt.fs.writeFile('/work/p/assets/music.mp3', bytes);
    // The video ends without music on purpose: recorded with the plan, said in its lines, and the check holds back.
    expect((await runCli(rt, ['video', 'music', 'plan', '--project', 'p', '--silent-end', 'the reference ends on a silent card'])).code).toBe(2);
    expect(String(rt.json().error)).toContain('record it first');
    expect((await runCli(rt, ['video', 'music', 'plan', '--project', 'p', '--music', 'own'])).code).toBe(0);
    expect((await runCli(rt, ['video', 'music', 'plan', '--project', 'p', '--silent-end', 'the reference ends on a silent card'])).code).toBe(0);
    expect(rt.json()).toMatchObject({ plan: { music: 'own', silentEnd: 'the reference ends on a silent card' }, show: expect.arrayContaining(['The video ends without music, on purpose: "the reference ends on a silent card".']) });
    expect((await buildPage(rt, 'p')).problems).toEqual([]);
    // Recording the plan again keeps it; an empty value removes it.
    expect((await runCli(rt, ['video', 'music', 'plan', '--project', 'p', '--music', 'own'])).code).toBe(0);
    expect(await readMusicPlan(rt, '/work/p')).toMatchObject({ silentEnd: 'the reference ends on a silent card' });
    expect((await runCli(rt, ['video', 'music', 'plan', '--project', 'p', '--silent-end', ''])).code).toBe(0);
    expect((await readMusicPlan(rt, '/work/p'))?.silentEnd).toBeUndefined();
    expect((await buildPage(rt, 'p')).problems.map((p) => p.at)).toEqual(['tracks.music']);
  });
});

const disk = await createDiskRuntime();
afterAll(() => disk.cleanup());
const ffmpeg = await hasFfmpeg(disk);

describe.skipIf(!ffmpeg)('a music file of the user\'s that is shorter than the video', () => {
  /** 2 s at 30 fps with a tone of half a second as its music (no receipt: it is measured). */
  const small = async (): Promise<string> => {
    const dir = disk.path.join(disk.dir, 'short-music');
    await disk.fs.mkdir(disk.path.join(dir, 'assets'));
    await runFfmpegOk(disk, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=330:duration=0.5', '-ar', '44100', '-c:a', 'libmp3lame', disk.path.join(dir, 'assets/music.mp3')]);
    const p: Project = { version: 1, canvas: { width: 64, height: 36, fps: 30 }, materials: [{ id: 'music', kind: 'audio', file: 'assets/music.mp3' }], segments: [{ id: 's0', frames: 60, base: { color: '#101010' } }], tracks: [{ id: 'music', type: 'audio', material: 'music', role: 'music' }] };
    await disk.fs.writeFile(disk.path.join(dir, 'video.json'), JSON.stringify(p));
    return dir;
  };

  it('is measured by the build step and warned of', async () => {
    const built = await buildPage(disk, await small());
    expect(said(built.problems)).toEqual([expect.stringMatching(/^warning tracks\.music: The music ends at 0\.5\d s, 1\.[45]\d s before the video ends \(2\.00 s\)/)]);
  }, 60_000);

  it.skipIf(!hasChrome())('is said by the render, beside the video it wrote', async () => {
    const dir = await small();
    const r = await renderVideo(disk, { projectDir: dir, out: disk.path.join(dir, 'final.mp4') });
    expect(r.problems.map((p) => p.at)).toEqual(['tracks.music']);
    const part = await renderVideo(disk, { projectDir: dir, out: disk.path.join(dir, 'part.mp4'), from: 0, to: 30 });
    expect(part.problems).toEqual([]);
  }, 120_000);
});
