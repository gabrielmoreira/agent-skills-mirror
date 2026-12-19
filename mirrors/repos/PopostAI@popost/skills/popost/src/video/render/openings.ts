/**
 * Where footage shows through its overlay: the opening an overlay leaves over its base. An overlay (types.ts Overlay)
 * that paints the whole canvas but a rectangle frames its footage the way a window does, and what the shot is meant to
 * show can lie outside that rectangle; nothing in video.json says where it is. It is measured from the overlay itself:
 * the shot is drawn at a few moments with its picture taken away and its layer painted one flat colour, then another
 * (session.seeThrough); wherever the two pictures differ, the footage shows through. Each moment gives the share of the
 * canvas where it shows and the box round the largest part that does. An opening can move or change over the shot,
 * so it is measured at several moments, never assumed.
 *
 * Bounded: a page at a small scale without the footage's frames, a few moments a segment, two screenshots a moment,
 * and every moment measured once per state of the overlay and its base: kept in the project's .cache/openings under a
 * hash of the segment as video.json writes it, the canvas, the clip's size and the overlay's files (the scene and
 * every file it links to). An overlay may also declare its opening (Overlay.opening): the author's statement of
 * intent, and what stands in when nothing can measure it.
 */
import { sha256, writeAtomic } from '../../core/util';
import type { Runtime } from '../../runtime';
import { pngPixels } from '../measure/fill';
import type { Box, Project, Resolved } from '../types';
import { openSession } from './session';

/** A moment of a segment: the share of the canvas where its footage shows, and the box round the largest part that does (fractions of the canvas; absent when nothing shows). */
export interface OpeningAt { frame: number; share: number; box?: Box }

/** What was measured of one segment's overlay; error: why some moments could not be measured (they are left out). */
export interface Openings { at: OpeningAt[]; error?: string }

/** Footage seen through at least this share (0..1) of a pixel counts as shown there: a tint does not close it, a panel does. */
export const SEE = 0.35;
/** A box at least this share of the canvas's width and height is the whole canvas: marks over full-frame footage. */
export const FULL = 0.97;
/** The longer side of the page that measures, in pixels: a box is known to about half a percent of the canvas. */
const SIDE = 320;
const GROUNDS = ['#ff00ff', '#00ff00'] as const;
const CACHE = '.cache/openings';
const VERSION = 1;

/** Whether an overlay frames its footage at some moment measured: the footage shows in less than the whole canvas. */
export const isOpening = (at: readonly OpeningAt[]): boolean => at.some((o) => !o.box || o.box[2] < FULL || o.box[3] < FULL);

/**
 * count moments of segment k spread over the part of it no transition covers (its frames when transitions take all of
 * it): the middle of each of count equal parts.
 */
export const openingMoments = (r: Resolved, k: number, count = 5): number[] => {
  const seg = r.segments[k];
  if (!seg) return [];
  const t = seg.transition, next = r.segments[k + 1]?.transition;
  let a = t ? Math.max(seg.start, t.a + t.frames) : seg.start, b = next ? Math.min(seg.end, next.a) : seg.end;
  if (b - a < 1) [a, b] = [seg.start, seg.end];
  return [...new Set(Array.from({ length: count }, (_v, i) => a + Math.floor(((i + 0.5) * (b - a)) / count)))];
};

