/**
 * A window that moves (types.ts WindowMove): a picture or video item whose box, corner radius and mask change over
 * time, the picture fitted to the box of every frame. The schema and the checks, the box as a function of the frame
 * (presets/window.ts), an item that runs on through several segments, the checks of its subject while it moves, and
 * rendered frames measured against the interpolation.
 */
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createDiskRuntime, hasChrome } from '../../src/testing/disk';
import { extractSize } from '../../src/video/compile/footage';
import { hasFfmpeg, runFfmpegOk } from '../../src/video/media/ffmpeg';
import { boxAt, mainBox, moveFrames, windowAt } from '../../src/video/presets/window';
import { checkProject } from '../../src/video/project/check';
import { subjectProblems, subjectWindows, windowFrames } from '../../src/video/project/check-subject';
import { parseProject } from '../../src/video/project/schema';
import { openRenderer } from '../../src/video/render/index';
import { windowSheet } from '../../src/video/render/window-sheet';
import { shotItemProblems } from '../../src/video/retarget/items';
import { windowOf } from '../../src/video/timeline/clock';
import { settleProject, type SaidTable } from '../../src/video/timeline/follow';
import { resolve } from '../../src/video/timeline/resolve';
import type { Box, FootageInfo, Problem, Project, ResolvedItem, Subject, WindowMove } from '../../src/video/types';
import { decodePng, isNear, pixelAt, pixelsWhere, playedAndJumped, type Rgb } from './make-fixtures';

const W = 320, H = 180;
const CLIP: FootageInfo = { width: 160, height: 90, fps: 30, frames: 150, hasAudio: false };
/** A circle of 60 px at the top right of the 320x180 canvas (equal pixels, not equal fractions). */
const BUBBLE: Box = [0.75, 0.1, 0.1875, 1 / 3];
const PANEL: Box = [0.05, 0.1, 0.4, 0.8];

/**
 * Three segments of 30, 30 and 40 frames over a black ground; the item "host" starts full frame in the first, becomes
 * a bubble on its frames 6..18, and on the cut into the third segment grows into a rounded panel on the left.
 */
const project = (moves?: unknown[], item: Record<string, unknown> = {}): unknown => ({
  version: 1, canvas: { width: W, height: H, fps: 30 },
  materials: [{ id: 'host', kind: 'video', file: 'assets/host.mp4' }],
  segments: [{ id: 'a', frames: 30, base: { color: '#000000' } }, { id: 'b', frames: 30, base: { color: '#000000' } }, { id: 'c', frames: 40, base: { color: '#000000' } }],
  tracks: [{
    id: 'host', type: 'video', material: 'host', fit: 'cover', box: [0, 0, 1, 1], during: { segment: 'a', through: 'c' },
    moves: moves ?? [{ from: 6, to: 18, box: BUBBLE, mask: 'ellipse' }, { segment: 'c', from: -8, to: 0, box: PANEL, radius: 0.1, ease: 'linear' }],
    ...item,
  }],
});
const parsed = (json: unknown): Project => {
  const p = parseProject(json);
  if (!p.project) throw new Error(JSON.stringify(p.problems));
  return p.project;
};
const problemsOf = (json: unknown): Problem[] => checkProject(parsed(json), { footage: { host: CLIP } });
const at = (problems: Problem[], where: string, level: Problem['level'] = 'error'): Problem => {
  const p = problems.find((x) => x.at === where && x.level === level);
  if (!p) throw new Error('No ' + level + ' at ' + where + ' among: ' + JSON.stringify(problems, null, 1));
  return p;
};
const host = (json: unknown = project()): ResolvedItem => resolve(parsed(json), { host: CLIP }).items[0] as ResolvedItem;
const r3 = (b: readonly number[]): number[] => b.map((v) => Math.round(v * 1000) / 1000);

