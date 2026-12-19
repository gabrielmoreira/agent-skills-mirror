/**
 * A clip over several shots of a fill: "in": "continue" plays it on from where the shot before stopped, counted on
 * the clip's own frame rate (a generated clip is often 24 fps on a 30 fps canvas), and a clip made with speech is
 * heard whole: the shots that sound it last until its last word ends, lengthened when they are shorter (the shots
 * after them move later), and refused where a cut would fall inside a word, leave words unheard or play them twice.
 * The pure part runs on a measurement written by hand; the fill runs through the CLI on a small generated clip.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { sha256 } from '../../src/core/util';
import { createDiskRuntime } from '../../src/testing/disk';
import { runCli } from '../../src/testing/memory';
import { hasFfmpeg, runFfmpegOk } from '../../src/video/media/ffmpeg';
import { retarget, type RetargetPlan } from '../../src/video/retarget/index';
import { continueProblems, sourceStarts, type ClipSpeech } from '../../src/video/retarget/runs';
import type { CaptionTrack, Measure, Problem, Project } from '../../src/video/types';
import { writtenProject } from '../../src/video/retarget/speech-lengths';
import { settleProject, type SaidClip } from '../../src/video/timeline/follow';

const rt = await createDiskRuntime();
afterAll(async () => { await rt.cleanup(); });
const ffmpeg = await hasFfmpeg(rt);

const still = { kind: 'static' as const, zoomPerS: 0, panPerS: [0, 0] as [number, number], confidence: 1 };
const shot = (index: number, start: number, end: number) => ({ index, start, end, camera: still, background: '#203040', palette: [{ hex: '#203040', share: 0.5 }], events: [] });
const cut = (frame: number) => ({ frame, kind: 'cut' as const, start: frame - 1, end: frame, confidence: 1 });
/** Three shots at 30 fps: 29 and 19 frames that one clip fills, then 102 frames of something else. */
const measure: Measure = {
  version: 1, source: { width: 720, height: 1280, fps: 30, frames: 150, duration: 5, hasAudio: true },
  boundaries: [cut(29), cut(48)], shots: [shot(0, 0, 29), shot(1, 29, 48), shot(2, 48, 150)],
  rhythm: { step: 3, change: [] }, signature: { every: 3, width: 16, height: 16, count: 0, data: '' },
};
const cue = (text: string, start: number, end: number) => ({ text, start, end, box: [0.1, 0.8, 0.8, 0.06] as [number, number, number, number], role: 'caption' as const, size: 0.05, samples: 1, confidence: 1 });
const text = { step: 3, sampled: 0, cues: [cue('one', 2, 28), cue('two', 30, 46), cue('three', 60, 140)] };
const beats = [{ start: 2, end: 28 }, { start: 30, end: 46 }, { start: 60, end: 140 }];
/** A 4 s clip at 24 fps whose words were heard from 0.1 s to 3.75 s, its two lines on beats 0 and 1. */
const CLIP = 'assets/talk.mp4';
const footage = { [CLIP]: { fps: 24, frames: 96 } };
const words: [number, number][] = [[0.1, 0.5], [0.55, 0.95], [1, 1.4], [1.8, 2.3], [2.5, 3.75]];
const heard: ClipSpeech = { spans: words, heard: true, beats: { 0: { at: 0.1, to: 1.4 }, 1: { at: 1.8, to: 3.75 } } };
const plan = (second: RetargetPlan['shots'][number]): RetargetPlan => ({ shots: [{ footage: CLIP }, second, { color: '#101014' }], captions: ['one', 'two', 'three'] });
const run = (p: RetargetPlan, speech: ClipSpeech | null = heard) => retarget({ measure, text, beats, plan: p, footage, ...(speech ? { clipSpeech: { [CLIP]: speech } } : {}) });
const cuesOf = (project?: Project): [number, number][] => (project?.tracks.find((t): t is CaptionTrack => t.type === 'caption')?.cues ?? []).map((c) => [c.during.from ?? 0, c.during.to ?? 0]);
const errors = (ps: Problem[]): Problem[] => ps.filter((p) => p.level === 'error');

