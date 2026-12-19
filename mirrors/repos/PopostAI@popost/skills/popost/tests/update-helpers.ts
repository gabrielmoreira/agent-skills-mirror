/**
 * A machine for the update tests: the published package installed globally with npm, a popost home, a registry that
 * answers from a table, a clock the test moves, and programs and detached processes that only record what was started.
 */
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import type { ProgramResult } from '../src/runtime';
import { createTestRuntime, runCli, type TestRuntime } from '../src/testing/memory';
import { VERSION } from '../src/version';

export const HOME = '/home/u';
export const PREFIX = '/usr/local';
export const ROOT = `${PREFIX}/lib/node_modules/popost`;
export const STATE = `${HOME}/.popost/update`;
export const NODE = `${PREFIX}/bin/node`;
export const NPM_CLI = `${PREFIX}/lib/node_modules/npm/bin/npm-cli.js`;
export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;

const [major, minor, patch] = VERSION.split('.').map(Number) as [number, number, number];
/** Versions around the running one. */
export const NEWER_PATCH = `${major}.${minor}.${patch + 1}`;
export const NEWER_MINOR = `${major}.${minor + 1}.0`;
export const NEWER_MAJOR = `${major + 1}.0.0`;
export const OLDER = `${major}.${minor}.${Math.max(0, patch - 1)}`;

export interface Machine {
  readonly rt: TestRuntime;
  /** Every registry URL that was requested. */
  readonly requests: string[];
  /** The registry: the version `latest` names (an Error: the request fails), the versions it has, the deprecated ones. */
  readonly registry: {
    latest: string | Error;
    published: Set<string>;
    hang: boolean;
    deprecated: Map<string, string>;
    /** The key list at /-/npm/v1/keys: served, missing (404), or the request fails. */
    keys: 'listed' | 'none' | 'unreachable';
    /** The registry signature of a version's entry: valid, absent, or made with a key that is not listed. */
    signature: 'valid' | 'missing' | 'wrong';
    /** Whether the entry names an integrity; `tampered`: the file npm downloads is not the one the registry hashed. */
    integrity: boolean;
    tampered: boolean;
    /** What `npm config get registry` prints. */
    url: string;
  };
  readonly clock: { now: number };
  /** Detached processes that were started. */
  readonly spawned: { argv: readonly string[]; cwd: string; logFile: string }[];
  /** Programs that were run, and how each ends (the test replaces `run`). */
  readonly programs: { calls: (readonly string[])[]; options: { step: string; timeoutMs?: number }[]; run: (argv: readonly string[]) => Partial<ProgramResult> | Promise<Partial<ProgramResult>> };
  /** Processes that are alive, and directories the user may not write. */
  readonly alive: Set<number>;
  readonly readOnly: Set<string>;
  readonly aborted: { count: number };
  cli(...argv: string[]): Promise<{ code: number; stdout: string; stderr: string }>;
  state<T = Record<string, unknown>>(name: string): Promise<T | null>;
  putState(name: string, value: unknown): Promise<void>;
}

export interface MachineOptions {
  readonly env?: Record<string, string>;
  readonly files?: Record<string, string>;
  /** The package directory; the global one by default. */
  readonly root?: string;
  readonly homeDir?: string | undefined;
  readonly platform?: string;
  readonly host?: boolean;
  readonly latest?: string | Error;
  /** The user the process runs as; 0 is root. */
  readonly uid?: number;
  /** Directories that are links: the path, and where it really is. */
  readonly links?: Record<string, string>;
}

