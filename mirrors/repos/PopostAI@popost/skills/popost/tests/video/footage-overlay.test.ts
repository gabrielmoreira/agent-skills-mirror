/**
 * The overlay of a footage or picture base (types.ts Overlay): a scene with a transparent ground drawn over the
 * footage, told on every frame which source frame is on screen and where the picture lies (timeline/clock.ts). Its
 * clock, the page that draws it with nearest and interpolated footage, the checks that look at it, the Studio's URLs
 * and the draft's source hash; and the warning about a scene that plays a clip's frames itself (scene/frame-player.ts).
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { createDiskRuntime, hasChrome } from '../../src/testing/disk';
import { PACKAGE_ROOT, runCli } from '../../src/testing/memory';
import { draftSourceHash } from '../../src/video/draft/export';
import { hasFfmpeg, runFfmpegOk } from '../../src/video/media/ffmpeg';
import { PROJECT_URL_PREFIX, withProjectUrls } from '../../src/video/preview/project';
import { openRenderer } from '../../src/video/render/index';
import { checkScenes } from '../../src/video/scene/check';
import { frameRuns } from '../../src/video/scene/frame-player';
import { footageClock } from '../../src/video/timeline/clock';
import { resolve } from '../../src/video/timeline/resolve';
import type { FootageFacts, Problem, Project } from '../../src/video/types';
import { decodePng, pixelsWhere, projectDir } from './make-fixtures';

const rt = await createDiskRuntime();
afterAll(async () => { await rt.cleanup(); });
const ready = (await hasFfmpeg(rt)) && hasChrome();

type Base = Project['segments'][number]['base'];
const project = (bases: Base[], canvas = { width: 320, height: 180, fps: 30 }): Project => ({
  version: 1,
  canvas,
  materials: [{ id: 'clip', kind: 'video', file: 'assets/clip.mp4' }, { id: 'still', kind: 'image', file: 'assets/still.png' }],
  segments: bases.map((base, k) => ({ id: 'shot-' + (k + 1), frames: 30, base })),
  tracks: [],
});
const facts = (o: Partial<FootageFacts> = {}): Record<string, FootageFacts> => ({ clip: { width: 640, height: 360, fps: 24, frames: 96, hasAudio: false, ...o } });
const overlay = { scene: 'scenes/dot.html' };

describe('the clock an overlay gets', () => {
  it('names the source frame on screen, the exact position, and the whole picture\'s place on the canvas', () => {
    const r = resolve(project([{ material: 'clip', in: 10, overlay }, { material: 'clip', in: 10, resample: 'interpolate', overlay }]), facts());
    expect(footageClock(r, 0, 3)).toEqual({ frame: 12, position: 12, fps: 24, frames: 96, box: [0, 0, 320, 180] });
    // The second segment starts at frame 30: three frames in, position 10 + 3 x 0.8.
    expect(footageClock(r, 1, 33)).toMatchObject({ frame: 12, position: 12.4 });
    expect(r.segments[0]?.base.kind === 'video' && r.segments[0].base.overlay).toEqual({ src: 'scenes/dot.html' });
  });

  it('places the picture as its fit and focus do: a portrait clip shown whole, or cropped with its top kept, the focus centred', () => {
    const portrait = facts({ width: 180, height: 320 });
    const contain = resolve(project([{ material: 'clip', fit: 'contain', overlay }]), portrait);
    // 180x320 into 320x180 whole: 101.25 x 180, in the middle.
    expect(footageClock(contain, 0, 0)?.box).toEqual([109.375, 0, 101.25, 180]);
    // Contain keeps the picture whole and moves it towards centring the point focus names: its left edge in the middle.
    const left = resolve(project([{ material: 'clip', fit: 'contain', focus: [0, 0.5], overlay }]), portrait);
    expect(footageClock(left, 0, 0)?.box[0]).toBe(160);
    const right = resolve(project([{ material: 'clip', fit: 'contain', focus: [1, 0.5], overlay }]), portrait);
    expect(footageClock(right, 0, 0)?.box[0]).toBeCloseTo(160 - 101.25, 6);
    const top = resolve(project([{ material: 'clip', fit: 'cover', focus: [0.5, 0], overlay }]), portrait);
    const [x, y, w, h] = footageClock(top, 0, 0)?.box ?? [];
    expect([x, y, w]).toEqual([0, 0, 320]);
    expect(h).toBeCloseTo(568.89, 2);
  });

  it('follows the camera of a picture base, and gives a picture frame 0 at the canvas rate', () => {
    const r = resolve(project([{ material: 'still', camera: { zoom: 0.3 }, overlay }]));
    const first = footageClock(r, 0, 0, { width: 320, height: 180 }), last = footageClock(r, 0, 29, { width: 320, height: 180 });
    expect(first).toMatchObject({ frame: 0, position: 0, fps: 30, frames: 1 });
    // A push in grows the picture round the canvas' centre.
    expect(last?.box[2]).toBeGreaterThan(first?.box[2] ?? 0);
    expect((last?.box[0] ?? 0) + (last?.box[2] ?? 0) / 2).toBeCloseTo(160, 5);
    expect(footageClock(resolve(project([{ color: '#000' }])), 0, 0)).toBeUndefined();
  });

  it('the Studio serves the overlay and the interpolated pictures under its project URL', () => {
    const r = resolve(project([{ material: 'still', overlay }, { material: 'clip', resample: 'interpolate', overlay }]), facts());
    const withDirs = { ...r, footage: { clip: { ...r.footage!.clip!, sequences: { '0@1': { frames: 120, dir: '.cache/video/abc' } } } } };
    const served = withProjectUrls(withDirs);
    const bases = served.segments.map((s) => (s.base.kind === 'image' || s.base.kind === 'video' ? s.base.overlay?.src : undefined));
    expect(bases).toEqual([PROJECT_URL_PREFIX + 'scenes/dot.html', PROJECT_URL_PREFIX + 'scenes/dot.html']);
    expect(served.footage?.clip?.sequences?.['0@1']?.dir).toBe(PROJECT_URL_PREFIX + '.cache/video/abc');
  });
});

describe('a scene that plays a clip\'s frames', () => {
  it('is a long run of pictures numbered one after another in one folder; the engine\'s frames and short runs are not', () => {
    const names = (dir: string, from: number, to: number, ext = 'jpg') => Array.from({ length: to - from + 1 }, (_v, i) => dir + '/f' + String(from + i).padStart(3, '0') + '.' + ext);
    expect(frameRuns([...names('frames/a', 0, 39), 'frames/a/f041.jpg'])).toEqual([{ dir: 'frames/a', first: 'f000.jpg', last: 'f039.jpg', count: 40 }]);
    expect(frameRuns(names('frames/b', 0, 10))).toEqual([]);
    expect(frameRuns(names('.cache/video/0123456789abcdef', 0, 99, 'png'))).toEqual([]);
    // Two names in one folder are two runs; the longest of each counts.
    expect(frameRuns([...names('x', 0, 29), ...names('x', 50, 60, 'png')]).map((r) => r.count)).toEqual([30]);
  });
});

/** A clip of 640x360 at 24 fps: a white square of 60 px moving 5 px a frame from x = 40, on a dark ground. */
const squareClip = async (file: string): Promise<void> => {
  await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', "color=c=black:s=640x360:r=24:d=4,format=gray,geq=lum='if(between(X,40+5*N,99+5*N)*between(Y,140,199),235,32)'",
    '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '10', file]);
};