describe('a window that moves: video.json', () => {
  it('parses moves on a video and an image item, and an old project stays as it was', () => {
    expect(parseProject(project()).problems).toEqual([]);
    const still = parsed({ ...(project() as object), tracks: [{ id: 'w', type: 'video', material: 'host', box: [0.1, 0.1, 0.3, 0.3], radius: 0.2, during: { segment: 'a' } }] });
    const item = resolve(still, { host: CLIP }).items[0] as ResolvedItem;
    expect(item.moves).toBeUndefined();
    expect(windowAt(item, 5)).toBeUndefined();
    expect(boxAt(item, 5)).toEqual([0.1, 0.1, 0.3, 0.3]);
  });

  it('refuses a move that is not one, and names an unknown key', () => {
    const errors = (moves: unknown[]): string[] => parseProject(project(moves)).problems.filter((p) => p.level === 'error').map((p) => p.at);
    expect(errors([{ from: 0, to: 10, box: [0, 0, 0.5] }])).toEqual(['tracks[0].moves[0].box']);
    expect(errors([{ from: 0, to: 10, box: BUBBLE, mask: 'circle' }])).toEqual(['tracks[0].moves[0].mask']);
    expect(errors([{ from: 0, to: 10, box: BUBBLE, radius: 0.8 }])).toEqual(['tracks[0].moves[0].radius']);
    expect(errors([{ from: 0.5, to: 10, box: BUBBLE }])).toEqual(['tracks[0].moves[0].from']);
    expect(at(parseProject(project([{ from: 0, to: 10, box: BUBBLE, scale: 2 }])).problems, 'tracks[0].moves[0].scale', 'warning').message).toContain('Unknown field');
  });

  it('holds the moves to their order, their item and the canvas', () => {
    expect(problemsOf(project())).toEqual([]);
    expect(at(problemsOf(project([{ from: 10, to: 10, box: BUBBLE }])), 'tracks[0].moves[0].to').fix).toContain('larger than "from"');
    expect(at(problemsOf(project([{ from: 0, to: 20, box: BUBBLE }, { from: 12, to: 30, box: PANEL }])), 'tracks[0].moves[1].from').message).toContain('before move 0 ends');
    expect(at(problemsOf(project([{ from: 100, to: 120, box: BUBBLE }])), 'tracks[0].moves[0].from').message).toContain('never seen');
    expect(at(problemsOf(project([{ from: -4, to: 8, box: BUBBLE }])), 'tracks[0].moves[0].from').fix).toContain('"segment"');
    expect(at(problemsOf(project([{ segment: 'nope', from: 0, to: 8, box: BUBBLE }])), 'tracks[0].moves[0].segment').allowed).toEqual(['a', 'b', 'c']);
    // A move that leaves the canvas or collapses to nothing is an error; partly outside, a warning.
    expect(at(problemsOf(project([{ from: 0, to: 8, box: [1.1, 0.2, 0.3, 0.3] }])), 'tracks[0].moves[0].box').message).toContain('wholly outside the canvas');
    expect(at(problemsOf(project([{ from: 0, to: 8, box: [0.5, 0.5, 0.005, 0.3] }])), 'tracks[0].moves[0].box').message).toContain('collapses to nothing');
    expect(at(problemsOf(project([{ from: 0, to: 8, box: [0.9, 0.2, 0.3, 0.3] }])), 'tracks[0].moves[0].box', 'warning').message).toContain('reaches outside');
  });

  it('a span runs through a later segment, whatever the lengths between', () => {
    const item = host();
    expect([item.start, item.end]).toEqual([0, 100]);
    expect(at(problemsOf(project(undefined, { during: { segment: 'b', through: 'a' } })), 'tracks[0].during.through').message).toContain('comes before');
    expect(at(problemsOf(project(undefined, { during: { segment: 'a', through: 'c', to: 50 } })), 'tracks[0].during.to').message).toContain('"to" and "through"');
    expect(at(problemsOf(project(undefined, { during: { segment: 'a', through: 'z' } })), 'tracks[0].during.through').allowed).toEqual(['a', 'b', 'c']);
  });

  it('a fill takes moves on an item of a shot, counted from the item', () => {
    const item = (moves: unknown): Record<string, unknown> => ({ scene: 'scenes/a.html', items: [{ video: 'assets/host.mp4', box: [0, 0, 1, 1], moves }] });
    expect(shotItemProblems(item([{ from: 0, to: 12, box: BUBBLE, mask: 'ellipse' }]), 'shots[1]')).toEqual([]);
    expect(shotItemProblems(item([{ from: 0, to: 12, box: BUBBLE, segment: 'a' }]), 'shots[1]').map((p) => p.at)).toEqual(['shots[1].items[0].moves[0].segment']);
    expect(shotItemProblems(item([{ from: 0, box: BUBBLE }]), 'shots[1]').map((p) => p.at)).toEqual(['shots[1].items[0].moves[0]']);
    expect(shotItemProblems(item({}), 'shots[1]').map((p) => p.at)).toEqual(['shots[1].items[0].moves']);
  });
});

