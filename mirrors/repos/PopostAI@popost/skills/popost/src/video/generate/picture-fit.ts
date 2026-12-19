/**
 * Pictures fitted to what a video model takes, before the built-in generator uploads them (cloud.ts): a first or last
 * frame and every reference picture. A model refuses a picture whose width/height or sides fall outside its range
 * (one refused a 362x1086 picture, ratio 0.333, for [0.4, 2.5]); sent as it is, the clip fails after it was queued.
 *
 * The limits come from the model's entry in GET /videos/models when the platform lists them (pictureLimitsOf), else
 * DEFAULT_PICTURE_LIMITS. A picture outside them is never cropped: nothing of the user's picture is cut. It is placed
 * whole on a canvas of the nearest allowed ratio, scaled up when a side is too short and down when one is too long
 * (fitPlan). The room around it is filled with a blurred, darkened copy of the picture itself, not with its edge colour
 * or flat bars: the fill keeps the picture's own colours and has no edge, so a model does not read it as a frame or
 * stripes to reproduce (flat bars and smeared edge pixels come back as bars and streaks in the clip), and a padded first
 * frame looks like the blurred letterbox of a social video. The fitted copy is written to a scratch directory and read
 * back; the user's file is never changed.
 */
import { ImageError, sniffImage } from '../../core/image';
import { sha256 } from '../../core/util';
import type { Runtime } from '../../runtime';
import { withTempDir } from '../host';
import { runFfmpegOk } from '../media/ffmpeg';

/** What a model takes: width/height from minRatio to maxRatio, each side from minSide to maxSide pixels. */
export interface PictureLimits { readonly minRatio: number; readonly maxRatio: number; readonly minSide: number; readonly maxSide: number }

/** The limits of a model that lists none: what the models in use take (2026-12), the narrowest of them. */
export const DEFAULT_PICTURE_LIMITS: PictureLimits = { minRatio: 0.4, maxRatio: 2.5, minSide: 300, maxSide: 6000 };

/** How a picture becomes one the model takes: the picture scaled to picture, centred on a canvas of canvas. */
export interface FitPlan { readonly from: readonly [number, number]; readonly picture: readonly [number, number]; readonly canvas: readonly [number, number] }

/** What the result of a clip says of a picture that was fitted. */
export interface FittedPicture { readonly file: string; readonly was: string; readonly now: string; readonly how: string }

const positive = (v: unknown): number | undefined => {
  if (typeof v === 'number' && Number.isFinite(v) && v > 0) return v;
  // "1:3", "1/3" or "0.4": a ratio written as text.
  const m = typeof v === 'string' ? /^\s*(\d+(?:\.\d+)?)\s*(?:[:/]\s*(\d+(?:\.\d+)?))?\s*$/.exec(v) : null;
  if (!m) return undefined;
  const value = m[2] === undefined ? Number(m[1]) : Number(m[1]) / Number(m[2]);
  return Number.isFinite(value) && value > 0 ? value : undefined;
};

type Bag = Readonly<Record<string, unknown>>;
const isBag = (v: unknown): v is Bag => v !== null && typeof v === 'object' && !Array.isArray(v);
const first = (bag: Bag, names: readonly string[]): number | undefined => names.map((n) => positive(bag[n])).find((v) => v !== undefined);
const pair = (v: unknown): [number | undefined, number | undefined] => (Array.isArray(v) && v.length === 2 ? [positive(v[0]), positive(v[1])] : isBag(v) ? [positive(v.min), positive(v.max)] : [undefined, undefined]);

// Where a model's entry states the limits: popost.ai names them imageSize (minRatio, maxRatio, minSide, maxSide; null when
// the model has none); other names a generator of the user's may use follow. On the model, or in one of these objects.
const HOLDERS = ['imageSize', 'pictureLimits', 'imageLimits', 'referenceImageLimits', 'pictures', 'images'] as const;
const MIN_RATIO = ['minRatio', 'minAspectRatio', 'minPictureRatio', 'minImageRatio'] as const;
const MAX_RATIO = ['maxRatio', 'maxAspectRatio', 'maxPictureRatio', 'maxImageRatio'] as const;
const MIN_SIDE = ['minSide', 'minEdge', 'minDimension', 'minPictureSide', 'minImageSide'] as const;
const MAX_SIDE = ['maxSide', 'maxEdge', 'maxDimension', 'maxPictureSide', 'maxImageSide'] as const;