/** An overlay that puts a red dot on the square's centre, from the source position and the picture's box alone. */
const DOT = `<!doctype html>
<html><head><meta charset="utf-8"><style>
  html, body { margin: 0; width: 320px; height: 180px; overflow: hidden; background: transparent; }
  .dot { position: absolute; left: -4px; top: -4px; width: 8px; height: 8px; background: #ff0000; }
</style></head>
<body>
  <div class="dot"></div>
  <script>
    var dot = document.querySelector('.dot');
    window.__popostScene = { render: function (seconds, fps, footage) {
      var b = footage.box, x = b[0] + (40 + 5 * footage.position + 30) / 640 * b[2], y = b[1] + (140 + 30) / 360 * b[3];
      dot.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    } };
  </script>
</body></html>
`;

/** A scene that shows 30 numbered pictures one after another: a clip played by hand. */
const PLAYER = `<!doctype html>
<html><head><meta charset="utf-8"><style>
  html, body { margin: 0; width: 320px; height: 180px; overflow: hidden; background: #000; }
  img { position: absolute; left: 0; top: 0; width: 320px; height: 180px; display: none; }
</style></head>
<body>
  <script>
    var pictures = [];
    for (var i = 0; i < 30; i++) { var p = document.createElement('img'); p.src = '../frames/f' + String(i).padStart(3, '0') + '.png'; document.body.appendChild(p); pictures.push(p); }
    window.__popostScene = { render: function (seconds, fps) {
      var k = Math.min(29, Math.floor(seconds * 24));
      for (var i = 0; i < pictures.length; i++) pictures[i].style.display = i === k ? 'block' : 'none';
    } };
  </script>
</body></html>
`;