describe('"in": "continue"', () => {
  it('starts where the shot before stopped, counted in the clip\'s own frames and at that shot\'s speed', () => {
    const shots = [{ footage: CLIP, in: 5 }, { footage: CLIP, in: 'continue' }, { footage: CLIP, in: 'continue', speed: 2 }, { footage: CLIP, in: 'continue' }];
    // Counted from the start of the run: 40 frames at 30 fps are 32 frames of a 24 fps clip, 79 are 63.2, and with 39
    // more at speed 2 the clip has moved 125.6 frames (130.6 from its start, not 68 + 62 from the shot before).
    expect(sourceStarts(shots, [40, 39, 39, 10], 30, footage)).toEqual({ ins: [5, 37, 68, 131], problems: [] });
    expect(sourceStarts([{ picture: 'a.png' }, { footage: CLIP }], [10, 10], 30, footage).ins).toEqual([undefined, 0]);
    expect(sourceStarts(shots, [40, 39, 39, 10], 30, {}).problems[0]).toMatchObject({ level: 'error', at: 'shots[1].in', message: expect.stringContaining('frame rate was not read') });
  });

  it('is refused on the first shot, after a shot of other footage or none, and on a shot that is not footage', () => {
    const p = continueProblems([{ footage: CLIP, in: 'continue' }, { picture: 'a.png' }, { footage: CLIP, in: 'continue' }, { footage: 'assets/other.mp4', in: 'continue' }, { color: '#000', in: 'continue' }]);
    expect(p.map((x) => x.at)).toEqual(['shots[0].in', 'shots[2].in', 'shots[3].in', 'shots[4].in']);
    expect(p[0]?.fix).toContain('counted in the clip\'s own frames');
    expect(p[2]?.message).toContain('shot 3 shows "assets/talk.mp4"');
    expect(continueProblems([{ footage: CLIP }, { footage: CLIP, in: 'continue' }])).toEqual([]);
    expect(errors(retarget({ measure, text, beats, plan: plan({ picture: 'a.png', in: 'continue' } as never), footage }).problems)[0]?.at).toBe('shots[1].in');
  });
});