/** The box round the largest 4-connected part of the mask (width x height), and the share of the mask that is set. */
export const largestPart = (mask: Uint8Array, width: number, height: number): { share: number; box?: Box } => {
  const seen = new Uint8Array(mask.length);
  let total = 0, best: { n: number; box: [number, number, number, number] } | undefined;
  const stack: number[] = [];
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i]) continue;
    total++;
    if (seen[i]) continue;
    let n = 0, x0 = width, y0 = height, x1 = -1, y1 = -1;
    seen[i] = 1;
    stack.push(i);
    while (stack.length) {
      const j = stack.pop() as number, x = j % width, y = (j - x) / width;
      n++;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      for (const q of [x > 0 ? j - 1 : -1, x < width - 1 ? j + 1 : -1, y > 0 ? j - width : -1, y < height - 1 ? j + width : -1]) {
        if (q >= 0 && mask[q] && !seen[q]) { seen[q] = 1; stack.push(q); }
      }
    }
    if (!best || n > best.n) best = { n, box: [x0, y0, x1 + 1 - x0, y1 + 1 - y0] };
  }
  const r4 = (v: number): number => Math.round(v * 1e4) / 1e4;
  return { share: r4(total / Math.max(1, mask.length)), ...(best ? { box: [r4(best.box[0] / width), r4(best.box[1] / height), r4(best.box[2] / width), r4(best.box[3] / height)] as Box } : {}) };
};

/** Where the footage shows through, from the two screenshots over the two grounds: what differs by at least SEE of the grounds' difference. */
export const seenThrough = (a: Uint8Array, b: Uint8Array): { share: number; box?: Box } | undefined => {
  const pa = pngPixels(a), pb = pngPixels(b);
  if (!pa || !pb || pa.width !== pb.width || pa.height !== pb.height || pa.channels < 3 || pb.channels < 3) return undefined;
  const mask = new Uint8Array(pa.width * pa.height);
  for (let i = 0; i < mask.length; i++) {
    const p = i * pa.channels, q = i * pb.channels;
    const d = Math.abs((pa.data[p] ?? 0) - (pb.data[q] ?? 0)) + Math.abs((pa.data[p + 1] ?? 0) - (pb.data[q + 1] ?? 0)) + Math.abs((pa.data[p + 2] ?? 0) - (pb.data[q + 2] ?? 0));
    mask[i] = d >= SEE * 765 ? 1 : 0;
  }
  return largestPart(mask, pa.width, pa.height);
};