describe('a window that moves: the box of a frame', () => {
  it('rests in its own box, travels eased on from .. to, and rests where the move ended', () => {
    const item = host();
    // Move 0 counts from the item's start; move 1 from the start of segment "c" (frame 60), 8 frames before it.
    expect(item.moves?.map((m) => [m.from, m.to, m.ease])).toEqual([[6, 18, 'in-out'], [52, 60, 'linear']]);
    expect(boxAt(item, 0)).toEqual([0, 0, 1, 1]);
    expect(boxAt(item, 6)).toEqual([0, 0, 1, 1]);
    // Half way through an in-out move the box is half way.
    expect(r3(boxAt(item, 12))).toEqual(r3(BUBBLE.map((v, i) => ([0, 0, 1, 1][i] as number + v) / 2)));
    // A quarter of the way in time is 4 * 0.25^3 = 1/16 of the way there.
    expect(r3(boxAt(item, 9))).toEqual(r3(BUBBLE.map((v, i) => { const a = [0, 0, 1, 1][i] as number; return a + (v - a) / 16; })));
    expect(r3(boxAt(item, 18))).toEqual(r3(BUBBLE));
    expect(r3(boxAt(item, 40))).toEqual(r3(BUBBLE));
    expect(r3(boxAt(item, 56))).toEqual(r3(BUBBLE.map((v, i) => (v + (PANEL[i] as number)) / 2)));
    expect(r3(boxAt(item, 60))).toEqual(r3(PANEL));
    expect(r3(boxAt(item, 99))).toEqual(r3(PANEL));
  });

  it('the corners go from square to a circle to a rounded rectangle, in pixels of the canvas', () => {
    const item = host();
    const corner = (n: number): number[] => { const c = windowAt(item, n)?.corner ?? [0, 0]; return [Math.round(c[0] * W * 100) / 100, Math.round(c[1] * H * 100) / 100]; };
    expect(corner(0)).toEqual([0, 0]);
    // The bubble is 60 x 60 px: its ellipse has radii of 30 px each way, a circle.
    expect(corner(18)).toEqual([30, 30]);
    expect(corner(12)).toEqual([15, 15]);
    // The panel is 128 x 144 px: radius 0.1 of its smaller side is 12.8 px both ways.
    expect(corner(60)).toEqual([12.8, 12.8]);
  });

  it('wears its border as a window and none as the full frame', () => {
    const item = host();
    expect([0, 6, 12, 18, 40, 56, 99].map((n) => windowAt(item, n)?.ring)).toEqual([0, 0, 0.5, 1, 1, 1, 1]);
  });

  it('what a move leaves out stays: a box alone keeps the circle, a radius alone ends the mask, "none" takes it off', () => {
    const lower: Box = [0.75, 0.6, 0.1875, 1 / 3];
    const corners = (moves: WindowMove[]): number[][] => (host(project(moves)).moves ?? []).map((m) => m.corner[1].map((v, i) => Math.round(v * (i ? H : W) * 10) / 10));
    expect(corners([{ from: 0, to: 5, box: BUBBLE, mask: 'ellipse' }, { from: 10, to: 15, box: lower }])).toEqual([[30, 30], [30, 30]]);
    expect(corners([{ from: 0, to: 5, box: BUBBLE, mask: 'ellipse' }, { from: 10, to: 15, box: lower, radius: 0.2 }])).toEqual([[30, 30], [12, 12]]);
    expect(corners([{ from: 0, to: 5, box: BUBBLE, mask: 'ellipse' }, { from: 10, to: 15, box: lower, mask: 'none' }])).toEqual([[30, 30], [0, 0]]);
  });

  it('the box it rests in longest stands for it where one box is asked for', () => {
    const moves: WindowMove[] = [{ from: 0, to: 14, box: BUBBLE, mask: 'ellipse' }, { from: 178, to: 190, box: PANEL }];
    expect(mainBox([0, 0, 1, 1], moves, 190)).toEqual(BUBBLE);
    expect(mainBox([0, 0, 1, 1], moves, 600)).toEqual(PANEL);
    expect(mainBox([0, 0, 1, 1], moves)).toEqual(PANEL);
    expect(mainBox(PANEL, undefined)).toEqual(PANEL);
  });

  it('footage is extracted as large as the largest box the window rests in', () => {
    const big = { width: 1920, height: 1080 };
    const r = resolve(parsed(project([{ from: 6, to: 18, box: BUBBLE, mask: 'ellipse' }], { box: [0.1, 0.1, 0.5, 0.5] })), { host: CLIP });
    expect(extractSize(r, 'host', big)).toEqual({ width: 160, height: 90 });
    const grown = resolve(parsed(project([{ from: 6, to: 18, box: [0, 0, 1, 1] }], { box: BUBBLE, mask: 'ellipse' })), { host: CLIP });
    expect(extractSize(grown, 'host', big)).toEqual({ width: 320, height: 180 });
  });
});

