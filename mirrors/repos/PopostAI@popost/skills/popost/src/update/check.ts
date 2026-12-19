/**
 * Asking the npm registry which version is published. The daily check makes one request, `GET <registry>/popost/latest`,
 * and, the first time that names a newer version, a second one, `GET <registry>/popost/<running version>`, to see that
 * the running build is a published one. A request that fails is tried again after an hour, not by every command. Only
 * the `name` and `version` strings of the answer and whether it carries a `deprecated` text are read, and a version
 * must be plain semver; nothing else the registry says is used, and nothing it names is ever run. A deprecated version
 * is announced and never installed automatically: `npm deprecate` is how a bad release is stopped.
 *
 * These are the requests of the check. An update makes more, when it runs: npm's own (`npm view`, `npm pack`,
 * `npm install`, with npm's registry, proxy and sign-in settings) and one from this process for the registry's signing
 * keys, `GET <registry>/-/npm/v1/keys` (update/verify.ts).
 */
import type { Runtime } from '../runtime';
import { VERSION } from '../version';
import { PACKAGE_NAME } from './install-kind';
import { offer, parseVersion } from './semver';
import { DAY_MS, HOUR_MS, readState, since, writeState, type CheckState, type UpdatePaths } from './state';

export const DEFAULT_REGISTRY = 'https://registry.npmjs.org';
/** One request may take this long; a command never waits for it (update/session.ts). */
export const REQUEST_TIMEOUT_MS = 2500;

export const httpUrl = (value: string | undefined): string | undefined => {
  const text = (value ?? '').trim().replace(/^["']|["']$/g, '');
  if (!/^https?:\/\//i.test(text) || text.includes('${')) return undefined;
  try {
    return new URL(text).href.replace(/\/+$/, '');
  } catch {
    return undefined;
  }
};

/**
 * The registry npm is set to use: `npm_config_registry` in the environment, then the `registry=` line of `~/.npmrc`,
 * then the official one. A mirror people configure for npm so serves the check too, as it will serve the install.
 */
export const registryUrl = async (rt: Runtime): Promise<string> => {
  const fromEnv = httpUrl(rt.env.npm_config_registry) ?? httpUrl(rt.env.NPM_CONFIG_REGISTRY);
  if (fromEnv) return fromEnv;
  if (rt.homeDir !== undefined) {
    try {
      const file = rt.path.join(rt.homeDir, '.npmrc');
      if (await rt.fs.stat(file)) {
        const line = /^\s*registry\s*=\s*(.+?)\s*$/m.exec(await rt.fs.readText(file))?.[1];
        const fromFile = httpUrl(line);
        if (fromFile) return fromFile;
      }
    } catch {
      // an unreadable .npmrc: the official registry
    }
  }
  return DEFAULT_REGISTRY;
};

/** The request with its own time limit, joined to the caller's abort signal. */
export const registryGet = async (rt: Runtime, url: string, signal?: AbortSignal, timeoutMs = REQUEST_TIMEOUT_MS): Promise<Response> => {
  const limit = new AbortController();
  const stop = () => limit.abort();
  const timer = setTimeout(stop, timeoutMs);
  signal?.addEventListener('abort', stop, { once: true });
  if (signal?.aborted) stop();
  try {
    return await rt.fetch(url, { headers: { accept: 'application/json' }, signal: limit.signal, redirect: 'follow' });
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', stop);
  }
};

export interface Published {
  readonly version: string;
  /** The registry marks the version as deprecated (`npm deprecate`): it is never installed automatically. */
  readonly deprecated: boolean;
}

/** `deprecated` in a registry answer: any text but the empty one (`npm deprecate popost@x ""` takes the mark away). */
export const isDeprecated = (value: unknown): boolean => (typeof value === 'string' ? value.trim() !== '' : value === true);

/** What the `latest` tag names. Throws when the registry cannot be reached or answers with anything else. */
export const fetchLatestRelease = async (rt: Runtime, signal?: AbortSignal): Promise<Published> => {
  const response = await registryGet(rt, `${await registryUrl(rt)}/${PACKAGE_NAME}/latest`, signal);
  if (!response.ok) throw new Error(`registry answered ${response.status}`);
  const data = (await response.json()) as { name?: unknown; version?: unknown; deprecated?: unknown };
  if (data?.name !== PACKAGE_NAME || !parseVersion(data.version)) throw new Error('registry answer is not a popost version');
  return { version: data.version as string, deprecated: isDeprecated(data.deprecated) };
};

/** The version the `latest` tag names. */
export const fetchLatest = async (rt: Runtime, signal?: AbortSignal): Promise<string> => (await fetchLatestRelease(rt, signal)).version;

/** Whether the registry has `version`: false only on a clear "no such version" (404). Throws when it cannot tell. */
export const fetchPublished = async (rt: Runtime, version: string, signal?: AbortSignal): Promise<boolean> => {
  const response = await registryGet(rt, `${await registryUrl(rt)}/${PACKAGE_NAME}/${encodeURIComponent(version)}`, signal);
  if (response.status === 404) return false;
  if (!response.ok) throw new Error(`registry answered ${response.status}`);
  const data = (await response.json()) as { name?: unknown; version?: unknown };
  return data?.name === PACKAGE_NAME && data.version === version;
};

/** No request is due: the last answer is under a day old, or the last failed request under an hour. */
export const checkIsFresh = (rt: Runtime, state: CheckState | null): boolean =>
  since(rt, state?.checkedAt) < DAY_MS || since(rt, state?.triedAt) < HOUR_MS;

/** Whether the running version is a published one, from the cache (`undefined`: not asked yet for this version). */
export const runningPublished = (state: CheckState | null): boolean | undefined =>
  state?.running?.version === VERSION ? state.running.published : undefined;

/**
 * One check: asks the registry and stores the answer. Never throws; a failure only records that a request was tried.
 * Returns the stored state, or null when nothing could be learnt.
 */
export const refreshCheck = async (rt: Runtime, paths: UpdatePaths, signal?: AbortSignal): Promise<CheckState | null> => {
  const triedAt = rt.now().toISOString();
  // A home that cannot be written remembers no request, so none is made: otherwise every command would ask the registry.
  if (!(await writeState(rt, paths.check, { ...((await readState<CheckState>(rt, paths.check)) ?? {}), triedAt }))) return null;
  try {
    const { version: latest, deprecated } = await fetchLatestRelease(rt, signal);
    const before = (await readState<CheckState>(rt, paths.check)) ?? {};
    let running = before.running?.version === VERSION ? before.running : undefined;
    if (!running && offer(VERSION, latest) !== 'none') running = { version: VERSION, published: await fetchPublished(rt, VERSION, signal) };
    const { deprecated: _was, ...kept } = before;
    const next: CheckState = { ...kept, latest, ...(deprecated ? { deprecated: true } : {}), checkedAt: rt.now().toISOString(), triedAt, ...(running ? { running } : {}) };
    await writeState(rt, paths.check, next);
    return next;
  } catch {
    return null;
  }
};