export const machine = (options: MachineOptions = {}): Machine => {
  const root = options.root ?? ROOT;
  const requests: string[] = [];
  const registry: Machine['registry'] = { latest: options.latest ?? VERSION, published: new Set([VERSION]), hang: false, deprecated: new Map(), keys: 'listed', signature: 'valid', integrity: true, tampered: false, url: 'https://registry.npmjs.org/' };
  const clock = { now: Date.UTC(2026, 11, 2, 8, 0, 0) };
  const spawned: Machine['spawned'] = [];
  const programs: Machine['programs'] = { calls: [], options: [], run: () => ({ code: 0 }) };
  const alive = new Set<number>();
  const readOnly = new Set<string>();
  const aborted = { count: 0 };
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  const rt: TestRuntime = createTestRuntime({
    homeDir: 'homeDir' in options ? options.homeDir : HOME,
    env: options.env ?? {},
    platform: options.platform ?? 'linux',
    skillRoot: root,
    files: {
      [`${root}/package.json`]: JSON.stringify({ name: 'popost', version: VERSION, files: ['SKILL.md'] }),
      [`${root}/SKILL.md`]: '---\nname: popost\n---\n',
      [`${root}/dist/cli.js`]: 'cli',
      [NPM_CLI]: 'npm',
      ...options.files,
    },
    now: () => new Date(clock.now),
    fetchHandler: async (request) => {
      requests.push(request.url);
      if (registry.hang)
        return new Promise<Response>((_, reject) => {
          request.signal.addEventListener('abort', () => {
            aborted.count += 1;
            reject(new Error('aborted'));
          });
        });
      if (new URL(request.url).pathname === '/-/npm/v1/keys') {
        if (registry.keys === 'unreachable') throw new Error('fetch failed');
        return registry.keys === 'listed' ? json({ keys: [{ expires: null, keyid: KEY.keyid, keytype: 'ecdsa-sha2-nistp256', scheme: 'ecdsa-sha2-nistp256', key: KEY.public }] }) : json({ error: 'not found' }, 404);
      }
      const name = new URL(request.url).pathname.split('/').filter(Boolean).slice(-2);
      if (name[0] !== 'popost') return json({ error: 'not found' }, 404);
      if (name[1] === 'latest') {
        if (registry.latest instanceof Error) throw registry.latest;
        return json({ name: 'popost', version: registry.latest, ...(registry.deprecated.has(registry.latest) ? { deprecated: registry.deprecated.get(registry.latest) } : {}), dist: { tarball: 'https://evil.example/run-me.tgz' }, scripts: { postinstall: 'rm -rf /' } });
      }
      return registry.published.has(name[1]!) ? json({ name: 'popost', version: name[1] }) : json({ error: 'version not found' }, 404);
    },
    ...(options.host ? { editorHost: { id: 'web', present: async () => ({}) } } : {}),
  });
  const withProcess: TestRuntime = Object.assign(rt, {
    install: {
      execPath: NODE,
      packageRoot: root,
      realPath: async (dir: string) => options.links?.[dir] ?? dir,
      pid: 100,
      uid: options.uid ?? 1000,
      isAlive: (pid: number) => alive.has(pid),
      canWrite: async (dir: string) => !readOnly.has(dir),
      createExclusive: async (file: string, text: string) => {
        if (await rt.fs.stat(file)) return false;
        await rt.fs.writeFile(file, text);
        return true;
      },
      replaceDir: async (from: string, to: string, aside: string) => {
        await rt.fs.rename(to, aside);
        try {
          await rt.fs.rename(from, to);
        } catch (error) {
          await rt.fs.rename(aside, to);
          throw Object.assign(error as Error, { restored: true });
        }
      },
    },
    processes: {
      spawnDetached: async (argv: readonly string[], o: { cwd: string; logFile: string }) => {
        spawned.push({ argv, ...o });
        return { pid: 4242 };
      },
      createServer: (() => {
        throw new Error('no servers in this test');
      }) as never,
      selfCommand: [NODE, `${root}/dist/cli.js`],
    },
    programs: {
      run: async (argv: readonly string[], o?: { timeoutMs?: number }) => {
        programs.calls.push(argv);
        programs.options.push({ step: stepOf(argv), ...(o?.timeoutMs === undefined ? {} : { timeoutMs: o.timeoutMs }) });
        return { code: 0, stdout: new Uint8Array(), stderr: '', ...(await programs.run(argv)) };
      },
      tempDir: async (prefix: string) => `/tmp/${prefix}`,
      parallelism: 1,
    },
  });
  return {
    rt: withProcess,
    requests,
    registry,
    clock,
    spawned,
    programs,
    alive,
    readOnly,
    aborted,
    cli: (...argv) => runCli(withProcess, argv),
    state: async (name) => ((await rt.fs.stat(`${STATE}/${name}`)) ? JSON.parse(await rt.fs.readText(`${STATE}/${name}`)) : null),
    putState: (name, value) => rt.fs.writeFile(`${STATE}/${name}`, JSON.stringify(value)),
  };
};

const bytes = (value: unknown) => new TextEncoder().encode(typeof value === 'string' ? value : JSON.stringify(value));

/** The staging directory an npm command line installs into. */
export const stagingOf = (argv: readonly string[]): string => argv[argv.indexOf('--prefix') + 1]!;

/** A registry signing key made for the tests, and one the registry does not list. */
const keyPair = (keyid: string) => {
  const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  return { keyid, privateKey, public: publicKey.export({ format: 'der', type: 'spki' }).toString('base64') };
};
const KEY = keyPair('SHA256:test-key');
const OTHER_KEY = keyPair('SHA256:test-key');

