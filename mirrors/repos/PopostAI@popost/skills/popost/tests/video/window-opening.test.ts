/**
 * The opening an overlay leaves over its footage (render/openings.ts, project/check-opening.ts): measured from the
 * overlay at a few moments, cached, held against a declared opening, checked like a window, and shown by frame --item.
 */
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { createDiskRuntime, hasChrome } from '../../src/testing/disk';
import { runCli } from '../../src/testing/memory';
import { hasFfmpeg, runFfmpegOk } from '../../src/video/media/ffmpeg';
import { isOpening, largestPart, openingMoments } from '../../src/video/render/openings';
import { viewAt } from '../../src/video/project/window-view';
import { windowOf } from '../../src/video/timeline/clock';
import { resolve } from '../../src/video/timeline/resolve';
import type { Problem, Project } from '../../src/video/types';
import { parseProject } from '../../src/video/project/schema';
import { fillValueProblems } from '../../src/video/retarget/index';
import { projectDir } from './make-fixtures';

const rt = await createDiskRuntime();
afterAll(async () => { await rt.cleanup(); });
const ready = (await hasFfmpeg(rt)) && hasChrome();

type Base = Project['segments'][number]['base'];
const project = (bases: Base[]): Project => ({
  version: 1, canvas: { width: 320, height: 180, fps: 30 },
  materials: [{ id: 'clip', kind: 'video', file: 'assets/bands.mp4' }],
  segments: bases.map((base, k) => ({ id: 'shot-' + (k + 1), frames: 30, base })),
  tracks: [],
});

describe('what an opening is', () => {
  it('the largest part where the footage shows, its box and the share of the canvas', () => {
    // 10 x 4: a block of 3 x 2 at (1, 1) and a lone pixel at (8, 3).
    const mask = new Uint8Array(40);
    for (const [x, y] of [[1, 1], [2, 1], [3, 1], [1, 2], [2, 2], [3, 2], [8, 3]] as const) mask[y * 10 + x] = 1;
    expect(largestPart(mask, 10, 4)).toEqual({ share: 0.175, box: [0.1, 0.25, 0.3, 0.5] });
    expect(largestPart(new Uint8Array(40), 10, 4)).toEqual({ share: 0 });
    expect(isOpening([{ frame: 0, share: 1, box: [0, 0, 1, 1] }])).toBe(false);
    expect(isOpening([{ frame: 0, share: 1, box: [0, 0, 1, 1] }, { frame: 9, share: 0.2, box: [0, 0, 0.4, 0.5] }])).toBe(true);
    expect(isOpening([{ frame: 0, share: 0 }])).toBe(true);
  });

  it('is measured away from the transitions, and a window seen through it keeps the part of the picture under it', () => {
    const p: Project = { ...project([{ material: 'clip', overlay: { scene: 'scenes/a.html' } }, { material: 'clip', overlay: { scene: 'scenes/a.html' } }]) };
    p.segments[1] = { ...p.segments[1]!, in: { transition: 'dissolve', frames: 10 } };
    const r = resolve(p, { clip: { width: 640, height: 360, fps: 30, frames: 90, hasAudio: false } });
    // The dissolve takes frames a .. a+9: the first segment is measured before it, the second after it.
    const t = r.segments[1]?.transition;
    expect(t?.frames).toBe(10);
    expect(openingMoments(r, 0)).toHaveLength(5);
    expect(openingMoments(r, 0).every((n) => n < (t?.a ?? 0))).toBe(true);
    expect(openingMoments(r, 1).every((n) => n >= (t?.a ?? 0) + 10 && n < 60)).toBe(true);
    const w = windowOf(r, 'shot-1');
    expect(w?.segment).toBe(0);
    const v = viewAt(r, w!, 5, { width: 640, height: 360 }, [0.25, 0.1, 0.5, 0.8]);
    expect(v).toEqual({ frame: 5, picture: [0, 0, 1, 1], kept: [0.25, 0.1, 0.5, 0.8], place: [0.25, 0.1, 0.5, 0.8] });
  });
});