describe('a window that moves: lengths that follow speech', () => {
  /** A 6 s clip at 24 fps whose three lines were heard at 0.1-1.4, 1.8-2.6 and 3.0-4.5 s. */
  const footage: Record<string, FootageInfo> = { host: { width: 160, height: 90, fps: 24, frames: 144, hasAudio: true } };
  const lines = [{ at: 0.1, to: 1.4 }, { at: 1.8, to: 2.6 }, { at: 3, to: 4.5 }];
  const said: SaidTable = { host: { lines, asked: lines, words: lines.map((l) => ({ text: 'x', start: l.at, end: l.to })), basis: 'measured' } };
  const following = (moves: unknown[] | undefined): Project => {
    const p = project(moves) as { segments: Record<string, unknown>[]; tracks: Record<string, unknown>[] };
    p.segments = [{ id: 'a', follow: { clip: 'host', until: 1 }, base: { color: '#000000' } }, { id: 'b', follow: { clip: 'host', until: 2, tail: 3 }, base: { color: '#000000' } }, { id: 'c', follow: { clip: 'host' }, base: { color: '#000000' } }];
    if (!moves) delete p.tracks[0]?.moves;
    return parsed(p);
  };

  it('segments follow the lines of one window that runs on through them, and its moves change no length', () => {
    const moving = settleProject(following([{ from: 6, to: 18, box: BUBBLE, mask: 'ellipse' }, { segment: 'c', from: -8, to: 0, box: PANEL }]), { footage, said });
    const still = settleProject(following(undefined), { footage, said });
    expect(moving.problems).toEqual([]);
    // Line 1 ends at 1.4 s: 42 frames and 6 of air. The clip is then at its frame 38, and line 2 ends 34 frames on;
    // after 82 frames it is at its frame 66 (2.75 s), and line 3 with its air ends 59 frames later.
    expect(moving.project.segments.map((s) => s.frames)).toEqual([48, 34, 59]);
    expect(still.project.segments.map((s) => s.frames)).toEqual([48, 34, 59]);
    const r = resolve(moving.project, footage);
    expect(r.items[0]).toMatchObject({ start: 0, end: 141, play: { material: 'host', start: 0, in: 0, speed: 1 } });
    // The move that ends on the cut into "c" ends where "c" now starts.
    expect(r.items[0]?.moves?.[1]).toMatchObject({ from: 74, to: 82 });
    expect(r.audio.map((a) => [a.id, a.start, a.end])).toEqual([['host.audio', 0, 141]]);
  });
});

