/**
 * Lengths that follow speech (types.ts Follow) and footage that plays on ("in": "continue"): a segment lasts to the end
 * of what its clip says, or of one of its lines, and a tail of air, never into the next line or past the clip; a run of
 * segments over one clip cuts at the clip's pauses. The pure part settles projects written by hand; the build reads a
 * small generated clip and its measured receipt.
 */
import { afterAll, describe, expect, it } from 'vitest';
import { sha256 } from '../../src/core/util';
import { createDiskRuntime } from '../../src/testing/disk';
import { runCli } from '../../src/testing/memory';
import { hasFfmpeg, runFfmpegOk } from '../../src/video/media/ffmpeg';
import { readSaid } from '../../src/video/project/said';
import { parseProject } from '../../src/video/project/schema';
import { speechPlayedTwice } from '../../src/video/project/check-speech-twice';
import { placeWords } from '../../src/video/project/said';
import { settleProject, type SaidTable } from '../../src/video/timeline/follow';
import { resolve } from '../../src/video/timeline/resolve';
import type { FootageInfo, Project, Segment } from '../../src/video/types';

const rt = await createDiskRuntime();
afterAll(async () => { await rt.cleanup(); });
const ffmpeg = await hasFfmpeg(rt);

/** A 6 s clip at 24 fps whose three lines were heard at 0.1-1.4, 1.8-2.6 and 3.0-4.5 s. */
const footage: Record<string, FootageInfo> = { talk: { width: 64, height: 36, fps: 24, frames: 144, hasAudio: true } };
const asked = [{ at: 0, to: 1.5, beat: 4 }, { at: 1.6, to: 2.8, beat: 5 }, { at: 2.9, to: 4.6, beat: 6 }];
const said: SaidTable = { talk: { lines: [{ at: 0.1, to: 1.4, beat: 4 }, { at: 1.8, to: 2.6, beat: 5 }, { at: 3, to: 4.5, beat: 6 }], asked, words: [{ text: 'a', start: 0.1, end: 1.4 }, { text: 'b', start: 1.8, end: 2.6 }, { text: 'c', start: 3, end: 4.5 }], basis: 'measured' } };
const project = (segments: unknown[], tracks: unknown[] = []): Project => {
  const parsed = parseProject({ version: 1, canvas: { width: 64, height: 36, fps: 30 }, materials: [{ id: 'talk', kind: 'video', file: 'assets/talk.mp4' }, { id: 'pic', kind: 'image', file: 'a.png' }], segments, tracks });
  if (!parsed.project) throw new Error(JSON.stringify(parsed.problems));
  return parsed.project;
};
const frames = (p: Project): (number | undefined)[] => p.segments.map((s) => s.frames);
const ins = (p: Project): (number | undefined)[] => p.segments.map((s: Segment) => ('material' in s.base ? s.base.in : undefined));