describe('a declared opening', () => {
  it('video.json and a fill take it in fractions of the canvas, inside it', () => {
    const p = (opening: unknown): unknown => ({ ...project([{ material: 'clip', overlay: { scene: 'scenes/a.html' } }]), segments: [{ id: 's', frames: 30, base: { material: 'clip', overlay: { scene: 'scenes/a.html', opening } } }] });
    expect(parseProject(p([0.02, 0.08, 0.36, 0.75])).problems.filter((x) => x.level === 'error')).toEqual([]);
    expect(parseProject(p([0.02, 0.08, 1.2, 0.75])).problems.some((x) => x.level === 'error' && x.at.includes('opening'))).toBe(true);
    expect(fillValueProblems({ footage: 'a.mp4', overlay: { scene: 'scenes/a.html', opening: [0.02, 0.08, 0.36, 0.75] } }, 'shots[0]')).toEqual([]);
    expect(fillValueProblems({ footage: 'a.mp4', overlay: { scene: 'scenes/a.html', opening: [0.8, 0, 0.5, 1] } }, 'shots[0]').map((x) => x.at)).toEqual(['shots[0].overlay.opening']);
  });
});

/** A 320x180 clip in three bands, red, green and blue from left to right. */
const bands = async (file: string): Promise<void> => {
  await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=red:s=106x180:r=30:d=4', '-f', 'lavfi', '-i', 'color=c=lime:s=108x180:r=30:d=4', '-f', 'lavfi', '-i', 'color=c=blue:s=106x180:r=30:d=4',
    '-filter_complex', '[0:v][1:v][2:v]hstack=inputs=3', '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '10', file]);
};

/** A dark panel over the whole canvas but a rectangle: x from left, 100 px wide, 20 to 160 px down; left may follow the clock. */
const panel = (left: string): string => `<!doctype html>
<html><head><meta charset="utf-8"><style>
  html, body { margin: 0; width: 320px; height: 180px; overflow: hidden; background: transparent; }
  div { position: absolute; background: #0a0a0c; }
  .label { left: 200px; top: 60px; width: 100px; height: 30px; background: #f4f1eb; }
</style></head>
<body>
  <div id="t"></div><div id="b"></div><div id="l"></div><div id="r"></div><div class="label"></div>
  <script>
    var at = function (seconds) { return ${left}; };
    var set = function (id, x, y, w, h) { var e = document.getElementById(id); e.style.left = x + 'px'; e.style.top = y + 'px'; e.style.width = w + 'px'; e.style.height = h + 'px'; };
    window.__popostScene = { render: function (seconds) {
      var x = at(seconds);
      set('t', 0, 0, 320, 20); set('b', 0, 160, 320, 20); set('l', 0, 20, x, 140); set('r', x + 100, 20, 320 - x - 100, 140);
    } };
  </script>
</body></html>
`;

/** Marks over full-frame footage: a small label and a ring, nothing that frames it. */
const MARKS = `<!doctype html>
<html><head><meta charset="utf-8"><style>
  html, body { margin: 0; width: 320px; height: 180px; overflow: hidden; background: transparent; }
  .ring { position: absolute; left: 120px; top: 50px; width: 60px; height: 60px; border: 4px solid #ffd60a; border-radius: 50%; }
</style></head><body><div class="ring"></div></body></html>
`;

