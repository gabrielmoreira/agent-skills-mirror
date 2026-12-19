/**
 * The build step of video footage. Before check and resolve: read every video material's file with probe() (rate,
 * exact frame count, size, sound, colour tags). After resolve: extract the frames the timeline shows into
 * <project>/.cache/video/<key>/ and record that directory in the resolved timeline, so the page finds them.
 * The key hashes the file's path, size and modification time and the extraction size: a second build reuses the
 * pictures, and a changed file or size gets a new directory. What the build no longer needs of the cache is removed at
 * its end (cache/frames.ts): the directories of files the project no longer has, the ones unused for a day, and the
 * least recently used ones above the size cap.
 */
import { sha256 } from '../../core/util';
import type { Runtime } from '../../runtime';
import type { FootageFacts, FootageInfo, Project, Resolved, ResolvedFootage } from '../types';
import { heavyJobs, mapLimit } from '../host';
import { isOutside } from '../project/check';
import { cameraPeak } from '../timeline/frame';
import { restBoxes } from '../presets/window';
import { usedFrames, usedSequences } from '../timeline/footage';
import { EXTRACT_VERSION, INTERPOLATE_VERSION, extractFrames, interpolateFrames, readFootage, type FootageColour } from '../media/footage';
import { FOOTAGE_CACHE, markUsed, sweepFrames } from '../cache/frames';
import type { FootageHold } from '../cache/holds';

export { FOOTAGE_CACHE } from '../cache/frames';

export interface FootageProbe {
  /** Codecs that common browsers decode directly; other sources keep extracted frame pictures. */
  native?: Record<string, boolean>;
  /** For check and resolve. */
  info: Record<string, FootageInfo>;
  colour: Record<string, FootageColour>;
}

export interface FootageStats {
  /** Pictures written by this build, and pictures found in the cache. */
  extracted: number;
  reused: number;
  ms: number;
  /** The size of the frame cache after the build, and what the build removed from it. */
  cacheBytes?: number;
  freedBytes?: number;
  /** Set when the frames this timeline shows are alone larger than the cache's size cap: they stay. */
  overCap?: { neededBytes: number; capBytes: number };
}

export interface ExtractOptions {
  /** The render scale, so a half-size render extracts half-size pictures. */
  scale?: number;
  /** The caller shows the pictures for longer than the build (a render page, the preview): the directories are named in it before anything is removed. */
  hold?: FootageHold;
}

/** Reads every video material whose file lies inside the project and exists (check reports the others). */
export const probeFootage = async (rt: Runtime, project: Project, projectDir: string): Promise<FootageProbe> => {
  const root = rt.path.resolve(rt.cwd, projectDir);
  const strictSpeechRoot = await rt.fs.stat(rt.path.join(root, 'replication.json')) ? root : undefined;
  const named = project.materials.filter((m) => m.kind === 'video' && m.file && !isOutside(m.file));
  const videos = (await Promise.all(named.map(async (m) => ((await rt.fs.stat(rt.path.resolve(root, m.file ?? ''))) === null ? [] : [m])))).flat();
  const read = await mapLimit(videos, heavyJobs(rt), async (m) => {
    try {
      return { id: m.id, ...(await readFootage(rt, rt.path.resolve(root, m.file ?? ''), { strictSpeechRoot })) };
    } catch (e) {
      return { id: m.id, error: (e instanceof Error ? e.message : String(e)).split('\n')[0] ?? 'unreadable' };
    }
  });
  return {
    native: Object.fromEntries(read.map(x => [x.id, 'native' in x && x.native])),
    info: Object.fromEntries(read.map((x) => [x.id, 'facts' in x ? x.facts : { error: x.error ?? 'unreadable' }] as const)),
    colour: Object.fromEntries(read.flatMap((x) => ('colour' in x ? [[x.id, x.colour] as const] : []))),
  };
};

