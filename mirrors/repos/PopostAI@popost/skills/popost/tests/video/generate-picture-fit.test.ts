/**
 * Pictures fitted to what a video model takes before the built-in generator sends them (generate/picture-fit.ts): the
 * plan (pure), the limits a models list may state, the EXIF turn of a JPEG, and the fitted copy itself made with the
 * real ffmpeg (skipped without one): padded, never cut, the user's file unchanged.
 */
import { afterAll, describe, expect, it } from 'vitest';
import { sniffImage } from '../../src/core/image';
import { createDiskRuntime } from '../../src/testing/disk';
import { hasFfmpeg, runFfmpegOk } from '../../src/video/media/ffmpeg';
import { DEFAULT_PICTURE_LIMITS, fitPicture, fitPlan, fitText, jpegOrientation, pictureLimitsOf, shownSize, type FitPlan, type PictureLimits } from '../../src/video/generate/picture-fit';

const L = DEFAULT_PICTURE_LIMITS;

/** Every promise of a plan: the ratio and the sides in range, the whole picture on the canvas, its shape kept. */
const holds = (w: number, h: number, plan: FitPlan, limits: PictureLimits): void => {
  const [[pw, ph], [cw, ch]] = [plan.picture, plan.canvas];
  const at = w + 'x' + h + ' -> ' + pw + 'x' + ph + ' on ' + cw + 'x' + ch;
  expect(cw / ch, at).toBeGreaterThanOrEqual(limits.minRatio);
  expect(cw / ch, at).toBeLessThanOrEqual(limits.maxRatio);
  expect(Math.min(cw, ch), at).toBeGreaterThanOrEqual(limits.minSide);
  expect(Math.max(cw, ch), at).toBeLessThanOrEqual(limits.maxSide);
  expect(pw <= cw && ph <= ch, at).toBe(true);
  // Scaled as one: the picture's shape changes by no more than a pixel's rounding (a side scaled below one pixel stays one).
  if (Math.min(pw, ph) > 1) expect(Math.abs(pw / ph - w / h) / (w / h), at).toBeLessThan(Math.max(1 / pw, 1 / ph) * 2 + 1e-9);
};

describe('fitPlan', () => {
  it('leaves a picture the model takes alone, and pads, scales up or down one it does not', () => {
    expect(fitPlan(1080, 1920, L)).toBeUndefined();
    expect(fitPlan(300, 750, L)).toBeUndefined();
    // The picture of the trace: 362x1086 (0.333) on a canvas of 0.4, the picture as it is.
    expect(fitPlan(362, 1086, L)).toEqual({ from: [362, 1086], picture: [362, 1086], canvas: [435, 1086] });
    expect(fitPlan(200, 200, L)).toEqual({ from: [200, 200], picture: [300, 300], canvas: [300, 300] });
    expect(fitPlan(100, 400, L)).toEqual({ from: [100, 400], picture: [188, 750], canvas: [300, 750] });
    expect(fitPlan(8000, 2000, L)).toEqual({ from: [8000, 2000], picture: [6000, 1500], canvas: [6000, 2400] });
    expect(fitPlan(8160, 6120, L)).toEqual({ from: [8160, 6120], picture: [6000, 4500], canvas: [6000, 4500] });
  });

  it('keeps every promise over a grid of sizes, with the default limits and narrower ones', () => {
    const sides = [1, 2, 7, 33, 99, 101, 250, 299, 300, 301, 362, 433, 500, 749, 751, 1000, 1086, 2399, 2401, 4000, 5999, 6001, 8000, 12000, 20000];
    const narrow: PictureLimits = { minRatio: 0.5625, maxRatio: 1.7778, minSide: 512, maxSide: 4096 };
    for (const limits of [L, narrow]) for (const w of sides) for (const h of sides) {
      const plan = fitPlan(w, h, limits);
      if (plan) holds(w, h, plan, limits);
      else expect([w / h >= limits.minRatio && w / h <= limits.maxRatio, Math.min(w, h) >= limits.minSide, Math.max(w, h) <= limits.maxSide]).toEqual([true, true, true]);
    }
  });

  it('says what was done in words', () => {
    expect(fitText(fitPlan(362, 1086, L) as FitPlan, L)).toBe('padded left and right to 435x1086 (width/height 0.401; it was 0.333) with a blurred, darkened copy of the picture; nothing of the picture was cut (the video model takes width/height from 0.4 to 2.5 and sides of 300 to 6000 px)');
    expect(fitText(fitPlan(100, 400, L) as FitPlan, L)).toMatch(/^scaled up to 188x750, then padded left and right to 300x750/);
    expect(fitText(fitPlan(8000, 2000, L) as FitPlan, L)).toMatch(/^scaled down to 6000x1500, then padded above and below to 6000x2400/);
  });
});