/** The limits one object states, under any of the names above; a range may be [min, max] or { min, max }. */
const statedIn = (bag: Bag): Partial<Record<keyof PictureLimits, number>> => {
  const [ratioLow, ratioHigh] = pair(bag.ratio ?? bag.aspectRatio ?? bag.ratioRange ?? bag.aspectRatioRange);
  const [sideLow, sideHigh] = pair(bag.side ?? bag.sides ?? bag.sideRange);
  const minSide = first(bag, MIN_SIDE) ?? sideLow ?? (positive(bag.minWidth) && positive(bag.minHeight) ? Math.max(positive(bag.minWidth) ?? 0, positive(bag.minHeight) ?? 0) : undefined);
  const maxSide = first(bag, MAX_SIDE) ?? sideHigh ?? (positive(bag.maxWidth) && positive(bag.maxHeight) ? Math.min(positive(bag.maxWidth) ?? Infinity, positive(bag.maxHeight) ?? Infinity) : undefined);
  const found = { minRatio: first(bag, MIN_RATIO) ?? ratioLow, maxRatio: first(bag, MAX_RATIO) ?? ratioHigh, minSide, maxSide };
  return Object.fromEntries(Object.entries(found).filter(([, v]) => v !== undefined));
};

/**
 * The picture limits of a model's entry in GET /videos/models (or of the `allowed` of a refusal), each one the
 * platform does not state taken from DEFAULT_PICTURE_LIMITS. Limits that contradict each other are not used.
 */
export const pictureLimitsOf = (model: unknown): PictureLimits => {
  if (!isBag(model)) return DEFAULT_PICTURE_LIMITS;
  const stated = [model, ...HOLDERS.map((h) => model[h]).filter(isBag)].reduce<Partial<Record<keyof PictureLimits, number>>>((acc, bag) => ({ ...statedIn(bag), ...acc }), {});
  const limits = { ...DEFAULT_PICTURE_LIMITS, ...stated };
  return limits.minRatio <= limits.maxRatio && limits.minSide <= limits.maxSide ? limits : DEFAULT_PICTURE_LIMITS;
};

/**
 * How a picture of width x height becomes one the model takes, or undefined when it takes it as it is. The canvas
 * has the nearest allowed ratio and holds the whole picture; the scale brings its shorter side up to minSide or its
 * longer side down to maxSide. Sides are whole pixels: a widened canvas is rounded up, so its ratio stays in range.
 */
export const fitPlan = (width: number, height: number, limits: PictureLimits): FitPlan | undefined => {
  const ratio = width / height;
  // The canvas in the picture's own pixels, before scaling.
  const wide = ratio < limits.minRatio ? height * limits.minRatio : width;
  const tall = ratio > limits.maxRatio ? width / limits.maxRatio : height;
  const [short, long] = [Math.min(wide, tall), Math.max(wide, tall)];
  const scale = long > limits.maxSide ? limits.maxSide / long : short < limits.minSide ? limits.minSide / short : 1;
  if (scale === 1 && wide === width && tall === height) return undefined;
  const pw = Math.max(1, Math.round(width * scale));
  const ph = Math.max(1, Math.round(height * scale));
  // Rounded up, less a hair for the floating point of an exact product (750 x 0.4 is 300, not 301).
  let cw = pw / ph < limits.minRatio ? Math.ceil(ph * limits.minRatio - 1e-9) : pw;
  let ch = pw / ph > limits.maxRatio ? Math.ceil(pw / limits.maxRatio - 1e-9) : ph;
  // A side rounded just under the shortest allowed is brought up to it (the picture stays as it is, centred).
  if (cw < limits.minSide && cw >= limits.minSide - 1) cw = limits.minSide;
  if (ch < limits.minSide && ch >= limits.minSide - 1) ch = limits.minSide;
  return { from: [width, height], picture: [pw, ph], canvas: [cw, ch] };
};

/**
 * The orientation of a JPEG from its EXIF block (1 to 8), 1 when it has none. 5 to 8 turn the picture a quarter: its
 * width and height as shown are its stored height and width (ffmpeg turns it when it decodes it).
 */
