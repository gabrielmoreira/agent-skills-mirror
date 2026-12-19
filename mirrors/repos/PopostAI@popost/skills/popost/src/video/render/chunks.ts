/**
 * Renders that draw only what changed. A whole render is encoded in chunks: short shots are joined, long shots split
 * every four seconds from their start. Every chunk is kept in the project's .cache/render-chunks/ by a key of everything
 * its frames show: the page's state of each frame (the stage's markup and the scenes on screen with their time), the
 * bytes of every picture that markup names, of each scene's file and of the files the page and the scenes load, the
 * fonts, and the render's settings (size, picture format, quality, frame rate, browser, page code). A frame of a video
 * material counts by its bytes, not by the cache directory it was extracted into: that directory is named by the
 * clip's date, which a copy or a download changes without changing a picture. A render after a local fix copies the
 * chunks whose key it has and draws the others; the picture is the same as drawn again, since a frame is a function of
 * its state. Only the chunks of the last render of each size and setting are kept.
 */
import { sha256 } from '../../core/util';
import type { Runtime } from '../../runtime';
import { PAGE_BUNDLE } from '../compile/page-bundle';
import type { Resolved } from '../types';
import type { ImageFormat, Session } from './session';

export const CHUNK_DIR = '.cache/render-chunks';
const VERSION = 1;
/** Bound a long single scene so a local timeline edit need not invalidate the entire video. */
export const MAX_CHUNK_SECONDS = 4;

/**
 * A long range split every `longest` frames from its start, a rest shorter than `shortest` kept with the chunk before
 * it: a shot made longer or shorter changes its last chunk (or its last two), not every chunk of it.
 */
const splitLong = ([from, to]: [number, number], longest: number, shortest: number): [number, number][] => {
  const cuts = Array.from({ length: Math.max(0, Math.floor((to - from - shortest) / longest)) }, (_, k) => from + (k + 1) * longest);
  return [from, ...cuts].map((start, k): [number, number] => [start, cuts[k] ?? to]);
};

/** The frames of each chunk: per segment, split every four seconds; one shorter than a second joined to the next (the last to the one before). */
export const chunkRanges = (r: Resolved): [number, number][] => {
  const shortest = Math.max(1, Math.round(r.canvas.fps));
  const bounds = [...new Set([0, ...r.segments.map((s) => s.start).filter((f) => f > 0 && f < r.frames), r.frames])].sort((a, b) => a - b);
  const joined = bounds.slice(1).reduce<[number, number][]>((out, end, i) => {
    const last = out[out.length - 1];
    return last && last[1] - last[0] < shortest ? [...out.slice(0, -1), [last[0], end]] : [...out, [bounds[i] as number, end]];
  }, []);
  const tail = joined[joined.length - 1], before = joined[joined.length - 2];
  const ranges = tail && before && tail[1] - tail[0] < shortest ? [...joined.slice(0, -2), [before[0], tail[1]] as [number, number]] : joined;
  const longest = Math.max(shortest, Math.round(r.canvas.fps * MAX_CHUNK_SECONDS));
  return ranges.flatMap((range) => splitLong(range, longest, shortest));
};

/** Folders whose files a scene loads by convention (scene check's fixes name them), hashed even before a scene asks. */
const SHARED_DIRS = ['assets', 'lib', 'css', 'fonts'];
const SOUND = /\.(wav|mp3|m4a|aac|flac|ogg|opus)$|\.(sound|music|speech|voice|words)\.json$/i;

/** What the keys of one render share, and the hashes of the files they name, read once each. */
export interface KeyContext {
  /** The render's settings, the page code and the fonts. */
  settings: string;
  root: string;
  /** Each segment's base as the timeline has it (a scene's file, its time offset, its slots). */
  bases: string[];
  /** Each segment's scene file: a scene base's, or the overlay's of a picture or video base. */
  scenes: (string | undefined)[];
  hashes: Map<string, Promise<string>>;
  /** The files a scene can load besides its own HTML, read once when the render starts. */
  shared: string;
}

const fileHash = (rt: Runtime, c: Pick<KeyContext, 'root' | 'hashes'>, rel: string): Promise<string> => {
  const known = c.hashes.get(rel);
  if (known) return known;
  const read = rt.fs.readFile(rt.path.join(c.root, rel)).then((b) => sha256(b), () => 'missing');
  c.hashes.set(rel, read);
  return read;
};

const filesBelow = async (rt: Runtime, dir: string, rel: string): Promise<string[]> => {
  const names = await rt.fs.readdir(rt.path.join(dir, rel)).catch(() => [] as string[]);
  const nested = await Promise.all(names.filter((n) => !n.startsWith('.')).sort().map(async (n) => {
    const child = rel + '/' + n, st = await rt.fs.stat(rt.path.join(dir, child));
    return st?.isDirectory ? filesBelow(rt, dir, child) : st?.isFile ? [child] : [];
  }));
  return nested.flat();
};