describe('pictureLimitsOf', () => {
  it('reads the limits a models list states, under the names a server may give them, and keeps the defaults for the rest', () => {
    expect(pictureLimitsOf({ id: 'a' })).toEqual(L);
    expect(pictureLimitsOf(undefined)).toEqual(L);
    expect(pictureLimitsOf({ pictureLimits: { minRatio: 0.5, maxRatio: 2, minSide: 512, maxSide: 4096 } })).toEqual({ minRatio: 0.5, maxRatio: 2, minSide: 512, maxSide: 4096 });
    // As popost.ai lists them (GET /videos/models): imageSize, a side it does not state from the defaults, null for none.
    expect(pictureLimitsOf({ id: 'wan', imageSize: { minRatio: 0.125, maxRatio: 8, minSide: 240, maxSide: 8000 }, videoSize: { minSide: 240, maxSide: 4096 } })).toEqual({ minRatio: 0.125, maxRatio: 8, minSide: 240, maxSide: 8000 });
    expect(pictureLimitsOf({ id: 'mm', imageSize: { minRatio: 0.4, maxRatio: 2.5 }, videoSize: null })).toEqual(L);
    expect(pictureLimitsOf({ id: 'free', imageSize: null })).toEqual(L);
    expect(pictureLimitsOf({ minAspectRatio: '1:3', maxAspectRatio: '3:1' })).toEqual({ ...L, minRatio: 1 / 3, maxRatio: 3 });
    expect(pictureLimitsOf({ imageLimits: { aspectRatioRange: [0.25, 4], minWidth: 256, minHeight: 320, maxWidth: 4000, maxHeight: 5000 } })).toEqual({ minRatio: 0.25, maxRatio: 4, minSide: 320, maxSide: 4000 });
    expect(pictureLimitsOf({ images: { ratio: { min: 0.6, max: 1.8 } } })).toEqual({ ...L, minRatio: 0.6, maxRatio: 1.8 });
    // Limits that contradict each other are not used.
    expect(pictureLimitsOf({ pictureLimits: { minRatio: 3, maxRatio: 2 } })).toEqual(L);
    expect(pictureLimitsOf({ pictureLimits: { minSide: -1, maxSide: 'wide' } })).toEqual(L);
  });
});

/** A JPEG's first bytes with an EXIF block that says orientation `o`, before a real JPEG's own segments. */
const withOrientation = (jpeg: Uint8Array, o: number, little = false): Uint8Array => {
  const u16 = (n: number): number[] => (little ? [n & 255, n >> 8] : [n >> 8, n & 255]);
  const u32 = (n: number): number[] => (little ? [...u16(n & 0xffff), ...u16(n >>> 16)] : [...u16(n >>> 16), ...u16(n & 0xffff)]);
  const tiff = [...(little ? [0x49, 0x49] : [0x4d, 0x4d]), ...u16(42), ...u32(8), ...u16(1), ...u16(0x0112), ...u16(3), ...u32(1), ...u16(o), 0, 0, ...u32(0)];
  const body = [...Buffer.from('Exif\0\0', 'binary'), ...tiff];
  return new Uint8Array([0xff, 0xd8, 0xff, 0xe1, (body.length + 2) >> 8, (body.length + 2) & 255, ...body, ...jpeg.subarray(2)]);
};

const rt = await createDiskRuntime();
afterAll(() => rt.cleanup());
const ffmpeg = await hasFfmpeg(rt);

/** A test picture made with ffmpeg: red on the left half, blue on the right, a white square in the middle. */
const picture = async (name: string, w: number, h: number): Promise<string> => {
  const out = rt.path.join(rt.dir, name);
  const box = Math.max(2, Math.floor(Math.min(w, h) / 4));
  await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=red:s=' + w + 'x' + h, '-vf',
    'drawbox=x=' + Math.floor(w / 2) + ':y=0:w=' + Math.ceil(w / 2) + ':h=' + h + ':color=blue:t=fill,drawbox=x=' + Math.floor((w - box) / 2) + ':y=' + Math.floor((h - box) / 2) + ':w=' + box + ':h=' + box + ':color=white:t=fill',
    '-frames:v', '1', ...(name.endsWith('.jpg') ? ['-q:v', '2'] : []), out]);
  return out;
};