describe('a length that follows speech', () => {
  it('leaves a project with fixed lengths as it is, the same object', () => {
    const fixed = project([{ id: 'a', frames: 30, base: { material: 'talk', in: 12 } }]);
    const r = settleProject(fixed, { footage, said });
    expect(r.project).toBe(fixed);
    expect(r.problems).toEqual([]);
  });

  it('lasts to the last word and a tail of air, never past the clip', () => {
    // 4.5 s and 6 frames of air at 30 fps: 141 frames; from "in" 24 (1 s) on: 111.
    expect(frames(settleProject(project([{ id: 'a', follow: {}, base: { material: 'talk' } }]), { footage, said }).project)).toEqual([141]);
    expect(frames(settleProject(project([{ id: 'a', follow: { tail: 0 }, base: { material: 'talk', in: 24 } }]), { footage, said }).project)).toEqual([105]);
    // At half speed the speech takes twice as long; a tail of 3 s stops at the clip's end (6 s, 180 frames).
    expect(frames(settleProject(project([{ id: 'a', follow: { tail: 90 }, base: { material: 'talk', speed: 0.5 } }]), { footage, said }).project)).toEqual([360]);
    expect(frames(settleProject(project([{ id: 'a', follow: { tail: 90 }, base: { material: 'talk' } }]), { footage, said }).project)).toEqual([180]);
  });

  it('cuts a clip spread over segments at its own pauses: each segment to the end of a line, the next playing on from there', () => {
    const p = project([
      { id: 's1', follow: { until: 1 }, base: { material: 'talk', overlay: { scene: 'scenes/a.html' } } },
      { id: 's2', follow: { until: 2, tail: 3 }, base: { material: 'talk', in: 'continue', overlay: { scene: 'scenes/b.html' } } },
      { id: 's3', follow: {}, base: { material: 'talk', in: 'continue' } },
      { id: 'card', frames: 45, base: { color: '#101014' } },
    ]);
    const r = settleProject(p, { footage, said });
    expect(r.problems).toEqual([]);
    // Line 1 ends at 1.4 s: 42 frames and 6 of air, so the clip's frame 38 (1.58 s) is next. Line 2 ends at 2.6 s and
    // 3 frames of air: 34 frames, the clip on at its frame 65 (2.71 s). Line 3 to 4.5 s and air: 60. The cuts lie in the
    // pauses (1.4-1.8 s, 2.6-3.0 s), and the source plays on without a jump.
    expect(frames(r.project)).toEqual([48, 34, 60, 45]);
    expect(ins(r.project)).toEqual([undefined, 38, 65, undefined]);
    // A pause shorter than the tail: the cut is where the next line starts, not inside it.
    const close: SaidTable = { talk: { ...said.talk!, lines: [{ at: 0.1, to: 1.4 }, { at: 1.5, to: 2 }], asked: [null, null] } };
    expect(frames(settleProject(project([{ id: 's1', follow: { until: 1 }, base: { material: 'talk' } }]), { footage, said: close }).project)).toEqual([45]);
    // The project as written keeps "follow" and "continue"; only the settled copy has numbers.
    expect(p.segments[1]?.frames).toBeUndefined();
    expect('material' in p.segments[1]!.base && p.segments[1]!.base.continues).toBe(true);
  });

  it('follows the clip of a window placed in the segment, from where the window starts', () => {
    const p = project([{ id: 'w', follow: { clip: 'win' }, base: { scene: 'scenes/w.html' } }], [{ id: 'win', type: 'video', material: 'talk', box: [0.6, 0.1, 0.3, 0.5], during: { segment: 'w', from: 10 } }]);
    expect(frames(settleProject(p, { footage, said }).project)).toEqual([151]);
  });

  it('starts a use at a line ("from"): at its first word less a short lead, never inside the words before', () => {
    // Line 2 is heard 1.8-2.6 s: the clip starts 0.12 s before it (1.68 s, its frame 41 at 24 fps: 1.708 s) and the
    // segment lasts to 2.6 s and 6 frames of air, whatever "in" the base had.
    const p = project([{ id: 'a', follow: { from: 2, until: 2 }, base: { material: 'talk', in: 3 } }]);
    const r = settleProject(p, { footage, said });
    expect([r.problems, frames(r.project), ins(r.project)]).toEqual([[], [33], [41]]);
    // A pause shorter than the lead: from the end of the line before, not inside it.
    const close: SaidTable = { talk: { ...said.talk!, lines: [{ at: 0.1, to: 1.4 }, { at: 1.45, to: 2 }], asked: [null, null] } };
    expect(ins(settleProject(project([{ id: 'a', follow: { from: 2 }, base: { material: 'talk' } }]), { footage, said: close }).project)).toEqual([34]);
    // A window: its track starts at the line, and the segment lasts from where the window is placed to the line's end.
    const w = project([{ id: 'w', follow: { clip: 'win', from: 3 }, base: { scene: 'scenes/w.html' } }], [{ id: 'win', type: 'video', material: 'talk', box: [0.6, 0.1, 0.3, 0.5], during: { segment: 'w' } }]);
    const rw = settleProject(w, { footage, said });
    // Line 3 from 3.0 s: the clip's frame 70 (2.917 s); to 4.5 s and the air: 54 frames.
    expect([rw.problems, frames(rw.project), rw.project.tracks.map((t) => (t.type === 'video' ? t.in : undefined))]).toEqual([[], [54], [70]]);
    expect(w.tracks[0]).not.toHaveProperty('in');
  });

  it('one take over a full-frame segment and a window: each plays its own line, no word twice', () => {
    const p = project(
      [{ id: 'full', follow: { until: 1 }, base: { material: 'talk' } }, { id: 'broll', follow: { clip: 'win', from: 2 }, base: { scene: 'scenes/w.html' } }],
      [{ id: 'win', type: 'video', material: 'talk', box: [0.6, 0.1, 0.3, 0.5], during: { segment: 'broll' } }],
    );
    const r = settleProject(p, { footage, said });
    // "full" plays 0-1.6 s of the take; the window plays it from 1.708 s to its last word (4.5 s) and the air.
    expect([r.problems, frames(r.project)]).toEqual([[], [48, 90]]);
    const facts = { talk: { ...footage.talk!, speech: [[0.1, 1.4], [1.8, 2.6], [3, 4.5]] as [number, number][], speechBasis: 'measured' as const } };
    expect(speechPlayedTwice(resolve(r.project, facts), r.project, facts)).toEqual([]);
  });

  it('never follows "until" a line into words the clip says besides its lines', () => {
    // The file ends with the first words of another line (2.7-3.1 s), 0.1 s after its own line.
    const more: SaidTable = { talk: { lines: [{ at: 0.1, to: 2.6 }], asked: [null], words: [{ text: 'a', start: 0.1, end: 2.6 }, { text: 'b', start: 2.7, end: 3.1 }], basis: 'measured', besides: [[2.7, 3.1]] } };
    // To 2.6 s and no further than 2.7 s (81 frames), not the 84 a tail of 0.2 s would take; without "until" the clip is heard whole.
    expect(frames(settleProject(project([{ id: 'a', follow: { until: 1 }, base: { material: 'talk' } }]), { footage, said: more }).project)).toEqual([81]);
    expect(frames(settleProject(project([{ id: 'a', follow: {}, base: { material: 'talk' } }]), { footage, said: more }).project)).toEqual([99]);
  });

  it('says what it cannot follow, and once that it follows slots that were asked for, not heard', () => {
    const bad = project([
      { id: 'a', frames: 30, follow: {}, base: { material: 'talk' } },
      { id: 'b', follow: {}, base: { material: 'pic' } },
      { id: 'e', frames: 10, base: { material: 'talk', in: 'continue' } },
      { id: 'c', follow: { clip: 'nope' }, base: { color: '#000' } },
      { id: 'd', follow: { until: 9 }, base: { material: 'talk' } },
    ]);
    const r = settleProject(bad, { footage, said });
    expect(r.problems.map((p) => p.at)).toEqual(['segments[0].frames', 'segments[1].follow', 'segments[2].base.in', 'segments[3].follow.clip', 'segments[4].follow']);
    expect(r.problems[4]?.message).toContain('"until": 9, and the clip has 3 lines');
    expect(settleProject(project([{ id: 'a', follow: {}, base: { material: 'talk' } }]), { footage, said: {} }).problems[0]?.message).toContain('has no speech receipt');
    const slots = settleProject(project([{ id: 'a', follow: {}, base: { material: 'talk' } }, { id: 'b', follow: {}, base: { material: 'talk' } }]), { footage, said: { talk: { ...said.talk!, lines: asked, words: [], basis: 'asked' } } });
    expect(slots.problems).toMatchObject([{ level: 'warning', at: 'segments', message: expect.stringContaining('asked for') }]);
  });
});