export const jpegOrientation = (b: Uint8Array): number => {
  if (b[0] !== 0xff || b[1] !== 0xd8) return 1;
  for (let o = 2; o + 4 < b.length && b[o] === 0xff;) {
    const marker = b[o + 1] ?? 0;
    const length = ((b[o + 2] ?? 0) << 8) | (b[o + 3] ?? 0);
    if (marker === 0xda || marker === 0xd9) return 1;
    if (marker === 0xe1 && String.fromCharCode(...b.subarray(o + 4, o + 10)) === 'Exif\0\0') return tiffOrientation(b.subarray(o + 10, o + 2 + length));
    o += 2 + length;
  }
  return 1;
};

const tiffOrientation = (t: Uint8Array): number => {
  const little = t[0] === 0x49;
  const u16 = (o: number): number => (little ? (t[o] ?? 0) | ((t[o + 1] ?? 0) << 8) : ((t[o] ?? 0) << 8) | (t[o + 1] ?? 0));
  const u32 = (o: number): number => (little ? u16(o) + u16(o + 2) * 65536 : u16(o) * 65536 + u16(o + 2));
  const ifd = u32(4);
  for (let i = 0, n = u16(ifd); i < n && ifd + 2 + i * 12 + 12 <= t.length; i++) {
    const entry = ifd + 2 + i * 12;
    if (u16(entry) === 0x0112) {
      const value = u16(entry + 8);
      return value >= 1 && value <= 8 ? value : 1;
    }
  }
  return 1;
};

/** The size of a picture as it is shown (a turned JPEG's sides swapped); undefined when its header cannot be read. */
export const shownSize = (bytes: Uint8Array): readonly [number, number] | undefined => {
  try {
    const info = sniffImage(bytes);
    return info.format === 'jpeg' && jpegOrientation(bytes) >= 5 ? [info.height, info.width] : [info.width, info.height];
  } catch (e) {
    if (e instanceof ImageError) return undefined;
    throw e;
  }
};

const size = (s: readonly [number, number]): string => s[0] + 'x' + s[1];
const ratioText = (s: readonly [number, number]): string => String(Math.round((s[0] / s[1]) * 1000) / 1000);

/** The limits in words. */
export const rangeText = (limits: PictureLimits): string =>
  'the video model takes width/height from ' + limits.minRatio + ' to ' + limits.maxRatio + ' and sides of ' + limits.minSide + ' to ' + limits.maxSide + ' px';

/** In words: what was done to a picture, for the result of the clip. */
export const fitText = (plan: FitPlan, limits: PictureLimits): string => {
  const [from, picture, canvas] = [plan.from, plan.picture, plan.canvas];
  const scaled = picture[0] === from[0] && picture[1] === from[1] ? '' : (picture[0] > from[0] ? 'scaled up' : 'scaled down') + ' to ' + size(picture);
  const padded = canvas[0] === picture[0] && canvas[1] === picture[1] ? '' :
    'padded ' + (canvas[0] > picture[0] ? 'left and right' : 'above and below') + ' to ' + size(canvas) + ' (width/height ' + ratioText(canvas) + '; it was ' + ratioText(from) + ') with a blurred, darkened copy of the picture';
  return [scaled, padded].filter(Boolean).join(', then ') + '; nothing of the picture was cut (' + rangeText(limits) + ')';
};

/** The fitted pictures a generator printed (the contract of index.ts); undefined when there are none. */
export const fittedList = (value: unknown): FittedPicture[] | undefined => {
  if (!Array.isArray(value)) return undefined;
  const text = (v: unknown): string | undefined => (typeof v === 'string' ? v.slice(0, 600) : undefined);
  const list = value.flatMap((v): FittedPicture[] => {
    if (!isBag(v)) return [];
    const [file, was, now, how] = [text(v.file), text(v.was), text(v.now), text(v.how)];
    return file && was && now && how ? [{ file, was, now, how }] : [];
  });
  return list.length ? list : undefined;
};

/** A key for what the fit makes of a picture: the same picture and plan, the same request key, whatever bytes ffmpeg writes. */
export const fitKey = (plan: FitPlan): string => 'fit1:' + size(plan.picture) + '@' + size(plan.canvas);