describe('a window that moves: its subject', () => {
  const BIG: FootageInfo = { width: 1280, height: 720, fps: 30, frames: 300, hasAudio: false };
  const held = (subject: Subject, item: Record<string, unknown> = {}): { problems: Problem[]; frames: number[] } => {
    const p = parsed({ ...(project(undefined, { subject, ...item }) as object), canvas: { width: 1280, height: 720, fps: 30 } });
    const r = resolve(p, { host: BIG });
    const win = windowOf(r, 'host');
    if (!win) throw new Error('no window');
    const windows = subjectWindows(p, r, new Map(), new Map([['host', { width: 1280, height: 720 }]]), new Map());
    return { problems: subjectProblems(r, windows, 'proj'), frames: windowFrames(r, win, subject) };
  };

  it('is looked at before, during and after every move', () => {
    const { frames } = held({ what: 'the host', person: true, box: [0.3, 0.1, 0.4, 0.8] });
    expect(frames).toEqual(expect.arrayContaining([5, 6, 12, 18, 51, 52, 56, 60]));
    expect(moveFrames(host(), 0, 100)).toEqual([5, 6, 12, 18, 51, 52, 56, 60]);
  });

  it('a person whole in the full frame and cut in the bubble is an error at the bubble, with the focus that holds them', () => {
    // A 16:9 clip in a round window keeps 56% of its width round the middle: a person on the right is cut there.
    const { problems } = held({ what: 'the host, head and shoulders', person: true, box: [0.55, 0.1, 0.4, 0.8] });
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatchObject({ level: 'error', at: 'tracks[0].subject' });
    expect(problems[0]?.message).toContain('on the right');
    expect(problems[0]?.message).not.toMatch(/at 0 s/);
    expect(problems[0]?.fix).toContain('"focus": [0.75, 0.5]');
    // With that focus the same person is whole in every box the window passes through, mid-move included; where the
    // window is the full frame the clip is shown as it was framed, so its place there is not the window's to judge.
    expect(held({ what: 'the host, head and shoulders', person: true, box: [0.55, 0.1, 0.4, 0.8] }, { focus: [0.75, 0.5] }).problems).toEqual([]);
  });
});

const rt = await createDiskRuntime();
afterAll(async () => { await rt.cleanup(); });
const ready = (await hasFfmpeg(rt)) && hasChrome();

/** The box round the pixels that are not the black ground, in fractions of the canvas, and the x where red turns blue. */
const measured = (img: Rgb): { box: number[]; split: number } => {
  const lit = pixelsWhere(img, [0, 0, img.width, img.height], (c) => c[0] > 90 || c[2] > 90);
  const xs = lit.map((p) => p[0]), ys = lit.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs) + 1, y0 = Math.min(...ys), y1 = Math.max(...ys) + 1;
  const row = Math.round((y0 + y1) / 2);
  const blue = Array.from({ length: x1 - x0 }, (_v, i) => x0 + i).find((x) => pixelAt(img, x, row)[2] > 128);
  return { box: [x0 / img.width, y0 / img.height, (x1 - x0) / img.width, (y1 - y0) / img.height], split: (blue ?? x1) / img.width };
};