/** A scene's own file: keyed with the frames that show it, not with every scene. */
const sceneFile = (f: string): boolean => f.startsWith('scenes/') && /\.html?$/i.test(f);

/**
 * The hash of the files a scene can load besides its own HTML: what the page and its scenes asked for while they were
 * prepared, and the shared folders. Read when the render starts, before any frame: the same project gives the same
 * hash whatever was drawn before. Video frames (.cache) are keyed with the frames whose markup names them.
 */
const sharedKey = async (rt: Runtime, c: Omit<KeyContext, 'shared' | 'settings'>, session: Session): Promise<string> => {
  const listed = (await Promise.all(SHARED_DIRS.map((d) => filesBelow(rt, c.root, d)))).flat();
  const files = [...new Set([...session.served(), ...listed])].filter((f) => !f.startsWith('.') && !SOUND.test(f) && !sceneFile(f)).sort();
  return sha256((await Promise.all(files.map(async (f) => f + '=' + (await fileHash(rt, c, f))))).join('\n'));
};

/** What every key of a render shares; call it once the pages are open, before any frame is drawn. */
export const keyContext = async (rt: Runtime, root: string, session: Session, o: { image: ImageFormat; quality: number; crf: number }): Promise<KeyContext> => {
  const r = session.resolved;
  const base = { root, bases: r.segments.map((s) => JSON.stringify(s.base)), scenes: r.segments.map((s) => (s.base.kind === 'scene' ? s.base.src : s.base.kind === 'color' ? undefined : s.base.overlay?.src)), hashes: new Map<string, Promise<string>>() };
  const fonts = await Promise.all((r.fonts ?? []).map(async (f) => f.family + '=' + (await fileHash(rt, base, f.src))));
  const settings = sha256(JSON.stringify({ version: VERSION, page: sha256(PAGE_BUNDLE), browser: session.browser, width: session.width, height: session.height, fps: r.canvas.fps, ...o, fonts }));
  return { ...base, settings, shared: await sharedKey(rt, base, session) };
};

/** Addresses of the files a markup shows (src="…" and url(…)), as paths in the project. */
const picturesOf = (markup: string): string[] => {
  const found = [...markup.matchAll(/\bsrc="([^"]*)"/g), ...markup.matchAll(/url\((?:&quot;|["'])?([^)"'&]+)/g)].map((m) => (m[1] ?? '').replace(/&amp;/g, '&'));
  return [...new Set(found.filter((u) => u && !u.startsWith('#') && !/^(data|blob|about):/.test(u)).map((u) => decodeURIComponent(u.replace(/^\/+/, '').split(/[?#]/)[0] ?? '')))].sort();
};

/** A frame extracted from a video material (compile/footage.ts), as the page names it: .cache/video/<key>/<frame>.png. */
const FOOTAGE_FRAME = /\.cache\/video\/[0-9a-f]{16}\/\d+\.png/g;

/**
 * The key of one frame from the page's state (Session.state). In the markup a frame of a video material is replaced by
 * its bytes, where it stands: the extraction directory changes with the clip's date, the picture does not.
 */
export const frameKey = async (rt: Runtime, c: KeyContext, state: { markup: string; scenes: { segment: number; seconds: number }[] }): Promise<string> => {
  const named = picturesOf(state.markup);
  const hashes = new Map(await Promise.all(named.map(async (p): Promise<[string, string]> => [p, await fileHash(rt, c, p)])));
  const markup = state.markup.replace(FOOTAGE_FRAME, (p) => 'footage:' + (hashes.get(p) ?? p));
  const pictures = named.filter((p) => p.replace(FOOTAGE_FRAME, '') !== '').map((p) => p + '=' + (hashes.get(p) ?? ''));
  const scenes = await Promise.all(state.scenes.map(async (s) => {
    const file = c.scenes[s.segment];
    return (c.bases[s.segment] ?? '') + '@' + s.seconds.toFixed(6) + (file ? '=' + (await fileHash(rt, c, file)) : '');
  }));
  return sha256([markup, ...scenes, ...pictures, scenes.length ? c.shared : ''].join('\n'));
};

/** The key of a chunk: the render's settings and the keys of its frames, in order. */
export const chunkKey = (c: KeyContext, frames: readonly string[]): string => sha256(c.settings + '\n' + frames.join('\n'));

/** Where the chunks of renders with these settings are kept. */
export const chunkDir = (rt: Runtime, c: KeyContext): string => rt.path.join(c.root, CHUNK_DIR, c.settings.slice(0, 16));
