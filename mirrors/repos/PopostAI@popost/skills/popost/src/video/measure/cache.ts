/** Reuse unchanged video measurements across describe, compare and review commands; never trust a path or mtime. */
import type { Runtime } from '../../runtime';
import { sha256, sha256File } from '../../core/util';
import { VERSION } from '../../version';
import { runFfmpeg } from '../media/ffmpeg';
import type { Measure } from '../types';
import { measureVideo, type MeasureOptions } from './index';

/**
 * @2: shots carry the frames they repeat at a steady interval (ShotMeasure.repeats), which an older record lacks.
 * @3: a cover at the start is no shot of its own (Measure.cover).
 */
const FORMAT = 'popost-video-measure@3';
const tools = new WeakMap<Runtime, Promise<string>>();
const pending = new WeakMap<Runtime, Map<string, Promise<Measure>>>();

const toolIdentity = (rt: Runtime): Promise<string> => {
  let promise = tools.get(rt);
  if (!promise) {
    promise = runFfmpeg(rt, ['-version']).then((r) => {
      if (r.code !== 0 || !r.stdout.length) throw new Error('FFmpeg version is unavailable for the measurement cache.');
      return sha256(r.stdout);
    });
    tools.set(rt, promise);
  }
  return promise;
};

const isMeasure = (value: unknown): value is Measure => {
  if (!value || typeof value !== 'object') return false;
  const m = value as Measure;
  return m.version === 1 && Boolean(m.source) && Number.isFinite(m.source.frames) && m.source.frames > 0
    && Number.isFinite(m.source.fps) && m.source.fps > 0 && Array.isArray(m.shots) && m.shots.length > 0
    && Array.isArray(m.boundaries) && Boolean(m.rhythm) && Boolean(m.motion) && Boolean(m.signature);
};

/** Cache failure only removes the optimization. The original measurement and all quality checks still run. */
export const measureCached = async (rt: Runtime, file: string, opts: MeasureOptions = {}): Promise<Measure> => {
  if (rt.env.POPOST_VIDEO_CACHE === 'off') return measureVideo(rt, file, opts);
  const source = await sha256File(rt, file);
  const tool = await toolIdentity(rt).catch(() => undefined);
  if (!tool) return measureVideo(rt, file, opts);
  const key = sha256(JSON.stringify({ format: FORMAT, version: VERSION, source, tool, maxSeconds: opts.maxSeconds ?? null, ...(opts.hardCuts ? { hardCuts: true } : {}), ...(opts.cover ? { cover: true } : {}) }));
  // describe may name --project while compare discovers its project from the render. Sharing the working-directory
  // cache lets both reuse the same reference without trusting another project's content or metadata.
  const root = rt.path.resolve(rt.cwd);
  const cache = rt.path.join(root, '.popost', 'video-cache', 'measure', key + '.json');
  const cached = await rt.fs.readText(cache).then((text): Measure | undefined => {
    const record = JSON.parse(text) as { format?: string; key?: string; checksum?: string; measure?: unknown };
    return record.format === FORMAT && record.key === key && isMeasure(record.measure)
      && record.checksum === sha256(JSON.stringify(record.measure)) ? record.measure : undefined;
  }).catch(() => undefined);
  if (cached) { opts.onStage?.('reusing the unchanged video measurement'); return cached; }
  let work = pending.get(rt);
  if (!work) { work = new Map(); pending.set(rt, work); }
  let promise = work.get(key);
  if (!promise) {
    promise = (async () => {
      const measure = await measureVideo(rt, file, opts);
      // A source replaced during measurement cannot populate a valid entry for either version.
      if (source === await sha256File(rt, file)) {
        const temporary = cache + '.' + rt.randomUUID() + '.tmp';
        try {
          await rt.fs.writeFile(temporary, JSON.stringify({ format: FORMAT, key, checksum: sha256(JSON.stringify(measure)), measure }));
          await rt.fs.rename(temporary, cache);
        } catch {
          await rt.fs.rm(temporary).catch(() => undefined);
        }
      }
      return measure;
    })();
    work.set(key, promise);
    void promise.finally(() => work?.delete(key)).catch(() => undefined);
  }
  // A caller may annotate the returned reading; it must not mutate another caller's in-flight result.
  return JSON.parse(JSON.stringify(await promise)) as Measure;
};
