/**
 * The effects every project shares: a sound of the catalogue is downloaded once into the user's cache
 * (~/.cache/popost/sfx, or POPOST_SFX_DIR) and served from there afterwards, also without a network. Every byte is
 * held to the catalogue's sha256: a download that differs is refused and nothing is kept, a cached file that differs
 * (cut short, changed) is fetched again. All through the Runtime.
 */
import { sha256 } from '../../core/util';
import { checkUrl, readCapped } from '../../providers/api';
import { homeDir } from '../../providers/paths';
import { timeoutSignal } from '../../providers/time';
import type { Runtime } from '../../runtime';
import type { SfxSound } from './catalogue';

const DOWNLOAD_MS = 60_000;
/** No effect of the catalogue is near this size; a larger answer is not a sound of it. */
const MAX_BYTES = 20 * 1024 * 1024;

export const sfxCacheDir = (rt: Runtime): string => rt.env.POPOST_SFX_DIR || rt.path.join(homeDir(rt), '.cache', 'popost', 'sfx');

/** An effect that could not be had: a failed download, or bytes that are not the catalogue's. */
export class SfxUnavailable extends Error {
  override name = 'SfxUnavailable';
}

/** The file of a sound in the cache: its name in the public storage (id and the start of its hash). */
const cacheFile = (rt: Runtime, s: SfxSound): string => rt.path.join(sfxCacheDir(rt), new URL(s.url).pathname.split('/').pop() || s.id);

const download = async (rt: Runtime, s: SfxSound): Promise<Uint8Array> => {
  let response: Response;
  try {
    response = await rt.fetch(checkUrl(s.url, 'effect ' + s.id), { signal: timeoutSignal(rt, DOWNLOAD_MS) });
  } catch (e) {
    throw new SfxUnavailable('The effect "' + s.id + '" could not be downloaded (' + (e instanceof Error ? e.message : String(e)) + ') and is not in the cache yet.');
  }
  if (!response.ok) throw new SfxUnavailable('The effect "' + s.id + '" could not be downloaded (HTTP ' + response.status + ') and is not in the cache yet.');
  const bytes = await readCapped(response, MAX_BYTES).catch(() => { throw new SfxUnavailable('The download of the effect "' + s.id + '" is larger than any effect of the catalogue: refused.'); });
  if (sha256(bytes) !== s.sha256) throw new SfxUnavailable('The download of the effect "' + s.id + '" is not the file the catalogue names (its sha256 differs): refused, nothing kept.');
  return bytes;
};

/**
 * The bytes of a sound of the catalogue: from the cache when the file there is the catalogue's, else downloaded,
 * checked and kept. from: where they came from.
 */
export const cachedSound = async (rt: Runtime, s: SfxSound): Promise<{ bytes: Uint8Array; file: string; from: 'cache' | 'download' }> => {
  const file = cacheFile(rt, s);
  const kept = await rt.fs.readFile(file).catch(() => undefined);
  if (kept && sha256(kept) === s.sha256) return { bytes: kept, file, from: 'cache' };
  const bytes = await download(rt, s);
  await rt.fs.mkdir(rt.path.dirname(file));
  const partial = file + '.' + rt.randomUUID().slice(0, 8) + '.partial';
  await rt.fs.writeFile(partial, bytes);
  await rt.fs.rename(partial, file);
  return { bytes, file, from: 'download' };
};