describe('the speech of one clip played twice', () => {
  const facts = { talk: { ...footage.talk!, speech: [[0.1, 1.4], [1.8, 2.6], [3, 4.5]] as [number, number][], speechBasis: 'measured' as const } };
  const twice = (p: Project) => speechPlayedTwice(resolve(p, facts), p, facts);
  const win = (o: Record<string, unknown> = {}) => [{ id: 'win', type: 'video', material: 'talk', box: [0.6, 0.1, 0.3, 0.5], during: { segment: 'broll' }, ...o }];

  it('refuses two uses whose source ranges overlap in speech, naming both', () => {
    // The full-frame segment plays the take to 3 s (lines 1 and 2); the window, in a later segment, plays it from 1.5 s: line 2 again.
    const p = project([{ id: 'full', frames: 90, base: { material: 'talk' } }, { id: 'card', frames: 30, base: { color: '#101014' } }, { id: 'broll', frames: 60, base: { scene: 'scenes/w.html' } }], win({ in: 36 }));
    const found = twice(p);
    expect(found.map((x) => [x.level, x.at])).toEqual([['error', 'tracks.win']]);
    expect(found[0]?.message).toBe('"full" and "win" both play the same speech of "assets/talk.mp4": 1.80-2.60 s of the clip is heard at 0.00 s of the video in "full" (which plays 0.00-3.00 s of it) and again at 4.00 s in "win" (which plays 1.50-3.50 s), so the video says those words twice.');
    expect(found[0]?.fix).toContain('"follow": { "from": <its first line>, "until": <its last line> }');
    expect(found[0]?.fix).toContain('start "win" at "in": 63 (frames of the clip)');
  });

  it('passes uses that play different lines, a use without sound, and a look at a silence twice', () => {
    expect(twice(project([{ id: 'full', frames: 48, base: { material: 'talk' } }, { id: 'card', frames: 30, base: { color: '#101014' } }, { id: 'broll', frames: 60, base: { scene: 'scenes/w.html' } }], win({ in: 41 })))).toEqual([]);
    expect(twice(project([{ id: 'full', frames: 90, base: { material: 'talk' } }, { id: 'card', frames: 30, base: { color: '#101014' } }, { id: 'broll', frames: 60, base: { scene: 'scenes/w.html' } }], win({ in: 36, audio: false })))).toEqual([]);
    // Both show the pause after line 1 (1.4-1.8 s) and nothing said.
    expect(twice(project([{ id: 'full', frames: 51, base: { material: 'talk' } }, { id: 'card', frames: 30, base: { color: '#101014' } }, { id: 'broll', frames: 9, base: { scene: 'scenes/w.html' } }], win({ in: 34 })))).toEqual([]);
  });
});

