/** `popost update`: npm installs the newest package, the NEW package's `popost install` refreshes the Skill copies. */
import { describe, expect, it } from 'vitest';
import { VERSION } from '../src/version';
import { HOME, NEWER_MAJOR, NEWER_PATCH, NODE, NPM_CLI, OLDER, PREFIX, ROOT, STATE, installed, machine, stagingOf, stepOf, working, workingExcept, type Machine } from './update-helpers';

const MODULES = `${PREFIX}/lib/node_modules`;
const INSTALL = [NODE, `${ROOT}/dist/cli.js`, 'install', '--existing'];
const REPORT = { ok: true, version: NEWER_PATCH, dryRun: false, installed: [{ agent: 'claude-code', skillDir: `${HOME}/.claude/skills/popost`, status: 'updated', previousVersion: VERSION, files: 3 }], skipped: [{ agent: 'codex', reason: 'Codex is not installed here' }], next: 'a long text about how to use popost' };

const QUIET = ['--no-fund', '--no-audit', '--loglevel=error'];
/** The programs of an update, in order, for a staging directory. */
const steps = (staging: string, spec: string, version: string) => {
  const file = `${staging}/pack/popost-${version}.tgz`;
  return {
    view: [NODE, NPM_CLI, 'view', spec, 'name', 'version', 'deprecated', 'dist', '--json', '--loglevel=error'],
    pack: [NODE, NPM_CLI, 'pack', `popost@${version}`, '--pack-destination', `${staging}/pack`, '--json', '--loglevel=error'],
    file,
    registry: [NODE, NPM_CLI, 'config', 'get', 'registry'],
    npm: [NODE, NPM_CLI, 'install', '-g', '--prefix', staging, file, ...QUIET],
    version: [NODE, `${staging}/lib/node_modules/popost/dist/cli.js`, '--version'],
  };
};

const expectRun = (m: Machine, spec = 'popost@latest', version = NEWER_PATCH) => {
  const staging = stagingOf(m.programs.calls.find((argv) => stepOf(argv) === 'npm-install')!);
  expect(staging).toMatch(new RegExp(`^${MODULES}/\\.popost-update-[0-9a-f]{8}$`));
  const run = steps(staging, spec, version);
  expect(m.programs.calls).toEqual([run.view, run.pack, run.registry, run.npm, run.version, INSTALL]);
};

describe('popost update --check', () => {
  it('compares the running version with the published one and changes nothing', async () => {
    const m = machine({ latest: NEWER_PATCH });
    const r = await m.cli('update', '--check');
    expect(r.code).toBe(0);
    expect(m.rt.json()).toEqual({ ok: true, current: VERSION, latest: NEWER_PATCH, updateAvailable: true, install: 'global', canUpdate: true, command: 'popost update', auto: { enabled: true } });
    expect(m.programs.calls).toEqual([]);
    expect(m.spawned).toEqual([]);
    for (const name of ['check.json', 'attempt.json', 'settings.json', 'update.lock']) expect(await m.state(name)).toBeNull();
  });
  it('says so when this is the newest, and marks a major version', async () => {
    const same = machine();
    await same.cli('update', '--check');
    expect(same.rt.json()).toMatchObject({ ok: true, current: VERSION, latest: VERSION, updateAvailable: false });
    const major = machine({ latest: NEWER_MAJOR });
    await major.cli('update', '--check');
    expect(major.rt.json()).toMatchObject({ updateAvailable: true, major: true });
  });
  it('reports the versions for a source checkout too, and that it cannot be updated', async () => {
    const m = machine({ latest: NEWER_PATCH, root: '/home/u/code/popost/skills/popost' });
    expect((await m.cli('update', '--check')).code).toBe(0);
    expect(m.rt.json()).toMatchObject({ ok: true, latest: NEWER_PATCH, install: 'source', canUpdate: false });
    expect(m.rt.json().reason).toContain('source checkout');
    expect(m.rt.json()).not.toHaveProperty('command');
  });
  it('fails clearly when the registry cannot be asked', async () => {
    const m = machine({ latest: new Error('getaddrinfo ENOTFOUND') });
    expect((await m.cli('update', '--check')).code).toBe(1);
    expect(m.rt.json()).toMatchObject({ ok: false, current: VERSION });
    expect(m.rt.json().error).toContain('https://registry.npmjs.org');
  });
});