/**
 * The size to extract a material's frames at: as large as its largest use needs on the canvas times the render scale
 * (a base fills the canvas, grown by its camera; an item fills its box), never larger than the source.
 */
export const extractSize = (r: Resolved, id: string, src: Pick<FootageFacts, 'width' | 'height'>, scale = 1): { width: number; height: number } => {
  const W = r.canvas.width * scale;
  const H = r.canvas.height * scale;
  const need = (w: number, h: number, fit: 'cover' | 'contain'): number => (fit === 'cover' ? Math.max(w / src.width, h / src.height) : Math.min(w / src.width, h / src.height));
  const factors = [
    ...r.segments.flatMap((s, k) => (s.base.kind === 'video' && s.base.play.material === id ? [need(W, H, s.base.fit) * cameraPeak(r, k)] : [])),
    // A window that moves is as large as the largest box it rests in (presets/window.ts).
    ...r.items.flatMap((it) => (it.play?.material === id ? restBoxes(it).map((b) => need(b[2] * W, b[3] * H, it.fit ?? 'contain')) : [])),
  ];
  const f = Math.min(1, Math.max(0, ...factors));
  return { width: Math.max(2, Math.round(src.width * f)), height: Math.max(2, Math.round(src.height * f)) };
};

/**
 * The cache directory of a key, made one level at a time. Each level must resolve inside the project before anything
 * is made in it, so a .cache that links out of the project is refused and nothing is written there. A file system
 * without realpath has no links, so there is nothing to resolve.
 */
const cacheDir = async (rt: Runtime, projectDir: string, rel: string): Promise<string> => {
  const realpath = rt.fs.realpath?.bind(rt.fs);
  const start = rt.path.resolve(rt.cwd, projectDir);
  const root = realpath ? await realpath(start) : start;
  let dir = start;
  for (const part of rel.split('/')) {
    dir = rt.path.join(dir, part);
    await rt.fs.mkdir(dir);
    if (!realpath) continue;
    const real = await realpath(dir);
    const inside = rt.path.relative(root, real);
    if (inside === '' || inside.startsWith('..') || rt.path.isAbsolute(inside))
      throw new Error('The frame cache ' + dir + ' resolves to ' + real + ', outside the project directory. Remove the link so that the cache stays inside the project.');
  }
  return dir;
};

/**
 * The directory of a clip at an extraction size, and the clip itself (its path, size and date) whatever the size. An
 * interpolated sequence (resample 'interpolate') has a directory of its own, keyed also by its use's in and speed and
 * the canvas rate; it belongs to the same clip.
 */
const keyOf = async (rt: Runtime, projectDir: string, src: string, size: { width: number; height: number }, sequence?: { key: string; fps: number }): Promise<{ key: string; source: string }> => {
  const file = rt.path.resolve(rt.cwd, projectDir, src);
  const info = await rt.fs.stat(file);
  if (!info) throw new Error('The video material ' + src + ' disappeared while the page was built. Build it again.');
  const own = sequence ? [INTERPOLATE_VERSION, sequence.key, sequence.fps] : [];
  return {
    key: sha256(JSON.stringify([EXTRACT_VERSION, src, info.size, info.mtimeMs, size.width, size.height, ...own])).slice(0, 16),
    source: sha256(JSON.stringify([EXTRACT_VERSION, src, info.size, info.mtimeMs])).slice(0, 16),
  };
};

/**
 * Extracts the frames the timeline shows (missing ones only) and returns the timeline with each footage's dir set,
 * then removes from the cache what this state of the project no longer needs (never a failure of the build).
 */