describe('a clip made with speech over its shots', () => {
  it('lengthens them to its last word and a tail, plays on without a jump, and lays its captions where it says them', () => {
    const r = run(plan({ footage: CLIP, in: 'continue' }));
    expect(errors(r.problems)).toEqual([]);
    const segments = r.project?.segments ?? [];
    // 3.75 s and 4 frames of air at 30 fps: 117 frames instead of 48, in proportion; the shot after starts 69 frames later.
    // The two shots of the clip are one segment; "keepCuts" makes each a segment, the second from where the first stopped.
    expect(segments.map((s) => [s.id, s.frames])).toEqual([['shot-01', 117], ['shot-03', 102]]);
    expect(segments.map((s) => ('in' in s.base ? s.base.in : undefined))).toEqual([undefined, undefined]);
    const cut = run({ ...plan({ footage: CLIP, in: 'continue' }), keepCuts: true }).project?.segments ?? [];
    expect(cut.map((s) => s.frames)).toEqual([71, 46, 102]);
    expect(cut.map((s) => ('in' in s.base ? s.base.in : undefined))).toEqual([undefined, 57, undefined]);
    // The clip says beat 0 from 0.1 s to 1.4 s and beat 1 from 1.8 s to 3.75 s (2.375 s is where shot 2 starts in it); beat 2 moved with its shot.
    expect(cuesOf(r.project)).toEqual([[3, 42], [54, 112], [129, 209]]);
    expect(r.timing?.total).toBe(219);
    expect(r.timing?.map(48)).toBe(117);
    expect(r.notes.join(' ')).toContain('shots 1-2 ("assets/talk.mp4") lengthened from 1.60 s to 3.90 s');
    // Speech that fits leaves the shots as they are; without its speech nothing is held.
    expect(run(plan({ footage: CLIP, in: 'continue' }), { spans: [[0.1, 1.4]], heard: true, beats: {} }).project?.segments.map((s) => s.frames)).toEqual([48, 102]);
    expect(run(plan({ footage: CLIP, in: 'continue' }), null).project?.segments.map((s) => s.frames)).toEqual([48, 102]);
    // A clip silent for 2.1 s before its first word keeps the silence, and the note names the "in" that skips most of it.
    const late = run(plan({ footage: CLIP, in: 'continue' }), { spans: [[2.1, 3.75]], heard: true, beats: {} });
    expect(late.project?.segments.map((s) => s.frames)).toEqual([117, 102]);
    expect(late.notes.join(' ')).toContain('silent for 2.10 s before its first word: "in": 45 on shot 1');
  });

  it('holds the slots its lines were asked for when it was not heard, and nothing where its sound is not heard', () => {
    const asked: ClipSpeech = { spans: [[0.07, 0.93], [1, 2.2]], heard: false, beats: { 0: { at: 0.07, to: 0.93 }, 1: { at: 1, to: 2.2 } } };
    const r = run(plan({ footage: CLIP, in: 'continue' }), asked);
    expect(r.project?.segments.map((s) => s.frames)).toEqual([70, 102]);
    expect(r.notes.join(' ')).toContain('as asked; run popost video speech-check to measure them');
    // Muted, or under a bed of its own sound, the shots keep their lengths.
    expect(run({ ...plan({ footage: CLIP, in: 'continue' }), shots: [{ footage: CLIP, audio: false }, { footage: CLIP, in: 'continue' }, { color: '#101014' }] }).project?.segments.map((s) => s.frames)).toEqual([29, 19, 102]);
    expect(run({ ...plan({ footage: CLIP, in: 'continue' }), beds: [{ footage: CLIP, shots: [1, 2] }] }).project?.segments.map((s) => s.frames)).toEqual([48, 102]);
  });

  it('is refused where a shot would start inside a word, leave words unheard, or play them twice, with the fix', () => {
    // 29 frames counted on the canvas instead of the clip: 1.21 s of it, inside the word from 1.0 s to 1.4 s.
    const inside = errors(run(plan({ footage: CLIP, in: 29 })).problems);
    expect(inside).toHaveLength(1);
    expect(inside[0]).toMatchObject({ at: 'shots[1].in', message: expect.stringContaining('inside a word heard from 1.00 s to 1.40 s') });
    expect(inside[0]?.fix).toContain('write "in": "continue" there');
    const late = errors(run({ ...plan({ footage: CLIP, in: 'continue' }), shots: [{ footage: CLIP, in: 13 }, { footage: CLIP, in: 'continue' }, { color: '#101014' }] }).problems);
    expect(late[0]).toMatchObject({ at: 'shots[0].in', message: expect.stringContaining('that speech would never be heard') });
    expect(late[0]?.fix).toContain('"in": 2 or earlier');
    const twice = errors(run(plan({ footage: CLIP, in: 0 })).problems);
    expect(twice[0]).toMatchObject({ at: 'shots[1].in', message: expect.stringContaining('it would be heard twice') });
    expect(twice[0]?.fix).toContain('"in": "continue" in shot 2');
    // A later "in" that skips the silence before the first word is fine.
    expect(errors(run({ ...plan({ footage: CLIP, in: 'continue' }), shots: [{ footage: CLIP, in: 2 }, { footage: CLIP, in: 'continue' }, { color: '#101014' }] }).problems)).toEqual([]);
  });

  it('is lengthened on top of a voice\'s re-flow, and the voice\'s lines after it move with it', () => {
    const voiced = { ...plan({ footage: CLIP, in: 'continue' }), captions: ['', '', 'three'], sound: 'assets/voice.m4a' };
    // The voice says beat 2 in 60 frames (64 with its tail, 16 fewer than the beat had); the clip's shots grow 69 frames.
    const r = retarget({ measure, text, beats, plan: voiced, footage, clipSpeech: { [CLIP]: heard }, spoken: { frames: [0, 0, 60] }, wordsFile: 'assets/voice.words.json' });
    expect(r.project?.segments.map((s) => s.frames)).toEqual([117, 86]);
    expect(r.timing?.starts[2]).toBe(129);
    expect(r.project?.tracks.find((t) => t.type === 'audio' && t.role === 'voice')).toMatchObject({ lines: [[129, 189]] });
  });
});