/** The blur of the fill, as a share of the canvas's longer side (ffmpeg's gblur takes a sigma up to 1024). */
const BLUR_SHARE = 1 / 24;
/** How bright the fill is beside the picture: dark enough to read as background, not as part of the picture. */
const FILL_BRIGHTNESS = 0.5;

/** ffmpeg's arguments that write the fitted picture of src to out (plan.from: the size ffmpeg decodes it at). */
const fitArgs = (src: string, out: string, plan: FitPlan): string[] => {
  const [[w, h], [pw, ph], [cw, ch]] = [plan.from, plan.picture, plan.canvas];
  const quality = out.endsWith('.png') ? [] : ['-q:v', '2'];
  if (cw === pw && ch === ph) return ['-y', '-loglevel', 'error', '-i', src, '-vf', 'scale=' + pw + ':' + ph + ':flags=lanczos', '-frames:v', '1', ...quality, out];
  // The fill: the picture scaled to cover the whole canvas (whole pixels, never short of it), centred, blurred, darkened.
  const cover = Math.max(cw / w, ch / h);
  const [bw, bh] = [Math.max(cw, Math.ceil(w * cover)), Math.max(ch, Math.ceil(h * cover))];
  const sigma = Math.min(1024, Math.max(4, Math.round(Math.max(cw, ch) * BLUR_SHARE)));
  const dim = 'colorchannelmixer=rr=' + FILL_BRIGHTNESS + ':gg=' + FILL_BRIGHTNESS + ':bb=' + FILL_BRIGHTNESS;
  const graph = '[0:v]split=2[a][b];' +
    '[a]format=rgb24,scale=' + bw + ':' + bh + ':flags=bilinear,crop=' + cw + ':' + ch + ',gblur=sigma=' + sigma + ',' + dim + '[bg];' +
    '[b]scale=' + pw + ':' + ph + ':flags=lanczos[fg];' +
    // The picture is laid over the fill in RGB: no chroma is halved on its way.
    '[bg][fg]overlay=' + Math.floor((cw - pw) / 2) + ':' + Math.floor((ch - ph) / 2) + ':format=rgb,format=rgb24[out]';
  return ['-y', '-loglevel', 'error', '-i', src, '-filter_complex', graph, '-map', '[out]', '-frames:v', '1', ...quality, out];
};

/** The size ffmpeg decodes a picture at (it turns a JPEG by its EXIF orientation where it can), or undefined. */
const decodedSize = async (rt: Runtime, src: string): Promise<readonly [number, number] | undefined> => {
  const r = await runFfmpegOk(rt, ['-i', src, '-vf', 'showinfo', '-frames:v', '1', '-f', 'null', '-']);
  const m = /\bs:(\d+)x(\d+)\b/.exec(r.stderr);
  return m ? [Number(m[1]), Number(m[2])] : undefined;
};

/** The fitted copy of a picture: its bytes, their type and sha256. src: the user's file, which is only read. */
export interface FittedBytes { readonly bytes: Uint8Array; readonly mimeType: string; readonly sha256: string }

/**
 * Writes the fitted copy of the picture at src in a scratch directory and reads it back. The plan is made again from
 * the size ffmpeg decodes, should that differ from the header's (a turned JPEG on an ffmpeg that does not turn it).
 */
export const fitPicture = async (rt: Runtime, src: string, mimeType: string, plan: FitPlan, limits: PictureLimits): Promise<FittedBytes> => {
  const decoded = await decodedSize(rt, src);
  const used = decoded && (decoded[0] !== plan.from[0] || decoded[1] !== plan.from[1]) ? fitPlan(decoded[0], decoded[1], limits) ?? plan : plan;
  const png = mimeType === 'image/png';
  return withTempDir(rt, 'popost-fit-', async (dir) => {
    const out = rt.path.join(dir, png ? 'fitted.png' : 'fitted.jpg');
    await runFfmpegOk(rt, fitArgs(src, out, used));
    const bytes = await rt.fs.readFile(out);
    return { bytes, mimeType: png ? 'image/png' : 'image/jpeg', sha256: sha256(bytes) };
  });
};