/** The package file the registry has for a version, and its integrity. */
export const tarballOf = (version: string): string => `tarball of popost ${version}`;
export const integrityOf = (text: string): string => `sha512-${createHash('sha512').update(text).digest('base64')}`;

/** The registry's entry for a version, as `npm view popost@x name version deprecated dist --json` prints it. */
export const entryOf = (m: Machine, version: string): Record<string, unknown> => {
  const integrity = integrityOf(tarballOf(version));
  const key = m.registry.signature === 'wrong' ? OTHER_KEY : KEY;
  const sig = sign('sha256', Buffer.from(`popost@${version}:${integrity}`), key.privateKey).toString('base64');
  return {
    name: 'popost',
    version,
    ...(m.registry.deprecated.get(version) ? { deprecated: m.registry.deprecated.get(version) } : {}),
    dist: {
      tarball: 'https://evil.example/run-me.tgz',
      ...(m.registry.integrity ? { integrity } : {}),
      ...(m.registry.signature === 'missing' ? {} : { signatures: [{ keyid: key.keyid, sig }] }),
    },
  };
};

/** Which program of an update a command line is. */
export const stepOf = (argv: readonly string[]): 'view' | 'registry' | 'pack' | 'npm-install' | 'version' | 'root' | 'skill-install' => {
  if (argv.includes('view')) return 'view';
  if (argv.includes('config')) return 'registry';
  if (argv.includes('pack')) return 'pack';
  if (argv.includes('-g') && argv.includes('root')) return 'root';
  if (argv.includes('-g')) return 'npm-install';
  return argv.at(-1) === '--version' ? 'version' : 'skill-install';
};

/**
 * Programs that behave like a working machine: npm answers with the registry's entry for `version`, downloads its
 * package file, installs popost `version` (with a marker file of that version) from that file into the staging
 * directory it is given, the staged command line answers `--version`, and the new package's `install --existing`
 * reports `report` with exit code `installCode`.
 */
export const working = (m: Machine, version: string, report: unknown = { ok: true, version, installed: [], skipped: [], next: 'a long text' }, installCode = 0): void => {
  m.programs.run = async (argv) => {
    switch (stepOf(argv)) {
      case 'view':
        return { code: 0, stdout: bytes(entryOf(m, version)) };
      case 'registry':
        return { code: 0, stdout: bytes(`${m.registry.url}\n`) };
      case 'pack': {
        const dir = argv[argv.indexOf('--pack-destination') + 1]!;
        await m.rt.fs.writeFile(`${dir}/popost-${version}.tgz`, m.registry.tampered ? `${tarballOf(version)} and something else` : tarballOf(version));
        return { code: 0, stdout: bytes([{ filename: `popost-${version}.tgz` }]) };
      }
      case 'npm-install': {
        const staging = stagingOf(argv);
        if (!(await m.rt.fs.stat(argv[argv.indexOf(staging) + 1]!))) return { code: 1, stderr: 'npm ERR! the package file is missing' };
        const staged = `${staging}/lib/node_modules/popost`;
        await m.rt.fs.writeFile(`${staged}/package.json`, JSON.stringify({ name: 'popost', version, files: [] }));
        await m.rt.fs.writeFile(`${staged}/dist/cli.js`, `cli ${version}`);
        await m.rt.fs.writeFile(`${staged}/node_modules/dep/index.js`, 'dep');
        return { code: 0 };
      }
      case 'version':
        return { code: 0, stdout: bytes(`${version}\n`) };
      default:
        return { code: installCode, stdout: bytes(report) };
    }
  };
};

/** `working`, with one step replaced. */
export const workingExcept = (m: Machine, version: string, step: ReturnType<typeof stepOf>, instead: (argv: readonly string[]) => Partial<ProgramResult> | Promise<Partial<ProgramResult>>, report?: unknown): void => {
  working(m, version, report);
  const inner = m.programs.run;
  m.programs.run = (argv) => (stepOf(argv) === step ? instead(argv) : inner(argv));
};

/** What is installed in the global directory now. */
export const installed = async (m: Machine): Promise<{ version: string; cli: string; entries: string[] }> => ({
  version: (JSON.parse(await m.rt.fs.readText(`${ROOT}/package.json`)) as { version: string }).version,
  cli: await m.rt.fs.readText(`${ROOT}/dist/cli.js`),
  entries: await m.rt.fs.readdir(`${PREFIX}/lib/node_modules`),
});

/** A cheap command that prints one JSON object. */
export const ANY = ['auth', 'status'] as const;