describe('the heard words sorted to the lines of a script', () => {
  const w = (text: string, start: number, end: number) => ({ text, start, end });

  it('ends a line after its last word though it was heard as another, and keeps words of no line apart', () => {
    // Line 1's last word is misheard ("sea" for "see"); after a pause the file goes on with the start of another line.
    const words = [w('Now', 0.1, 0.3), w('you', 0.3, 0.5), w('sea', 0.5, 0.9), w('And', 1.5, 1.7), w('then', 1.7, 2)];
    expect(placeWords(['Now you see.'], words)).toEqual({ times: [{ at: 0.1, to: 0.9 }], besides: [[1.5, 2]] });
    // Two lines: a word heard differently between them goes to the line whose word it stands for.
    const two = [w('Now', 0.1, 0.3), w('you', 0.3, 0.5), w('sea', 0.5, 0.9), w('It', 1.5, 1.6), w('works', 1.6, 2)];
    expect(placeWords(['Now you see.', 'It works.'], two)).toEqual({ times: [{ at: 0.1, to: 0.9 }, { at: 1.5, to: 2 }], besides: [] });
    // A line none of whose words was heard has no time.
    expect(placeWords(['Now you see.', 'Good night.'], words.slice(0, 3)).times).toEqual([{ at: 0.1, to: 0.9 }, null]);
  });
});