export const extractFootage = async (rt: Runtime, r: Resolved, projectDir: string, probed: FootageProbe, opts: ExtractOptions = {}): Promise<{ resolved: Resolved; stats: FootageStats }> => {
  const t0 = performance.now();
  const started = rt.now().getTime();
  const used = usedFrames(r);
  const stats = { extracted: 0, reused: 0 };
  const jobs = await Promise.all(Object.entries(r.footage ?? {}).map(async ([id, f]) => {
    const facts = probed.info[id];
    const colour = probed.colour[id];
    if (!facts || 'error' in facts || !colour) throw new Error('extractFootage: video material "' + id + '" was not probed. Pass the result of probeFootage for this project.');
    const size = extractSize(r, id, facts, opts.scale);
    return { id, f, facts, size, colour, ...(await keyOf(rt, projectDir, f.src, size)) };
  }));
  const sequences = await Promise.all(usedSequences(r).map(async (use) => {
    const job = jobs.find((x) => x.id === use.material) as (typeof jobs)[number];
    return { use, job, ...(await keyOf(rt, projectDir, job.f.src, job.size, { key: use.key, fps: r.canvas.fps })) };
  }));
  const keys = [...jobs.map((j) => j.key), ...sequences.map((s) => s.key)];
  // The directories first: a cache that links out of the project is refused before the hold writes anything into it.
  const dirs = new Map<string, string>();
  for (const key of keys) dirs.set(key, await cacheDir(rt, projectDir, FOOTAGE_CACHE + '/' + key));
  await opts.hold?.keep(keys);
  const footage: Record<string, ResolvedFootage> = {};
  // One material at a time: each ffmpeg run already uses every core.
  for (const j of jobs) {
    const dir = dirs.get(j.key) as string;
    const res = await extractFrames(rt, { file: rt.path.resolve(rt.cwd, projectDir, j.f.src), dir, frames: used.get(j.id) ?? [], ...j.size, colour: j.colour });
    await markUsed(rt, dir, j.source, rt.now().getTime());
    stats.extracted += res.extracted;
    stats.reused += res.reused;
    footage[j.id] = { ...j.f, dir: FOOTAGE_CACHE + '/' + j.key };
  }
  for (const { use, job, key, source } of sequences) {
    const dir = dirs.get(key) as string;
    const res = await interpolateFrames(rt, { file: rt.path.resolve(rt.cwd, projectDir, job.f.src), dir, in: use.play.in, speed: use.play.speed, canvasFps: r.canvas.fps, count: use.count, ...job.size, colour: job.colour, source: job.facts });
    await markUsed(rt, dir, source, rt.now().getTime());
    stats.extracted += res.extracted;
    stats.reused += res.reused;
    const f = footage[use.material] as ResolvedFootage;
    footage[use.material] = { ...f, sequences: { ...f.sequences, [use.key]: { frames: f.sequences?.[use.key]?.frames ?? use.count, dir: FOOTAGE_CACHE + '/' + key } } };
  }
  const swept = await sweepFrames(rt, rt.path.resolve(rt.cwd, projectDir), { needed: keys, sources: jobs.map((j) => j.source), started, ...(opts.hold ? { ownHold: opts.hold.id } : {}) }).catch(() => undefined);
  const cache = swept ? { cacheBytes: swept.bytes, freedBytes: swept.freedBytes, ...(swept.over ? { overCap: swept.over } : {}) } : {};
  return { resolved: { ...r, footage }, stats: { ...stats, ms: Math.round(performance.now() - t0), ...cache } };
};

/**
 * A build that shows no extracted frames (no video, or the Studio playing the clips themselves): the caller's hold
 * names nothing, and the cache loses the directories of clips the project no longer has.
 */
export const releaseFootage = async (rt: Runtime, r: Resolved, projectDir: string, opts: ExtractOptions = {}): Promise<void> => {
  const started = rt.now().getTime();
  await opts.hold?.keep([]);
  const root = rt.path.resolve(rt.cwd, projectDir);
  if (!(await rt.fs.stat(rt.path.join(root, FOOTAGE_CACHE)))) return;
  const sources = await Promise.all(Object.values(r.footage ?? {}).map(async (f) => (await keyOf(rt, projectDir, f.src, { width: 0, height: 0 })).source));
  await sweepFrames(rt, root, { sources, started });
};