describe.skipIf(!ready)('an overlay in the page', () => {
  it('stays on the thing it follows, frame by frame, over nearest and interpolated footage; the checks look at it', async () => {
    const p = project([{ material: 'clip', overlay }, { material: 'clip', in: 24, resample: 'interpolate', overlay }, { scene: 'scenes/player.html' }]);
    const dir = await projectDir('popost-overlay-', p);
    await squareClip(path.join(dir, 'assets', 'clip.mp4'));
    await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=0x336699:s=320x180', '-frames:v', '1', path.join(dir, 'assets', 'still.png')]);
    await mkdir(path.join(dir, 'scenes'));
    await mkdir(path.join(dir, 'frames'));
    await writeFile(path.join(dir, 'scenes', 'dot.html'), DOT);
    await writeFile(path.join(dir, 'scenes', 'player.html'), PLAYER);
    await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=gray:s=32x18:r=30:d=1', '-start_number', '0', path.join(dir, 'frames', 'f%03d.png')]);

    expect((await runCli(rt, ['video', 'check', dir])).code).toBe(0);
    expect((rt.json() as { problems: Problem[] }).problems.filter((x) => x.level === 'error')).toEqual([]);

    const renderer = await openRenderer(rt, dir);
    try {
      for (const n of [0, 3, 4, 9, 17, 29, 30, 31, 33, 34, 45, 59]) {
        const img = await decodePng(await renderer.frame(n));
        const red = pixelsWhere(img, [0, 80, 320, 92], ([r, g, b]) => r > 200 && g < 60 && b < 60);
        // The square's own rows above the dot: white.
        const white = pixelsWhere(img, [0, 72, 320, 79], ([r, g, b]) => Math.min(r, g, b) > 200);
        const middle = (px: [number, number][]) => px.reduce((sum, [x]) => sum + x, 0) / Math.max(1, px.length);
        expect(red.length, 'the dot at frame ' + n).toBeGreaterThan(20);
        expect(white.length, 'the square at frame ' + n).toBeGreaterThan(40);
        expect(Math.abs(middle(red) - middle(white)), 'the dot on the square\'s middle at frame ' + n).toBeLessThan(1.6);
      }
    } finally {
      await renderer.close();
    }

    const scenes = await checkScenes(rt, dir);
    expect(scenes.problems.filter((x) => x.level === 'error')).toEqual([]);
    const player = scenes.problems.filter((x) => x.message.includes('numbered one after another'));
    expect(player).toEqual([expect.objectContaining({ level: 'warning', at: 'segments[2].base.scene' })]);
    expect(player[0]?.message).toContain('30 pictures numbered one after another (frames/f000.png … f029.png)');
    expect(player[0]?.fix).toContain('"overlay"');
  }, 180_000);

  it('the example of video-overlays.md renders as the page says: the ring on the keys of the source frames it names', async () => {
    const md = await readFile(path.join(PACKAGE_ROOT, 'references', 'video-overlays.md'), 'utf8');
    // The first block of a language on the page: the segment, then the overlay.
    const block = (lang: string): string => new RegExp('\x60\x60\x60' + lang + '\\n([\\s\\S]*?)\x60\x60\x60').exec(md)?.[1] ?? '';
    const segment = JSON.parse(block('json')) as Project['segments'][number];
    const example: Project = { version: 1, canvas: { width: 1280, height: 720, fps: 30 }, materials: [{ id: 'clip-3', kind: 'video', file: 'assets/clip-3.mp4' }], segments: [segment], tracks: [] };
    const dir = await projectDir('popost-overlay-doc-', example);
    await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=0x203040:s=640x360:r=24:d=6', '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', path.join(dir, 'assets', 'clip-3.mp4')]);
    await mkdir(path.join(dir, 'scenes'));
    await writeFile(path.join(dir, 'scenes', 'shot-03-marks.html'), block('html'));
    expect((await runCli(rt, ['video', 'check', dir])).code).toBe(0);
    expect((await checkScenes(rt, dir)).problems.filter((x) => x.level === 'error')).toEqual([]);
    const renderer = await openRenderer(rt, dir);
    try {
      // The ring's left edge, below the label: at frame 0 source frame 48 (x 0.20), at frame 30 source frame 72 (x 0.41).
      const left = async (n: number): Promise<number> => Math.min(...pixelsWhere(await decodePng(await renderer.frame(n)), [0, 420, 1280, 460], ([r, g, b]) => r > 220 && g > 180 && b < 80).map(([x]) => x));
      expect(Math.abs((await left(0)) - 0.2 * 1280)).toBeLessThanOrEqual(2);
      expect(Math.abs((await left(30)) - 0.41 * 1280)).toBeLessThanOrEqual(2);
    } finally {
      await renderer.close();
    }
  }, 180_000);

  it('the draft\'s source hash changes with the overlay\'s file', async () => {
    const p = project([{ material: 'still', overlay }]);
    const dir = await projectDir('popost-overlay-hash-', p);
    await mkdir(path.join(dir, 'scenes'));
    await writeFile(path.join(dir, 'assets', 'still.png'), 'not read');
    await writeFile(path.join(dir, 'assets', 'clip.mp4'), 'not read');
    await writeFile(path.join(dir, 'scenes', 'dot.html'), DOT);
    const before = await draftSourceHash(rt, dir, p);
    await writeFile(path.join(dir, 'scenes', 'dot.html'), DOT.replace('#ff0000', '#00ff00'));
    expect(await draftSourceHash(rt, dir, p)).not.toBe(before);
  });
});