/** Files a scene links to by a relative path: src, href, url(), import and from. */
const LINK = /(?:\b(?:src|href)\s*=\s*["']([^"']+)["']|url\(\s*["']?([^"')\s]+)|(?:\bfrom|\bimport)\s*["']([^"']+)["'])/g;

/** A hash of a scene and every file of the project it links to, followed through its HTML, CSS and scripts. */
export const sceneFilesHash = async (rt: Runtime, root: string, scene: string): Promise<string> => {
  const pending = [scene];
  const found = new Map<string, string>();
  while (pending.length) {
    const file = rt.path.resolve(root, pending.pop() as string), rel = rt.path.relative(root, file);
    if (!rel || rel.startsWith('..') || rt.path.isAbsolute(rel) || found.has(rel)) continue;
    const bytes = await rt.fs.readFile(file).catch(() => undefined);
    found.set(rel, bytes ? sha256(bytes) : '-');
    if (!bytes || !/\.(?:html?|css|svg|m?js)$/i.test(file)) continue;
    for (const m of new TextDecoder().decode(bytes).matchAll(LINK)) {
      const raw = (m[1] ?? m[2] ?? m[3] ?? '').split(/[?#]/)[0] ?? '';
      if (!raw || /^(?:[a-z]+:|\/)/i.test(raw)) continue;
      try { pending.push(rt.path.relative(root, rt.path.resolve(rt.path.dirname(file), decodeURIComponent(raw)))); } catch { /* not a path */ }
    }
  }
  return sha256(JSON.stringify([...found].sort((x, y) => x[0].localeCompare(y[0]))));
};

interface Cached { version: number; frames: Record<string, { share: number; box?: Box }> }

/** The cache file of segment k: its key is what decides what its overlay draws over the canvas. */
const cacheFile = async (rt: Runtime, root: string, project: Project, r: Resolved, k: number): Promise<string | undefined> => {
  const seg = r.segments[k], base = seg?.base;
  if (!seg || !base || (base.kind !== 'video' && base.kind !== 'image') || !base.overlay) return undefined;
  const written = project.segments.find((s) => s.id === seg.id);
  const overlay = written && 'material' in written.base ? written.base.overlay : undefined;
  if (!overlay) return undefined;
  const size = base.kind === 'video' ? r.footage?.[base.play.material] : undefined;
  const key = sha256(JSON.stringify([VERSION, r.canvas.width, r.canvas.height, SIDE, written, seg.end - seg.start, size ? [size.width, size.height] : null, await sceneFilesHash(rt, root, overlay.scene)]));
  return rt.path.join(root, CACHE, key.slice(0, 32) + '.json');
};

const readCache = async (rt: Runtime, file: string): Promise<Cached> => {
  try {
    const v = JSON.parse(await rt.fs.readText(file)) as Cached;
    return v.version === VERSION && v.frames && typeof v.frames === 'object' ? v : { version: VERSION, frames: {} };
  } catch {
    return { version: VERSION, frames: {} };
  }
};

/**
 * The openings of the overlays of the segments asked for (index -> frames of the video), measured where the cache has
 * no answer. projectDir: as the user typed it. browser false: the cache only (preflight --no-browser); what it lacks
 * is left out, with error saying so. A segment that is not a picture or footage base with an overlay is left out.
 */
export const measureOpenings = async (rt: Runtime, projectDir: string, project: Project, r: Resolved, wants: ReadonlyMap<number, readonly number[]>, o: { browser?: boolean } = {}): Promise<Map<number, Openings>> => {
  const root = rt.path.resolve(rt.cwd, projectDir);
  const jobs: { k: number; file: string; cached: Cached; missing: number[] }[] = [];
  for (const [k, frames] of wants) {
    const file = await cacheFile(rt, root, project, r, k);
    const seg = r.segments[k];
    if (!file || !seg) continue;
    const cached = await readCache(rt, file);
    jobs.push({ k, file, cached, missing: [...new Set(frames)].filter((n) => n >= seg.start && n < seg.end && !cached.frames[String(n - seg.start)]).sort((a, b) => a - b) });
  }
  let error: string | undefined;
  if (jobs.some((j) => j.missing.length)) {
    if (o.browser === false) error = 'not measured: the check ran without a browser';
    else {
      const scale = Math.min(1, SIDE / Math.max(r.canvas.width, r.canvas.height));
      const session = await openSession(rt, projectDir, { scale, lazyScenes: true, pictures: false, reuse: false }).catch((e: unknown) => {
        error = 'not measured: ' + (e instanceof Error ? e.message.split('\n')[0] : String(e));
        return undefined;
      });
      if (session) {
        try {
          for (const j of jobs) {
            const seg = r.segments[j.k];
            if (!seg) continue;
            for (const n of j.missing) {
              const [a, b] = await session.seeThrough(n, seg.id, GROUNDS);
              const seen = a && b ? seenThrough(a, b) : undefined;
              if (seen) j.cached.frames[String(n - seg.start)] = seen;
            }
            await rt.fs.mkdir(rt.path.dirname(j.file));
            await writeAtomic(rt, j.file, JSON.stringify(j.cached) + '\n');
          }
        } catch (e) {
          error = 'not measured: ' + (e instanceof Error ? e.message.split('\n')[0] : String(e));
        } finally {
          await session.close().catch(() => undefined);
        }
      }
    }
  }
  const out = new Map<number, Openings>();
  for (const j of jobs) {
    const seg = r.segments[j.k];
    const frames = [...new Set(wants.get(j.k) ?? [])].sort((a, b) => a - b);
    const at = frames.flatMap((n) => {
      const c = seg ? j.cached.frames[String(n - seg.start)] : undefined;
      return c ? [{ frame: n, share: c.share, ...(c.box ? { box: c.box } : {}) }] : [];
    });
    out.set(j.k, { at, ...(at.length < frames.length && error ? { error } : {}) });
  }
  return out;
};