describe('lengths that follow a clip\'s speech in a fill', () => {
  /** What the build reads of the clip: its two lines on beats 0 and 1, heard at 0.1-1.4 s and 1.8-3.75 s. */
  const said: SaidClip = { lines: [{ at: 0.1, to: 1.4, beat: 0 }, { at: 1.8, to: 3.75, beat: 1 }], asked: [{ at: 0.07, to: 0.93, beat: 0 }, { at: 1, to: 1.53, beat: 1 }], words: words.map(([start, end], i) => ({ text: 'w' + i, start, end })), basis: 'measured' };
  const follow = (p: RetargetPlan) => retarget({ measure, text, beats, plan: p, footage, clipSpeech: { [CLIP]: heard }, said: { [CLIP]: said } });

  it('writes "follow" on the shots that sound the clip, each to the end of the line the reference says in it', () => {
    const r = follow({ ...plan({ footage: CLIP, in: 'continue' }), keepCuts: true });
    expect(errors(r.problems)).toEqual([]);
    const segments = r.project?.segments ?? [];
    // Shot 1 to the end of line 1 (1.4 s) and 0.2 s of air: 48 frames; shot 2 plays on to the end of what is said; shot 3 keeps the reference's 102.
    expect(segments.map((s) => [s.id, s.frames, s.follow, 'material' in s.base ? s.base.continues : undefined])).toEqual([['shot-01', undefined, { until: 1 }, undefined], ['shot-02', undefined, {}, true], ['shot-03', 102, undefined, undefined]]);
    expect(r.lengths).toEqual([48, 71, 102]);
    // The lines the clip says are placed by their beats, the others in the segment they start in.
    expect(r.project?.tracks.find((t): t is CaptionTrack => t.type === 'caption')?.cues.map((c) => c.during)).toEqual([{ beat: 0 }, { beat: 1 }, { segment: 'shot-03', from: 12, to: 92 }]);
    // video.json writes "in": "continue".
    expect((writtenProject(r.project as Project) as { segments: { base: Record<string, unknown> }[] }).segments[1]?.base).toEqual({ material: 'video-1', fit: 'cover', in: 'continue' });
    expect(r.notes.join(' ')).toContain('2 segment(s) last as long as their clips speak');
  });

  it('settles to the same lengths the build gives, and leaves fills without speech, or under a voice-over, as they were', () => {
    const r = follow({ ...plan({ footage: CLIP, in: 'continue' }), keepCuts: true });
    const info: Record<string, { width: number; height: number; fps: number; frames: number; hasAudio: boolean }> = { [CLIP]: { width: 72, height: 128, fps: 24, frames: 96, hasAudio: true } };
    const byId = Object.fromEntries((r.project?.materials ?? []).map((m) => [m.id, m.file]));
    const settled = settleProject(r.project as Project, { footage: Object.fromEntries(Object.entries(byId).map(([id, f]) => [id, info[f as string] as never])), said: { 'video-1': said } });
    expect([settled.problems, settled.project.segments.map((s) => s.frames)]).toEqual([[], r.lengths]);
    // Nothing known of what the clip says: the reference's lengths, held to the clip's speech as before.
    expect(run(plan({ footage: CLIP, in: 'continue' })).project).toEqual(retarget({ measure, text, beats, plan: plan({ footage: CLIP, in: 'continue' }), footage, clipSpeech: { [CLIP]: heard } }).project);
    expect(run(plan({ footage: CLIP, in: 'continue' })).project?.segments.some((s) => s.follow)).toBe(false);
    const voiced = retarget({ measure, text, beats, plan: { ...plan({ footage: CLIP, in: 'continue' }), sound: 'assets/voice.m4a' }, footage, clipSpeech: { [CLIP]: heard }, said: { [CLIP]: said }, spoken: { frames: [0, 0, 60] }, wordsFile: 'assets/voice.words.json' });
    expect(voiced.project?.segments.some((s) => s.follow)).toBe(false);
  });

  it('lets a shot that a speaking window fills last as long as the window speaks', () => {
    const r = follow({ shots: [{ color: '#000000' }, { scene: 'scenes/s.html', items: [{ video: CLIP, box: [0.6, 0.1, 0.3, 0.4] }] }, { color: '#101014' }], captions: ['', 'two', 'three'] });
    expect(r.project?.segments.map((s) => [s.id, s.frames, s.follow])).toEqual([['shot-01', 29, undefined], ['shot-02', undefined, { clip: 'shot-02-video-1' }], ['shot-03', 102, undefined]]);
    // The window plays the clip from its start: to 3.75 s and 0.2 s of air.
    expect(r.lengths).toEqual([29, 119, 102]);
  });

  it('gives each use of one take its own lines: a full-frame shot for the first line, a window for the next', () => {
    // Shot 1 shows the take full frame and the reference says line 1 in it; shot 2 shows other pictures with the take in a window, and says line 2.
    const r = follow({ shots: [{ footage: CLIP }, { scene: 'scenes/s.html', items: [{ video: CLIP, box: [0.6, 0.1, 0.3, 0.4] }] }, { color: '#101014' }], captions: ['one', 'two', 'three'] });
    expect(errors(r.problems)).toEqual([]);
    // Not to the end of the clip in shot 1 and from its start again in the window: the words of line 2 would be heard twice.
    expect(r.project?.segments.map((s) => [s.id, s.frames, s.follow])).toEqual([['shot-01', undefined, { until: 1 }], ['shot-02', undefined, { clip: 'shot-02-video-1', from: 2 }], ['shot-03', 102, undefined]]);
    // Shot 1: line 1 to 1.4 s and 0.2 s of air, 48 frames. The window starts 0.12 s before line 2 (1.68 s: frame 41 of
    // the clip, 1.708 s) and lasts to 3.75 s and the air: 67 frames.
    expect(r.lengths).toEqual([48, 67, 102]);
    const info = { width: 72, height: 128, fps: 24, frames: 96, hasAudio: true };
    const video = (r.project?.materials ?? []).find((m) => m.file === CLIP)?.id as string;
    const settled = settleProject(r.project as Project, { footage: { [video]: info }, said: { [video]: said } });
    expect([settled.problems, settled.project.segments.map((s) => s.frames)]).toEqual([[], r.lengths]);
    expect(settled.project.tracks.find((t) => t.id === 'shot-02-video-1')).toMatchObject({ in: 41 });
    // A plan that says where the window starts keeps its frame, and the full-frame shot still ends at its own line.
    const own = follow({ shots: [{ footage: CLIP }, { scene: 'scenes/s.html', items: [{ video: CLIP, in: 43, box: [0.6, 0.1, 0.3, 0.4] }] }, { color: '#101014' }], captions: ['one', 'two', 'three'] });
    expect(own.project?.segments.map((s) => s.follow)).toEqual([{ until: 1 }, { clip: 'shot-02-video-1' }, undefined]);
  });
});