/** The pixels of a picture, as ffmpeg decodes them: RGB, row by row. */
const pixels = async (bytes: Uint8Array): Promise<Uint8Array> => {
  const file = rt.path.join(rt.dir, 'decode-' + bytes.length + '.bin');
  await rt.fs.writeFile(file, bytes);
  return (await runFfmpegOk(rt, ['-loglevel', 'error', '-i', file, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'])).stdout;
};

describe.skipIf(!ffmpeg)('fitPicture', () => {
  it('pads a picture too tall for the model with a darker blurred copy of itself; the picture is whole and the file unchanged', async () => {
    const src = await picture('tall.png', 362, 1086);
    const before = await rt.fs.readFile(src);
    const plan = fitPlan(362, 1086, L) as FitPlan;
    const fitted = await fitPicture(rt, src, 'image/png', plan, L);
    expect(await rt.fs.readFile(src)).toEqual(before);
    expect(sniffImage(fitted.bytes)).toMatchObject({ format: 'png', width: 435, height: 1086 });
    const [out, orig] = [await pixels(fitted.bytes), await pixels(before)];
    // The picture sits at x 36 .. 397, every pixel as it was (within a step of rounding).
    let worst = 0;
    for (let y = 0; y < 1086; y += 7) for (let x = 0; x < 362; x += 5) for (let c = 0; c < 3; c++)
      worst = Math.max(worst, Math.abs((out[(y * 435 + x + 36) * 3 + c] ?? 0) - (orig[(y * 362 + x) * 3 + c] ?? 0)));
    expect(worst).toBeLessThanOrEqual(2);
    // The bands beside it: the picture's own colours, darker (red on the left, blue on the right), no flat bars.
    const at = (x: number, y: number): number[] => [0, 1, 2].map((c) => out[(y * 435 + x) * 3 + c] ?? 0);
    const [left, right] = [at(10, 540), at(425, 540)];
    expect(left[0]).toBeGreaterThan(40);
    expect(left[0]).toBeLessThan(170);
    expect(left[0]).toBeGreaterThan((left[2] ?? 0) + 20);
    expect(right[2]).toBeGreaterThan((right[0] ?? 0) + 20);
  });

  it('scales a small picture up and a large one down, as JPEG for a JPEG', async () => {
    const small = await picture('small.jpg', 200, 120);
    const up = await fitPicture(rt, small, 'image/jpeg', fitPlan(200, 120, L) as FitPlan, L);
    expect([up.mimeType, sniffImage(up.bytes).width, sniffImage(up.bytes).height]).toEqual(['image/jpeg', 500, 300]);
    const wide = await picture('wide.png', 6500, 1300);
    const down = await fitPicture(rt, wide, 'image/png', fitPlan(6500, 1300, L) as FitPlan, L);
    expect(sniffImage(down.bytes)).toMatchObject({ width: 6000, height: 2400 });
  });

  it('fits a turned JPEG as it is shown: upright, its sides from the EXIF orientation', async () => {
    const stored = await rt.fs.readFile(await picture('stored.jpg', 64, 32));
    const turned = withOrientation(stored, 6);
    expect([jpegOrientation(turned), jpegOrientation(withOrientation(stored, 8, true)), jpegOrientation(stored)]).toEqual([6, 8, 1]);
    expect(shownSize(turned)).toEqual([32, 64]);
    const src = rt.path.join(rt.dir, 'turned.jpg');
    await rt.fs.writeFile(src, turned);
    const fitted = await fitPicture(rt, src, 'image/jpeg', fitPlan(32, 64, L) as FitPlan, L);
    expect(sniffImage(fitted.bytes)).toMatchObject({ width: 300, height: 600 });
    // Turned a quarter clockwise: the red left half of the stored picture is the top half of the one shown.
    const out = await pixels(fitted.bytes);
    const [top, bottom] = [(40 * 300 + 150) * 3, (560 * 300 + 150) * 3];
    expect((out[top] ?? 0) - (out[top + 2] ?? 0)).toBeGreaterThan(100);
    expect((out[bottom + 2] ?? 0) - (out[bottom] ?? 0)).toBeGreaterThan(100);
  });
});