describe.skipIf(!ready)('a window that moves: rendered frames (Chrome + ffmpeg)', () => {
  let dir = '';
  beforeAll(async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'make-window-moves-'));
    await mkdir(path.join(dir, 'assets'));
    // The clip: its left half red, its right half blue, 160x90 at 30 fps, 5 s.
    await runFfmpegOk(rt, ['-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=red:s=80x90:r=30:d=5', '-vf', 'pad=160:90:0:0:blue', '-c:v', 'libx264', '-crf', '10', '-pix_fmt', 'yuv420p', path.join(dir, 'assets', 'host.mp4')]);
    await writeFile(path.join(dir, 'video.json'), JSON.stringify(project(), null, 2));
  });
  afterAll(() => rm(dir, { recursive: true, force: true }));

  it('draws the window where the interpolation puts it on every frame, the clip scaled into it', async () => {
    const item = host();
    const renderer = await openRenderer(rt, dir);
    try {
      for (const n of [0, 6, 9, 12, 15, 18, 40, 52, 54, 56, 58, 60, 99]) {
        const img = await decodePng(await renderer.frame(n));
        const want = boxAt(item, n), got = measured(img);
        // Within a pixel and a half of the canvas on each side (antialiasing at a fractional edge).
        want.forEach((v, i) => expect(Math.abs((got.box[i] as number) - v) * (i % 2 ? H : W), 'frame ' + n + ' box[' + i + ']').toBeLessThanOrEqual(1.5));
        // Cover with the default focus: the middle of the clip, where red turns blue, is the middle of the box of that frame.
        expect(Math.abs(got.split - (want[0] + want[2] / 2)) * W, 'frame ' + n + ' middle of the clip').toBeLessThanOrEqual(1.5);
      }
      // The bubble is round: its box's corner shows the ground, its middle the clip.
      const bubble = await decodePng(await renderer.frame(30));
      expect(isNear(pixelAt(bubble, BUBBLE[0] * W + 2, BUBBLE[1] * H + 2), [0, 0, 0])).toBe(true);
      expect(isNear(pixelAt(bubble, (BUBBLE[0] + BUBBLE[2] / 2) * W - 6, (BUBBLE[1] + BUBBLE[3] / 2) * H), [0, 0, 0])).toBe(false);
      // The panel's corners are rounded by 12.8 px: 1 px in from the corner is ground, 3 px in along an edge's middle is the clip.
      const panel = await decodePng(await renderer.frame(80));
      expect(isNear(pixelAt(panel, PANEL[0] * W + 1, PANEL[1] * H + 1), [0, 0, 0])).toBe(true);
      expect(isNear(pixelAt(panel, PANEL[0] * W + 3, (PANEL[1] + PANEL[3] / 2) * H), [0, 0, 0])).toBe(false);
    } finally {
      await renderer.close();
    }
  });

  it('a frame inside a move is the same when played to and when jumped to', async () => {
    const renderer = await openRenderer(rt, dir);
    try {
      for (const n of [9, 12, 55, 60]) {
        const [played, jumped] = await playedAndJumped((k) => renderer.frame(k), n);
        expect(played.equals(jumped), 'frame ' + n).toBe(true);
      }
      expect((await renderer.frame(11)).equals(await renderer.frame(12))).toBe(false);
    } finally {
      await renderer.close();
    }
  });

  it('the window sheet cuts the window out where it is at each moment', async () => {
    const sheet = await windowSheet(rt, { projectDir: dir, id: 'host', out: path.join(dir, 'window.jpg'), count: 4 });
    // Four moments spread over its time (12 is also the middle of its first move), and the middle of its second move, 56.
    expect(sheet.frames).toEqual([12, 37, 56, 62, 87]);
    expect((await rt.fs.stat(path.join(dir, 'window.jpg')))?.size ?? 0).toBeGreaterThan(1000);
  });
});