const at = (...parts: string[]): string => path.join(rt.dir, ...parts);
const put = async (file: string, value: unknown): Promise<void> => { await mkdir(path.dirname(at(file)), { recursive: true }); await writeFile(at(file), typeof value === 'string' ? value : JSON.stringify(value)); };
const cli = async (...argv: string[]): Promise<number> => (await runCli(rt, ['video', ...argv])).code;

describe.skipIf(!ffmpeg)('template fill with a speaking clip over two shots (ffmpeg)', () => {
  it('refuses a cut inside a word, and with "continue" lengthens the shots, writes the source frame and keeps the clip whole', async () => {
    await put('ref/measure.json', measure);
    await put('ref/text.json', text);
    expect(await cli('template', 'save', 'ref', '--out', 'tpl', '--name', 'runs')).toBe(0);
    const clip = at('project', CLIP);
    await mkdir(path.dirname(clip), { recursive: true });
    await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc=s=72x128:r=24:d=4', '-f', 'lavfi', '-i', 'sine=frequency=300:duration=4', '-shortest', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', clip]);
    const lines = [{ speaker: 'host', text: 'one', at: 0.07, to: 0.93, beat: 0 }, { speaker: 'host', text: 'two', at: 1, to: 1.53, beat: 1 }];
    const measured = { videoSha256: sha256(await rt.fs.readFile(clip)), language: 'en', words: words.map(([start, end], i) => ({ text: 'w' + i, start, end })), spans: [[0.1, 1.4], [1.8, 3.75]], match: { script: 2, heard: 5, matched: 2, share: 1, missing: [], extra: [] }, lines: [{ at: 0.1, to: 1.4 }, { at: 1.8, to: 3.75 }] };
    await put('project/' + CLIP + '.speech.json', { version: 1, mode: 'native', speaker: 'host', text: 'one two', language: 'en-US', lines, videoSha256: measured.videoSha256, measured });
    await put('fill-frames.json', plan({ footage: CLIP, in: 29 }));
    expect(await cli('template', 'fill', 'tpl', '--fill', 'fill-frames.json', '--out', 'project')).toBe(2);
    expect(errors((rt.json() as { problems: Problem[] }).problems)[0]).toMatchObject({ at: 'shots[1].in', fix: expect.stringContaining('"in": "continue"') });
    await put('fill.json', plan({ footage: CLIP, in: 'continue' }));
    expect(await cli('template', 'check', 'tpl', '--fill', 'fill.json', '--assets', 'project')).toBe(0);
    expect(await cli('template', 'fill', 'tpl', '--fill', 'fill.json', '--out', 'project')).toBe(0);
    expect((rt.json() as { notes: string[] }).notes.join(' ')).toContain('1 segment(s) last as long as their clips speak ("follow" in video.json; the reference\'s length was only the estimate the clip was asked for): "shot-01" 1.60 s -> 3.97 s.');
    expect((rt.json() as { frames: number }).frames).toBe(221);
    const project = JSON.parse(await rt.fs.readText(at('project', 'video.json'))) as Project;
    // The clip's shots last to its last word (3.75 s) and 0.2 s of air: worked out again by every build.
    expect(project.segments.map((s) => [s.frames, s.follow, 'in' in s.base ? s.base.in : undefined])).toEqual([[undefined, {}, undefined], [102, undefined, undefined]]);
    // The lines the clip says are placed by their beats; the build puts them where they are heard.
    expect(project.tracks.find((t) => t.type === 'caption')).toMatchObject({ cues: [{ during: { beat: 0 } }, { during: { beat: 1 } }, { during: { segment: 'shot-03' } }] });
    // The clip speaks for 3.75 s in a 1.6 s shot of a 3 s reference: everything else holds, and the video is held to
    // the reference's length (project/check-length.ts) until the user's own length is recorded.
    const checked = await cli('check', 'project');
    expect([checked, (rt.json() as { problems: Problem[] }).problems.filter((p) => p.level === 'error').map((p) => p.at)]).toEqual([2, ['(length)']]);
    await put('project/production/length-asked.json', { version: 1, seconds: 221 / 30, asked: 'as long as the lines take' });
    expect([await cli('check', 'project'), (rt.json() as { problems: Problem[] }).problems.filter((p) => p.level === 'error')]).toEqual([0, []]);
    expect(rt.json()).toMatchObject({ frames: 221 });
    // The template's structure follows the lengthened shots.
    const structure = JSON.parse(await rt.fs.readText(at('project', 'reference.measure.json'))) as Measure;
    expect(structure.shots.map((s) => s.start)).toEqual([0, 72, 119]);
  }, 60_000);
});