describe('popost update --dry-run', () => {
  it('shows the steps and runs none', async () => {
    const m = machine({ latest: NEWER_PATCH });
    expect((await m.cli('update', '--dry-run')).code).toBe(0);
    const out = m.rt.json() as { wouldRun: { step: string; command?: string[]; file?: string; from?: string; to?: string }[] };
    expect(out).toMatchObject({ ok: true, dryRun: true, current: VERSION, latest: NEWER_PATCH, updateAvailable: true });
    const staging = stagingOf(out.wouldRun[3]!.command!);
    const run = steps(staging, 'popost@latest', NEWER_PATCH);
    expect(out.wouldRun.map((step) => step.command ?? step.file ?? [step.from, step.to])).toEqual([run.view, run.pack, run.file, run.npm, run.version, [`${staging}/lib/node_modules/popost`, ROOT], INSTALL]);
    expect(m.programs.calls).toEqual([]);
    expect(await m.rt.fs.stat(`${STATE}/update.lock`)).toBeNull();
  });
  it('uses the npm on PATH when the running Node has none beside it', async () => {
    const m = machine({ latest: NEWER_PATCH });
    await m.rt.fs.rm(NPM_CLI);
    await m.cli('update', '--dry-run');
    expect((m.rt.json().wouldRun as { command: string[] }[])[3]!.command.slice(0, 3)).toEqual(['npm', 'install', '-g']);
  });
});