describe('a span placed by a line a clip says', () => {
  const run = (tracks: unknown[], speech = said) => settleProject(project([
    { id: 's1', follow: { until: 1 }, base: { material: 'talk' } },
    { id: 's2', follow: {}, base: { material: 'talk', in: 'continue' } },
    { id: 'w', follow: { clip: 'win' }, base: { scene: 'scenes/w.html' } },
  ], [{ id: 'win', type: 'video', material: 'talk', box: [0.6, 0.1, 0.3, 0.5], in: 24, during: { segment: 'w' } }, ...tracks]), { footage, said: speech });
  const caption = (cues: unknown[]) => ({ id: 'cap', type: 'caption', box: [0.1, 0.8, 0.8, 0.1], cues });

  it('lies where the clip that says it is heard, and moves with the lengths that follow speech', () => {
    // s1: 48 frames; s2 plays on at the clip's frame 38 (1.583 s) to 4.5 s and air: 94; the window from 1 s: 111.
    const r = run([caption([{ text: 'one', during: { beat: 4 } }, { text: 'two', during: { beat: 5, hold: 30 } }, { text: 'three', during: { beat: 6 } }]), { id: 'tag', type: 'text', text: 'c', box: [0, 0, 0.2, 0.1], during: { line: 3, of: 'win', lead: 3 } }]);
    expect(r.problems).toEqual([]);
    expect(r.project.segments.map((s) => s.frames)).toEqual([48, 94, 111]);
    const cues = r.project.tracks.find((t) => t.type === 'caption');
    // Beat 5 (1.8-2.6 s of the clip) in s2, which shows the clip from 1.583 s: frames 7-31 of s2, held 30 frames more but
    // not into the next caption (beat 6 at 3.0 s: frame 43).
    expect(cues?.type === 'caption' && cues.cues.map((c) => c.during)).toEqual([{ segment: 's1', from: 3, to: 42 }, { segment: 's2', from: 7, to: 43 }, { segment: 's2', from: 43, to: 88 }]);
    // Line 3 of the window's clip (3.0-4.5 s, the window from 1 s at frame 141): 60-105 of segment w, 3 frames earlier.
    const tag = r.project.tracks.find((t) => t.id === 'tag');
    expect(tag?.type === 'text' && tag.during).toEqual({ segment: 'w', from: 57, to: 105 });
  });

  it('is placed at the slot its line was asked for when the clip was not heard saying it, and says so once', () => {
    const quiet: SaidTable = { talk: { ...said.talk!, lines: [said.talk!.lines[0]!, null, said.talk!.lines[2]!] } };
    const r = run([caption([{ text: 'two', during: { beat: 5 } }])], quiet);
    expect(r.problems).toMatchObject([{ level: 'warning', at: 'tracks', message: expect.stringContaining('beat 5') }]);
  });

  it('names a beat no clip says, a line the clip does not have, and a play that does not exist', () => {
    const r = run([caption([{ text: 'x', during: { beat: 40 } }, { text: 'y', during: { line: 9, of: 'win' } }, { text: 'z', during: { line: 1, of: 'nope' } }])]);
    expect(r.problems.map((p) => p.at)).toEqual(['tracks[1].cues[0].during.beat', 'tracks[1].cues[1].during.line', 'tracks[1].cues[2].during.of']);
    expect(r.problems[0]?.message).toContain('no clip of the project says it');
  });
});