describe.skipIf(!ready)('an opening in an overlay', () => {
  it('is measured and checked like a window: how much it hides, where, when; a declared one is held against it; marks are no opening', async () => {
    const p = project([
      { material: 'clip', overlay: { scene: 'scenes/still.html', opening: [0.6, 0.1, 0.3, 0.8] } },
      { material: 'clip', overlay: { scene: 'scenes/marks.html' } },
      { material: 'clip', overlay: { scene: 'scenes/moving.html' } },
    ]);
    const dir = await projectDir('popost-opening-', p);
    await bands(path.join(dir, 'assets', 'bands.mp4'));
    await mkdir(path.join(dir, 'scenes'));
    await writeFile(path.join(dir, 'scenes', 'still.html'), panel('10'));
    await writeFile(path.join(dir, 'scenes', 'marks.html'), MARKS);
    await writeFile(path.join(dir, 'scenes', 'moving.html'), panel('10 + seconds * 180'));
    expect((await runCli(rt, ['video', 'check', dir])).code).toBe(0);
    const problems = (rt.json() as { problems: Problem[] }).problems;
    const still = problems.find((x) => x.at === 'segments[0].base.overlay');
    // 100 x 140 px at (10, 20) of a 320 x 180 canvas over the clip shown whole: it shows 31% of its width.
    expect(still?.message).toContain('[0.031, 0.111, 0.313, 0.778] of the canvas at 0.1, 0.3, 0.5, 0.7 and 0.9 s');
    expect(still?.message).toContain('shows 31% of its width and 78% of its height and hides 3% on the left, 66% on the right, 11% at the top and 11% at the bottom');
    expect(still?.fix).toContain('popost video frame ' + dir + ' --item shot-1 --out window.jpg');
    expect(problems.find((x) => x.at === 'segments[0].base.overlay.opening')?.message).toContain('declares its opening at [0.6, 0.1, 0.3, 0.8], but it leaves [0.031, 0.111, 0.313, 0.778]');
    expect(problems.filter((x) => x.at.startsWith('segments[1].base'))).toEqual([]);
    // A moving opening is said moment by moment.
    const moving = problems.find((x) => x.at === 'segments[2].base.overlay')?.message ?? '';
    expect(moving.match(/\[0\.\d+, 0\.111, 0\.313, 0\.778\] of the canvas at/g)?.length).toBe(5);
    expect((await readdir(path.join(dir, '.cache', 'openings'))).length).toBe(3);

    // Without a browser the cache answers; a project never measured is said so, its declared opening standing in.
    expect((await runCli(rt, ['video', 'preflight', dir, '--no-browser'])).code).toBe(0);
    expect((rt.json() as { problems: Problem[] }).problems.find((x) => x.at === 'segments[0].base.overlay')?.message).toContain('[0.031, 0.111, 0.313, 0.778]');
    const fresh = await projectDir('popost-opening-fresh-', p);
    await bands(path.join(fresh, 'assets', 'bands.mp4'));
    await mkdir(path.join(fresh, 'scenes'));
    for (const f of ['still.html', 'marks.html', 'moving.html']) await writeFile(path.join(fresh, 'scenes', f), f === 'marks.html' ? MARKS : panel('10'));
    expect((await runCli(rt, ['video', 'preflight', fresh, '--no-browser'])).code).toBe(0);
    const unmeasured = (rt.json() as { problems: Problem[] }).problems;
    expect(unmeasured.find((x) => x.at === 'segments[0].base.overlay')?.message).toContain('[0.6, 0.1, 0.3, 0.8] of the canvas');
    expect(unmeasured.find((x) => x.at === 'segments[1].base.overlay')?.message).toContain('The overlays of segments "shot-2", "shot-3" could not be measured (not measured: the check ran without a browser)');

    await mkdir(path.join(dir, 'out'));
    expect((await runCli(rt, ['video', 'frame', dir, '--item', 'shot-1', '--out', path.join(dir, 'out', 'w.jpg')])).code).toBe(0);
    const sheet = rt.json() as { kept: number[]; opening: { frame: number; box?: number[] }[]; outline: number[] };
    expect(sheet.kept).toEqual([0.313, 0.778]);
    expect(sheet.opening).toHaveLength(6);
    expect(sheet.opening.every((o) => o.box?.[0] === 0.0313)).toBe(true);
    expect(sheet.outline).toEqual([10, 20, 100, 140]);
  }, 180_000);
});