describe('popost update', () => {
  it('stages the new package with npm, swaps it in, runs the new package\'s install, and reports both versions', async () => {
    const m = machine({ latest: NEWER_PATCH });
    working(m, NEWER_PATCH, REPORT);
    const r = await m.cli('update');
    expect(r.code).toBe(0);
    expectRun(m);
    const { next: _next, skipped: _skipped, ...report } = REPORT;
    expect(m.rt.json()).toEqual({ ok: true, previous: VERSION, version: NEWER_PATCH, updated: true, checked: 'integrity+signature', install: { ...report, skipped: ['codex'] }, next: 'Restart the agent or start a new chat if it does not see the new Skill.' });
    expect(JSON.parse(r.stdout)).toEqual(m.rt.json()); // one JSON document
    expect(await installed(m)).toEqual({ version: NEWER_PATCH, cli: `cli ${NEWER_PATCH}`, entries: ['npm', 'popost'] }); // swapped in, nothing left beside it
    expect(await m.rt.fs.stat(`${ROOT}/node_modules/dep/index.js`)).not.toBeNull(); // with its dependencies
    expect(await m.rt.fs.stat(`${STATE}/update.lock`)).toBeNull();
  });

  it('installs only the package popost, whatever the registry answer names', async () => {
    const m = machine({ latest: NEWER_PATCH });
    working(m, NEWER_PATCH);
    await m.cli('update');
    expect(m.programs.calls.flat().join(' ')).not.toContain('evil.example');
    expect(m.programs.calls.flat().filter((a) => a.startsWith('popost'))).toEqual(['popost@latest', `popost@${NEWER_PATCH}`]);
  });

  it('skips npm when this is already the newest, and still makes the Skill copies match', async () => {
    const m = machine();
    working(m, VERSION);
    expect((await m.cli('update')).code).toBe(0);
    expect(m.programs.calls).toEqual([INSTALL]);
    expect(m.rt.json()).toMatchObject({ ok: true, previous: VERSION, version: VERSION, updated: false });
  });

  it('lets npm decide when the registry cannot be asked from here (a proxy only npm knows)', async () => {
    const m = machine({ latest: new Error('offline') });
    working(m, NEWER_PATCH);
    expect((await m.cli('update')).code).toBe(0);
    expectRun(m);
    expect((await installed(m)).version).toBe(NEWER_PATCH);
  });

  it('never replaces the installed package by an older or equal one', async () => {
    for (const version of [OLDER, VERSION]) {
      const m = machine({ latest: new Error('offline') });
      working(m, version);
      expect((await m.cli('update')).code).toBe(0);
      expect(m.rt.json()).toMatchObject({ ok: true, version: VERSION, updated: false });
      expect(await installed(m)).toEqual({ version: VERSION, cli: 'cli', entries: ['npm', 'popost'] });
      expect(m.programs.calls.map(stepOf)).toEqual(['view', 'skill-install']); // nothing was downloaded
    }
  });

  it('leaves the installation untouched when npm fails, and reports it with the manual commands', async () => {
    const m = machine({ latest: NEWER_PATCH });
    workingExcept(m, NEWER_PATCH, 'npm-install', async (argv) => {
      await m.rt.fs.writeFile(`${stagingOf(argv)}/lib/node_modules/popost/package.json`, '{"name":"popost","version":"9'); // half an install
      return { code: 243, stderr: 'npm ERR! code EACCES\nnpm ERR! syscall mkdir\n' };
    });
    expect((await m.cli('update')).code).toBe(1);
    expect(m.programs.calls.map(stepOf)).toEqual(['view', 'pack', 'registry', 'npm-install']); // nothing after it
    const out = m.rt.json();
    expect(out).toMatchObject({ ok: false, current: VERSION, manual: 'npm install -g popost@latest && popost install --existing' });
    expect(out.error).toContain('cannot be written by this user');
    expect(out.error).toContain('EACCES');
    expect(await installed(m)).toEqual({ version: VERSION, cli: 'cli', entries: ['npm', 'popost'] });
    expect(await m.rt.fs.stat(`${STATE}/update.lock`)).toBeNull();
  });

  it('leaves the installation untouched when the new command line does not start with this Node', async () => {
    const m = machine({ latest: NEWER_PATCH });
    workingExcept(m, NEWER_PATCH, 'version', () => ({ code: 1, stderr: 'SyntaxError: Unexpected token' }));
    expect((await m.cli('update')).code).toBe(1);
    expect(m.rt.json().error).toContain(`popost ${NEWER_PATCH} does not start with this Node: SyntaxError`);
    expect(await installed(m)).toEqual({ version: VERSION, cli: 'cli', entries: ['npm', 'popost'] });
  });

  it('leaves the installation untouched when what npm installed is not popost', async () => {
    const m = machine({ latest: NEWER_PATCH });
    workingExcept(m, NEWER_PATCH, 'npm-install', async (argv) => {
      await m.rt.fs.writeFile(`${stagingOf(argv)}/lib/node_modules/popost/package.json`, JSON.stringify({ name: 'not-popost', version: '9.9.9' }));
      return { code: 0 };
    });
    expect((await m.cli('update')).code).toBe(1);
    expect((await installed(m)).version).toBe(VERSION);
  });

  describe('checks the package against the registry before the swap', () => {
    const refused = async (m: Machine, text: string, ran: string[]) => {
      expect((await m.cli('update')).code).toBe(1);
      expect(m.rt.json()).toMatchObject({ ok: false, current: VERSION });
      expect(m.rt.json().error).toContain(text);
      expect(m.programs.calls.map(stepOf)).toEqual(ran);
      expect(await installed(m)).toEqual({ version: VERSION, cli: 'cli', entries: ['npm', 'popost'] }); // untouched, staging removed
    };

    it('refuses a downloaded file whose hash is not the registry\'s integrity, before npm installs anything', async () => {
      const m = machine({ latest: NEWER_PATCH });
      working(m, NEWER_PATCH);
      m.registry.tampered = true;
      await refused(m, `the downloaded popost ${NEWER_PATCH} does not match the registry's integrity`, ['view', 'pack']);
    });

    it('says so when npm itself finds the download does not match (EINTEGRITY)', async () => {
      const m = machine({ latest: NEWER_PATCH });
      workingExcept(m, NEWER_PATCH, 'pack', () => ({ code: 1, stderr: `npm ERR! code EINTEGRITY\nnpm ERR! sha512-${'A'.repeat(86)}== integrity checksum failed when using sha512: wanted sha512-${'A'.repeat(86)}== but got sha512-${'B'.repeat(86)}==. (6973662 bytes)\n\nnpm ERR! A complete log of this run can be found in:\nnpm ERR!     ${HOME}/.npm/_logs/2026-12-02T14_51_53_823Z-debug-0.log\n` }));
      await refused(m, 'npm refused the download: it does not match the registry\'s integrity (EINTEGRITY)', ['view', 'pack']);
      expect(m.rt.json().error).not.toContain('_logs');
    });

    it('refuses when the registry names no integrity', async () => {
      const m = machine({ latest: NEWER_PATCH });
      working(m, NEWER_PATCH);
      m.registry.integrity = false;
      await refused(m, 'names no sha512 integrity', ['view']);
    });

    it.each([
      ['has no registry signature', 'missing', 'gives no registry signature'],
      ['has a signature that is not valid for the registry\'s keys', 'wrong', 'is not valid for the keys'],
    ] as const)('refuses a version that %s', async (_name, signature, text) => {
      const m = machine({ latest: NEWER_PATCH });
      working(m, NEWER_PATCH);
      m.registry.signature = signature;
      await refused(m, text, ['view', 'pack', 'registry']);
    });

    it('refuses with the official registry when its key list is missing; uses npm\'s published keys when it cannot be reached', async () => {
      const none = machine({ latest: NEWER_PATCH });
      working(none, NEWER_PATCH);
      none.registry.keys = 'none';
      await refused(none, 'signing keys of https://registry.npmjs.org could not be read', ['view', 'pack', 'registry']);
      const offline = machine({ latest: NEWER_PATCH });
      working(offline, NEWER_PATCH);
      offline.registry.keys = 'unreachable'; // the test key is not one of npm's: the signature does not hold
      await refused(offline, 'is not valid for the keys', ['view', 'pack', 'registry']);
    });

    it('checks the integrity only for a registry of the user\'s own that has no key list, and the signature when it has one', async () => {
      const mirror = machine({ latest: NEWER_PATCH, env: { npm_config_registry: 'https://mirror.example/npm' } });
      working(mirror, NEWER_PATCH);
      Object.assign(mirror.registry, { url: 'https://mirror.example/npm/', keys: 'none', signature: 'missing' });
      expect((await mirror.cli('update')).code).toBe(0);
      expect(mirror.rt.json()).toMatchObject({ ok: true, version: NEWER_PATCH, checked: 'integrity' });
      expect(mirror.requests).toContain('https://mirror.example/npm/-/npm/v1/keys');
      const tampered = machine({ latest: NEWER_PATCH });
      working(tampered, NEWER_PATCH);
      Object.assign(tampered.registry, { url: 'https://mirror.example/npm/', keys: 'none', tampered: true });
      await refused(tampered, 'does not match the registry\'s integrity', ['view', 'pack']);
      const signing = machine({ latest: NEWER_PATCH });
      working(signing, NEWER_PATCH);
      Object.assign(signing.registry, { url: 'https://company.example/', signature: 'missing' });
      await refused(signing, 'https://company.example gives no registry signature', ['view', 'pack', 'registry']);
    });

    it('ends an npm that does not finish, and says so', async () => {
      const m = machine({ latest: NEWER_PATCH });
      workingExcept(m, NEWER_PATCH, 'pack', () => {
        throw Object.assign(new Error('npm did not end within 600 s and was stopped'), { code: 'ETIMEDOUT' });
      });
      await refused(m, 'npm did not finish within 10 minutes and was stopped', ['view', 'pack']);
      expect(m.programs.options.find((o) => o.step === 'pack')).toMatchObject({ timeoutMs: 600_000 });
    });
  });

  it('puts the old package back when the swap fails half way', async () => {
    const m = machine({ latest: NEWER_PATCH });
    working(m, NEWER_PATCH);
    const rename = m.rt.fs.rename.bind(m.rt.fs);
    m.rt.fs.rename = async (from, to) => {
      if (to === ROOT && from.includes('.popost-update-')) throw Object.assign(new Error('EPERM: operation not permitted'), { code: 'EPERM' });
      return rename(from, to);
    };
    expect((await m.cli('update')).code).toBe(1);
    expect(m.rt.json().error).toContain('could not be replaced: EPERM: operation not permitted; it is unchanged');
    expect(await installed(m)).toEqual({ version: VERSION, cli: 'cli', entries: ['npm', 'popost'] });
  });

  it('clears what an interrupted update left behind', async () => {
    const m = machine({ latest: NEWER_PATCH });
    await m.rt.fs.writeFile(`${MODULES}/.popost-update-deadbeef/lib/x`, 'x');
    await m.rt.fs.writeFile(`${MODULES}/.popost-old-deadbeef/package.json`, '{}');
    working(m, NEWER_PATCH);
    await m.cli('update');
    expect((await installed(m)).entries).toEqual(['npm', 'popost']);
  });

  it('says that npm is missing', async () => {
    const m = machine({ latest: NEWER_PATCH });
    m.programs.run = () => {
      throw Object.assign(new Error('spawn npm ENOENT'), { code: 'ENOENT' });
    };
    expect((await m.cli('update')).code).toBe(1);
    expect(m.rt.json().error).toContain('npm was not found');
    expect(m.rt.json().manual).toBe('npm install -g popost@latest && popost install --existing');
  });

  it('says what to run when the command line was updated and the Skill copies were not', async () => {
    const m = machine({ latest: NEWER_PATCH });
    working(m, NEWER_PATCH, { ok: false, error: 'the Skill could not be installed', failed: [{ agent: 'claude-code', error: 'EACCES' }] }, 1);
    expect((await m.cli('update')).code).toBe(1);
    expect(m.rt.json()).toMatchObject({ ok: false, previous: VERSION, version: NEWER_PATCH, updated: true, manual: 'popost install --existing' });
    expect(m.rt.json().error).toContain(`popost ${NEWER_PATCH} is installed`);
    expect(m.rt.json().error).toContain('run: popost install --existing');
    expect((await installed(m)).version).toBe(NEWER_PATCH);
  });

  it('refuses while another popost process of this installation is running, and --force overrides', async () => {
    const m = machine({ latest: NEWER_PATCH });
    working(m, NEWER_PATCH);
    m.alive.add(555);
    await m.putState('running/555.json', { pid: 555, root: ROOT, command: 'serve', at: new Date(m.clock.now).toISOString() });
    expect((await m.cli('update')).code).toBe(1);
    expect(m.rt.json()).toMatchObject({ ok: false, current: VERSION, running: [{ pid: 555, command: 'serve' }] });
    expect(m.rt.json().error).toContain('another popost process of this installation is running (popost serve, process 555)');
    expect(m.rt.json().error).toContain('--force');
    expect(m.programs.calls).toEqual([]); // nothing downloaded
    expect(await m.state('update.lock')).toBeNull();
    expect((await installed(m)).version).toBe(VERSION);
    expect((await m.cli('update', '--force')).code).toBe(0);
    expect((await installed(m)).version).toBe(NEWER_PATCH);
  });

  it('is not held back by a process of another installation, or by one that is gone', async () => {
    const m = machine({ latest: NEWER_PATCH });
    working(m, NEWER_PATCH);
    m.alive.add(555);
    await m.putState('running/555.json', { pid: 555, root: '/opt/other/lib/node_modules/popost', command: 'serve', at: new Date(m.clock.now).toISOString() });
    await m.putState('running/556.json', { pid: 556, root: ROOT, command: 'present', at: new Date(m.clock.now).toISOString() });
    expect((await m.cli('update')).code).toBe(0);
  });

  it('leaves the installation alone when an editor started while npm was downloading', async () => {
    const late = machine({ latest: NEWER_PATCH });
    working(late, NEWER_PATCH);
    const inner = late.programs.run;
    late.programs.run = async (argv) => {
      if (stepOf(argv) === 'npm-install') {
        late.alive.add(555);
        await late.putState('running/555.json', { pid: 555, root: ROOT, command: 'present', at: new Date(late.clock.now).toISOString() });
      }
      return inner(argv);
    };
    expect((await late.cli('update')).code).toBe(1);
    expect(late.rt.json().error).toContain('popost present, process 555');
    expect(await installed(late)).toEqual({ version: VERSION, cli: 'cli', entries: ['npm', 'popost'] });
  });

  it('does not run beside another update', async () => {
    const m = machine({ latest: NEWER_PATCH });
    m.alive.add(777);
    await m.putState('update.lock', { pid: 777, at: new Date(m.clock.now).toISOString() });
    expect((await m.cli('update')).code).toBe(1);
    expect(m.rt.json().error).toContain('another popost update is running (process 777)');
    expect(m.programs.calls).toEqual([]);
    expect(await m.state('update.lock')).toMatchObject({ pid: 777 });
  });

  it('replaces the lock of a process that is gone', async () => {
    const m = machine({ latest: NEWER_PATCH });
    working(m, NEWER_PATCH);
    await m.putState('update.lock', { pid: 777, at: new Date(m.clock.now).toISOString() });
    expect((await m.cli('update')).code).toBe(0);
  });

  it('stands down when another update took the leftover lock first', async () => {
    const m = machine({ latest: NEWER_PATCH });
    working(m, NEWER_PATCH);
    await m.putState('update.lock', { pid: 777, at: new Date(m.clock.now).toISOString() }); // process 777 is gone
    // Between judging the lock a leftover and moving it away, process 888 replaced it with its own.
    const rename = m.rt.fs.rename.bind(m.rt.fs);
    m.rt.fs.rename = async (from, to) => {
      if (from === `${STATE}/update.lock`) {
        m.alive.add(888);
        await m.putState('update.lock', { pid: 888, at: new Date(m.clock.now).toISOString() });
      }
      return rename(from, to);
    };
    expect((await m.cli('update')).code).toBe(1);
    expect(m.rt.json().error).toContain('another popost update is running (process 888)');
    expect(await m.state('update.lock')).toMatchObject({ pid: 888 }); // put back as it was
    expect(m.programs.calls).toEqual([]);
    expect((await m.rt.fs.readdir(STATE)).filter((name) => name.includes('stale'))).toEqual([]);
  });

  it('does not swap when the lock no longer names this process', async () => {
    const m = machine({ latest: NEWER_PATCH });
    working(m, NEWER_PATCH);
    const inner = m.programs.run;
    m.programs.run = async (argv) => {
      if (stepOf(argv) === 'npm-install') await m.putState('update.lock', { pid: 888, at: new Date(m.clock.now).toISOString() });
      return inner(argv);
    };
    expect((await m.cli('update')).code).toBe(1);
    expect(m.rt.json().error).toContain('another popost update took over');
    expect(await installed(m)).toEqual({ version: VERSION, cli: 'cli', entries: ['npm', 'popost'] });
    expect(await m.state('update.lock')).toMatchObject({ pid: 888 }); // not this process's to remove
  });

  it('shows the end of what npm printed: short, without tokens and without the home directory', async () => {
    const m = machine({ latest: NEWER_PATCH, env: { POPOST_API_KEY: 'pk_live_secret_value_1234' } });
    const noise = 'npm http fetch GET 200 https://registry.npmjs.org/some-package 12ms (cache hit)\n'.repeat(40);
    workingExcept(m, NEWER_PATCH, 'npm-install', () => ({
      code: 1,
      stderr: `${noise}npm ERR! code E401\nnpm ERR! Unable to authenticate, need: Bearer abcdefghijklmnop\nnpm ERR! //registry.npmjs.org/:_authToken=npm_AbCdEfGhIjKlMnOpQrStUvWxYz0123456789\nnpm ERR! https://user:hunter2@mirror.example/popost key pk_live_secret_value_1234\nnpm ERR! A complete log of this run can be found in: ${HOME}/.npm/_logs/2026-12-02-debug-0.log\n`,
    }));
    expect((await m.cli('update')).code).toBe(1);
    const error = m.rt.json().error as string;
    expect(error).toContain('npm ended with code 1: …');
    expect(error).toContain('https://[REDACTED]@mirror.example/popost'); // the end of what npm said, not the name of its log file
    expect(error).not.toContain('_logs');
    for (const secret of ['npm_AbCd', 'abcdefghijklmnop', 'hunter2', 'pk_live_secret_value_1234', HOME]) expect(error).not.toContain(secret);
    expect(error.length).toBeLessThan(400);
  });

  it.each([
    ['a source checkout', { root: '/home/u/code/popost/skills/popost' }, 'source', 'source checkout'],
    ['a supplied build', { files: { [`${ROOT}/dist/distribution.json`]: '{"origin":"https://example.test"}' } }, 'pinned', 'supplied build'],
    ['a copy inside a project', { root: '/home/u/project/node_modules/popost' }, 'local', 'inside a project'],
    ['a host', { host: true }, 'host', 'inside a host'],
  ])('refuses for %s, with the reason, also as a dry run', async (_name, options, kind, text) => {
    for (const flags of [[], ['--dry-run']]) {
      const m = machine({ ...options, latest: NEWER_PATCH });
      expect((await m.cli('update', ...flags)).code).toBe(1);
      expect(m.rt.json()).toMatchObject({ ok: false, install: kind, current: VERSION });
      expect(m.rt.json().error).toContain(text);
      expect(m.programs.calls).toEqual([]);
    }
  });

  it('refuses for a global copy whose version was never published (a tarball installed by hand)', async () => {
    const m = machine({ latest: NEWER_PATCH });
    m.registry.published.clear();
    expect((await m.cli('update')).code).toBe(1);
    expect(m.rt.json()).toMatchObject({ ok: false, install: 'pinned' });
    expect(m.rt.json().error).toContain('not a version on the npm registry');
    expect(m.programs.calls).toEqual([]);
  });

  it('does not check or announce anything about itself', async () => {
    const m = machine({ latest: NEWER_PATCH });
    working(m, NEWER_PATCH);
    const r = await m.cli('update');
    expect(r.stderr).toBe('');
    expect(m.rt.json()).not.toHaveProperty('update');
    expect(await m.state('check.json')).toBeNull();
  });
});