describe('what a clip says, on a host that holds its media by their hash', () => {
  // The hosted Studio and the check of a cloud save: the clip is in a store, known by size and hash, and never read.
  const receipt = (videoSha256: string) => JSON.stringify({
    version: 1, mode: 'native', speaker: 'host', text: 'one two three', videoSha256,
    lines: [{ speaker: 'host', text: 'one two', at: 0, to: 1.5, beat: 4 }, { speaker: 'host', text: 'three', at: 2, to: 3, beat: 5 }],
    measured: { videoSha256, language: 'en', words: [{ text: 'one', start: 0.2, end: 0.7 }, { text: 'two', start: 0.8, end: 1.3 }, { text: 'three', start: 2.2, end: 3.2 }], spans: [[0.2, 1.3], [2.2, 3.2]] },
  });
  const host = async (name: string, known: string | undefined): Promise<{ dir: string; rt: typeof rt }> => {
    const dir = rt.path.join(rt.dir, name), clip = rt.path.join(dir, 'assets', 'talk.mp4');
    await rt.fs.mkdir(rt.path.join(dir, 'assets'));
    await rt.fs.writeFile(clip + '.speech.json', receipt('a'.repeat(64)));
    const unread = async (file: string): Promise<Uint8Array> => { if (file === clip) throw new Error('the clip is not read'); return rt.fs.readFile(file); };
    return { dir, rt: { ...rt, fs: { ...rt.fs, readFile: unread, ...(known ? { sha256: async (file: string) => (file === clip ? known : undefined) } : {}) } } };
  };
  const one = project([{ id: 'x', frames: 1, base: { color: '#000' } }]);

  it('takes the measured times when the hash the host knows is the receipt\'s', async () => {
    const h = await host('known', 'a'.repeat(64));
    expect((await readSaid(h.rt, h.dir, one)).talk).toMatchObject({ basis: 'measured', lines: [{ at: 0.2, to: 1.3, beat: 4 }, { at: 2.2, to: 3.2, beat: 5 }] });
  });

  it('falls back to the asked slots for a clip of other bytes, and for one whose hash nobody knows', async () => {
    const other = await host('other', 'b'.repeat(64)), unknown = await host('unknown', undefined);
    expect((await readSaid(other.rt, other.dir, one)).talk).toMatchObject({ basis: 'asked', lines: [{ at: 0, to: 1.5 }, { at: 2, to: 3 }] });
    expect((await readSaid(unknown.rt, unknown.dir, one)).talk).toMatchObject({ basis: 'asked' });
  });
});

describe.skipIf(!ffmpeg)('the build of a project whose lengths follow speech', () => {
  it('reads what the clip says from its measured receipt, and check, render and the rest see plain numbers', async () => {
    const dir = rt.path.join(rt.dir, 'p');
    await rt.fs.mkdir(rt.path.join(dir, 'assets'));
    const clip = rt.path.join(dir, 'assets', 'talk.mp4');
    await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=gray:s=64x36:r=24:d=6', '-f', 'lavfi', '-i', 'sine=frequency=300:duration=6', '-shortest', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', clip]);
    const videoSha256 = sha256(await rt.fs.readFile(clip));
    const lines = [{ speaker: 'host', text: 'one two', at: 0, to: 1.5, beat: 4 }, { speaker: 'host', text: 'three', at: 2, to: 3, beat: 5 }];
    const words = [{ text: 'one', start: 0.2, end: 0.7 }, { text: 'two', start: 0.8, end: 1.3 }, { text: 'three', start: 2.2, end: 3.2 }];
    const measured = { videoSha256, language: 'en', words, spans: [[0.2, 1.3], [2.2, 3.2]], match: { script: 3, heard: 3, matched: 3, share: 1, missing: [], extra: [] }, lines: [{ at: 0.2, to: 1.3 }, { at: 2.2, to: 3.2 }] };
    await rt.fs.writeFile(clip + '.speech.json', JSON.stringify({ version: 1, mode: 'native', speaker: 'host', text: 'one two three', lines, videoSha256, measured }));
    const said = await readSaid(rt, dir, project([{ id: 'x', frames: 1, base: { color: '#000' } }]));
    expect(said.talk).toMatchObject({ basis: 'measured', lines: [{ at: 0.2, to: 1.3, beat: 4, text: 'one two' }, { at: 2.2, to: 3.2, beat: 5 }] });
    await rt.fs.writeFile(rt.path.join(dir, 'video.json'), JSON.stringify({
      version: 1, canvas: { width: 64, height: 36, fps: 30 }, materials: [{ id: 'talk', kind: 'video', file: 'assets/talk.mp4' }],
      segments: [{ id: 's1', follow: { until: 1 }, base: { material: 'talk' } }, { id: 's2', follow: {}, base: { material: 'talk', in: 'continue' } }],
    }));
    expect((await runCli(rt, ['video', 'check', dir])).code).toBe(0);
    // Line 1 ends at 1.3 s and 6 frames of air: 45 frames; line 2 from there to 3.2 s and air: 57.
    expect(rt.json()).toMatchObject({ ok: true, frames: 102, segments: 2 });
  });
});
