/** The automatic update: when it starts, every rule that holds it back, and how its outcome is told once. */
import { describe, expect, it } from 'vitest';
import { VERSION } from '../src/version';
import { ANY, DAY, HOME, HOUR, NEWER_MAJOR, NEWER_MINOR, NEWER_PATCH, NODE, PREFIX, ROOT, STATE, installed, machine, stepOf, working, type Machine, type MachineOptions } from './update-helpers';

const BACKGROUND = (version: string) => [NODE, `${ROOT}/dist/cli.js`, 'update', '--background', '--to', version];

/** A machine that already knows `latest` is published (the check of an earlier command). */
const knowing = async (latest: string, options: MachineOptions = {}): Promise<Machine> => {
  const m = machine({ ...options, latest });
  await m.putState('check.json', { latest, checkedAt: new Date(m.clock.now).toISOString(), running: { version: VERSION, published: true }, noticed: { version: latest, at: new Date(m.clock.now).toISOString() } });
  return m;
};

describe('starting', () => {
  it('starts the update in a detached process when the command that learnt of the version ends', async () => {
    const m = machine({ latest: NEWER_PATCH });
    const r = await m.cli(...ANY);
    expect(m.spawned).toEqual([{ argv: BACKGROUND(NEWER_PATCH), cwd: HOME, logFile: `${STATE}/update.log` }]);
    expect(await m.state('attempt.json')).toEqual({ version: NEWER_PATCH, from: VERSION, startedAt: new Date(m.clock.now).toISOString(), status: 'started' });
    expect(r.stderr).toBe(''); // nothing is said until there is an outcome
    expect(JSON.parse(r.stdout)).not.toHaveProperty('update');
    expect(m.programs.calls).toEqual([]); // the command itself ran no npm
  });

  it('starts for a minor version, and only announces a major version', async () => {
    const minor = await knowing(NEWER_MINOR);
    await minor.cli(...ANY);
    expect(minor.spawned.map((s) => s.argv)).toEqual([BACKGROUND(NEWER_MINOR)]);
    const major = machine({ latest: NEWER_MAJOR });
    await major.cli(...ANY);
    const second = await major.cli(...ANY);
    expect(major.spawned).toEqual([]);
    expect(await major.state('attempt.json')).toBeNull();
    expect(second.stderr).toContain(`popost ${NEWER_MAJOR} is available`);
  });

  it('says nothing about a newer version while its update is running', async () => {
    const m = machine({ latest: NEWER_PATCH });
    await m.cli(...ANY);
    const during = await m.cli(...ANY);
    expect(during.stderr).toBe('');
    expect(m.spawned).toHaveLength(1);
  });
});

describe('never starting', () => {
  const held = async (m: Machine, ...argv: string[]) => {
    const r = await m.cli(...(argv.length ? argv : ANY));
    expect(m.spawned).toEqual([]);
    expect(await m.state('attempt.json')).toBeNull();
    return r;
  };

  it.each([
    ['install', ['install', '--dry-run']],
    ['present', ['present', '--help']],
    ['serve', ['serve', '--help']],
    ['a video render', ['video', 'render', '--help']],
    ['a video preview service', ['video', 'preview', '--help']],
    ['update --check', ['update', '--check']],
  ])('after %s', async (_name, argv) => {
    await held(await knowing(NEWER_PATCH), ...argv);
  });

  it('with POPOST_NO_AUTO_UPDATE=1, and the notice stays', async () => {
    const m = machine({ latest: NEWER_PATCH, env: { POPOST_NO_AUTO_UPDATE: '1' } });
    await held(m);
    expect((await held(m)).stderr).toContain(`popost ${NEWER_PATCH} is available`);
  });

  it('after popost update --auto off, until --auto on', async () => {
    const m = machine({ latest: NEWER_PATCH });
    expect((await m.cli('update', '--auto', 'off')).code).toBe(0);
    expect(m.rt.json()).toMatchObject({ ok: true, auto: 'off' });
    expect(await m.state('settings.json')).toEqual({ auto: false });
    await held(m);
    expect((await held(m)).stderr).toContain(`popost ${NEWER_PATCH} is available`);
    await m.cli('update', '--auto', 'on');
    await m.cli(...ANY);
    expect(m.spawned).toHaveLength(1);
  });

  it.each([
    ['POPOST_NO_UPDATE_CHECK=1', { env: { POPOST_NO_UPDATE_CHECK: '1' } }],
    ['CI', { env: { CI: '1' } }],
    ['a host (the web workbench)', { host: true }],
    ['a source checkout', { root: '/home/u/code/popost/skills/popost' }],
    ['a supplied build', { files: { [`${ROOT}/dist/distribution.json`]: '{"origin":"https://example.test"}' } }],
    ['a copy inside a project', { root: '/home/u/project/node_modules/popost' }],
    ['Windows', { platform: 'win32', root: '/Users/u/AppData/Roaming/npm/node_modules/popost' }],
  ])('with %s', async (_name, options) => {
    await held(await knowing(NEWER_PATCH, options));
  });

  it('for a version the registry does not have (a tarball installed by hand)', async () => {
    const m = machine({ latest: NEWER_PATCH });
    m.registry.published.clear();
    await held(m);
    await held(m);
  });

  it.each([`${PREFIX}/lib/node_modules`, ROOT])('when %s is not writable by this user, and the notice stays', async (dir) => {
    const m = machine({ latest: NEWER_PATCH });
    m.readOnly.add(dir);
    await held(m);
    expect((await held(m)).stderr).toContain(`popost ${NEWER_PATCH} is available`);
    expect(m.programs.calls).toEqual([]); // no sudo, no prompt, nothing run
  });

  it('for a version the registry marks as deprecated, until the mark is taken away; the notice stays', async () => {
    const m = machine({ latest: NEWER_PATCH });
    m.registry.deprecated.set(NEWER_PATCH, 'broken release, use the next one');
    await held(m);
    expect(await m.state('check.json')).toMatchObject({ latest: NEWER_PATCH, deprecated: true });
    expect((await held(m)).stderr).toContain(`popost ${NEWER_PATCH} is available`);
    await m.cli('update', '--check');
    expect(m.rt.json()).toMatchObject({ latest: NEWER_PATCH, updateAvailable: true, deprecated: true });
    m.registry.deprecated.set(NEWER_PATCH, ''); // npm deprecate popost@x "" takes the mark away
    m.clock.now += DAY + HOUR;
    await m.cli(...ANY);
    expect(await m.state('check.json')).not.toHaveProperty('deprecated');
    expect(m.spawned).toHaveLength(1);
  });

  it('as root (a container, sudo popost …): the notice stays, and popost update by hand still works', async () => {
    const m = machine({ latest: NEWER_PATCH, uid: 0 });
    await held(m);
    expect((await held(m)).stderr).toContain(`popost ${NEWER_PATCH} is available`);
    await m.cli('update', '--check');
    expect(m.rt.json()).toMatchObject({ canUpdate: true, auto: { enabled: false } });
    expect((m.rt.json().auto as { reason: string }).reason).toContain('runs as root');
    working(m, NEWER_PATCH);
    expect((await m.cli('update')).code).toBe(0);
    expect((await installed(m)).version).toBe(NEWER_PATCH);
  });

  it('while another popost process of this installation is running (an editor service, a render)', async () => {
    const m = await knowing(NEWER_PATCH);
    m.alive.add(555);
    await m.putState('running/555.json', { pid: 555, root: ROOT, command: 'serve', at: new Date(m.clock.now).toISOString() });
    await held(m);
    m.alive.delete(555); // the service ended
    await m.cli(...ANY);
    expect(m.spawned).toHaveLength(1);
    expect(await m.state('running/555.json')).toBeNull();
  });

  it('is not held back by a process of another installation', async () => {
    const m = await knowing(NEWER_PATCH);
    m.alive.add(555);
    await m.putState('running/555.json', { pid: 555, root: '/opt/other/lib/node_modules/popost', command: 'serve', at: new Date(m.clock.now).toISOString() });
    await m.cli(...ANY);
    expect(m.spawned).toHaveLength(1);
  });

  it('while an update holds the lock', async () => {
    const m = await knowing(NEWER_PATCH);
    m.alive.add(777);
    await m.putState('update.lock', { pid: 777, at: new Date(m.clock.now).toISOString() });
    await held(m);
  });
});

describe('each running command', () => {
  it('is noted while it runs and cleared when it ends', async () => {
    const m = machine();
    let during: unknown;
    const stdout = m.rt.stdout;
    Object.assign(m.rt, { stdout: (text: string) => { during = m.rt.fs.readText(`${STATE}/running/100.json`); stdout(text); } });
    await m.cli(...ANY);
    expect(JSON.parse(await (during as Promise<string>))).toMatchObject({ pid: 100, root: ROOT, command: 'auth' });
    expect(await m.state('running/100.json')).toBeNull();
  });
  it('is not noted for a source checkout or a host', async () => {
    for (const options of [{ root: '/home/u/code/popost/skills/popost' }, { host: true }]) {
      const m = machine(options);
      await m.cli(...ANY);
      expect(await m.rt.fs.stat(STATE)).toBeNull();
    }
  });
});

describe('one attempt', () => {
  it('per 24 hours and per version: a failed one waits for the next version or 7 days', async () => {
    const m = machine({ latest: NEWER_PATCH });
    await m.cli(...ANY);
    expect(m.spawned).toHaveLength(1);
    await m.putState('attempt.json', { ...(await m.state('attempt.json')), status: 'failed', reason: 'npm ended with code 1', finishedAt: new Date(m.clock.now).toISOString() });
    await m.cli(...ANY);
    m.clock.now += 2 * DAY;
    await m.cli(...ANY);
    m.clock.now += 4 * DAY;
    await m.cli(...ANY);
    expect(m.spawned).toHaveLength(1); // same version, under 7 days
    m.clock.now += DAY + HOUR;
    await m.cli(...ANY);
    expect(m.spawned).toHaveLength(2); // 7 days later
  });

  it('is made for the next version after a day, not sooner', async () => {
    const m = machine({ latest: NEWER_PATCH });
    await m.cli(...ANY);
    await m.putState('attempt.json', { ...(await m.state('attempt.json')), status: 'failed', reason: 'x', reported: true });
    m.registry.latest = NEWER_MINOR;
    await m.putState('check.json', { ...(await m.state('check.json')), latest: NEWER_MINOR });
    m.clock.now += HOUR;
    await m.cli(...ANY);
    expect(m.spawned).toHaveLength(1);
    m.clock.now += DAY;
    await m.cli(...ANY);
    expect(m.spawned.map((s) => s.argv.at(-1))).toEqual([NEWER_PATCH, NEWER_MINOR]);
  });
});

describe('the background update', () => {
  it('installs exactly the version it was started for, then runs the new install, and records the outcome', async () => {
    const m = machine({ latest: NEWER_PATCH });
    await m.cli(...ANY);
    working(m, NEWER_PATCH);
    const r = await m.cli(...m.spawned[0]!.argv.slice(2));
    expect(r.code).toBe(0);
    expect(m.programs.calls[0]).toContain(`popost@${NEWER_PATCH}`); // not "latest": the version that was checked
    expect(m.programs.calls.flat()).not.toContain('popost@latest');
    expect(m.programs.calls.at(-1)).toEqual([NODE, `${ROOT}/dist/cli.js`, 'install', '--existing']);
    expect((await installed(m)).version).toBe(NEWER_PATCH);
    expect(await m.state('attempt.json')).toMatchObject({ version: NEWER_PATCH, from: VERSION, status: 'ok', reported: false });
    expect(await m.state('update.lock')).toBeNull();
    expect(JSON.parse(r.stdout)).toMatchObject({ ok: true, from: VERSION, to: NEWER_PATCH, status: 'ok', checked: 'integrity+signature' }); // the log line
  });

  it('records why npm failed, with the installation untouched', async () => {
    const m = await knowing(NEWER_PATCH);
    await m.cli(...ANY);
    m.programs.run = () => ({ code: 1, stderr: 'npm ERR! network ETIMEDOUT' });
    expect((await m.cli('update', '--background', '--to', NEWER_PATCH)).code).toBe(1);
    expect(await m.state('attempt.json')).toMatchObject({ status: 'failed', reported: false });
    expect((await m.state<{ reason: string }>('attempt.json'))!.reason).toContain('ETIMEDOUT');
    expect((await installed(m)).version).toBe(VERSION);
  });

  it('leaves the installation alone when another popost command started while npm was downloading', async () => {
    const m = await knowing(NEWER_PATCH);
    working(m, NEWER_PATCH);
    const download = m.programs.run;
    m.programs.run = async (argv) => {
      if (stepOf(argv) === 'npm-install') {
        // An editor service started after the update did, and is still running when npm is done.
        m.alive.add(555);
        await m.putState('running/555.json', { pid: 555, root: ROOT, command: 'serve', at: new Date(m.clock.now).toISOString() });
      }
      return download(argv);
    };
    expect((await m.cli('update', '--background', '--to', NEWER_PATCH)).code).toBe(1);
    expect(await installed(m)).toEqual({ version: VERSION, cli: 'cli', entries: ['npm', 'popost'] }); // nothing swapped, staging removed
    expect(m.programs.calls.map(stepOf).at(-1)).toBe('version'); // npm and the staged --version; no install of the new package
    expect(await m.state('attempt.json')).toMatchObject({ status: 'failed', reported: false });
    expect((await m.state<{ reason: string }>('attempt.json'))!.reason).toContain('another popost command (serve) started');
    expect(await m.state('update.lock')).toBeNull();
  });

  it('installs nothing when npm brought another version than the one it was started for', async () => {
    const m = await knowing(NEWER_PATCH);
    working(m, NEWER_MAJOR);
    await m.cli('update', '--background', '--to', NEWER_PATCH);
    expect(await m.state('attempt.json')).toMatchObject({ status: 'failed' });
    expect((await installed(m)).version).toBe(VERSION);
  });

  it('installs nothing when the registry has marked the version as deprecated since the check', async () => {
    const m = await knowing(NEWER_PATCH);
    await m.cli(...ANY);
    expect(m.spawned).toHaveLength(1); // the check of this morning knew nothing of it
    m.registry.deprecated.set(NEWER_PATCH, 'do not use');
    working(m, NEWER_PATCH);
    expect((await m.cli(...m.spawned[0]!.argv.slice(2))).code).toBe(1);
    expect(m.programs.calls.map(stepOf)).toEqual(['view']); // nothing downloaded
    expect((await m.state<{ reason: string }>('attempt.json'))!.reason).toContain('marks popost');
    expect(await m.state('attempt.json')).toMatchObject({ status: 'failed', reported: true }); // not told as a failure
    expect((await m.cli(...ANY)).stderr).toBe('');
    expect((await installed(m)).version).toBe(VERSION);
    // By hand it is the user's decision.
    expect((await m.cli('update')).code).toBe(0);
    expect((await installed(m)).version).toBe(NEWER_PATCH);
  });

  it('installs nothing when the package does not match the registry, and records why', async () => {
    const m = await knowing(NEWER_PATCH);
    working(m, NEWER_PATCH);
    m.registry.tampered = true;
    expect((await m.cli('update', '--background', '--to', NEWER_PATCH)).code).toBe(1);
    expect(await m.state('attempt.json')).toMatchObject({ status: 'failed', reported: false });
    expect((await m.state<{ reason: string }>('attempt.json'))!.reason).toContain('does not match the registry');
    expect(await installed(m)).toEqual({ version: VERSION, cli: 'cli', entries: ['npm', 'popost'] });
  });

  it('records a command line that was updated while the Skill copies were not', async () => {
    const m = await knowing(NEWER_PATCH);
    working(m, NEWER_PATCH, { ok: false, error: 'the Skill could not be installed' }, 1);
    await m.cli('update', '--background', '--to', NEWER_PATCH);
    expect(await m.state('attempt.json')).toMatchObject({ status: 'skill-failed', reason: 'the Skill could not be installed' });
  });

  it.each([NEWER_MAJOR, VERSION, `${NEWER_MINOR}-rc.1`, 'latest', '1.0.0 --registry=https://evil.example'])('installs nothing for %s', async (version) => {
    const m = await knowing(NEWER_PATCH);
    await m.cli('update', '--background', '--to', version);
    expect(m.programs.calls).toEqual([]);
  });

  it('does nothing beside another update, and for a build that is not updated', async () => {
    const locked = await knowing(NEWER_PATCH);
    locked.alive.add(777);
    await locked.putState('update.lock', { pid: 777, at: new Date(locked.clock.now).toISOString() });
    await locked.cli('update', '--background', '--to', NEWER_PATCH);
    expect(locked.programs.calls).toEqual([]);
    const source = await knowing(NEWER_PATCH, { root: '/home/u/code/popost/skills/popost' });
    await source.cli('update', '--background', '--to', NEWER_PATCH);
    expect(source.programs.calls).toEqual([]);
    expect(await source.state('attempt.json')).toMatchObject({ status: 'failed' });
  });

  it('closes its attempt without news when popost update typed by hand holds the lock', async () => {
    const m = await knowing(NEWER_PATCH);
    await m.cli(...ANY);
    expect(await m.state('attempt.json')).toMatchObject({ status: 'started' });
    m.alive.add(777); // popost update, typed in another terminal a moment later
    await m.putState('update.lock', { pid: 777, at: new Date(m.clock.now).toISOString() });
    expect((await m.cli(...m.spawned[0]!.argv.slice(2))).code).toBe(0);
    expect(m.programs.calls).toEqual([]);
    expect(await m.state('attempt.json')).toMatchObject({ version: NEWER_PATCH, status: 'failed', reported: true, reason: 'another popost update was running' });
    // Nothing is reported as failed or unfinished, also long after; the version is announced again after a day.
    m.alive.delete(777);
    await m.rt.fs.rm(`${STATE}/update.lock`);
    m.clock.now += HOUR;
    expect((await m.cli(...ANY)).stderr).toBe('');
    m.clock.now += DAY;
    expect((await m.cli(...ANY)).stderr).toBe(`popost ${NEWER_PATCH} is available (this is ${VERSION}); run: popost update\n`);
  });

  it('needs --to with --background', async () => {
    const m = machine();
    expect((await m.cli('update', '--background')).code).toBe(2);
    expect((await m.cli('update', '--to', NEWER_PATCH)).code).toBe(2);
    expect(m.programs.calls).toEqual([]);
  });
});

describe('the outcome', () => {
  const finished = async (status: string, extra: Record<string, unknown> = {}) => {
    const m = await knowing(NEWER_PATCH);
    await m.putState('attempt.json', { version: NEWER_PATCH, from: VERSION, startedAt: new Date(m.clock.now - 60_000).toISOString(), finishedAt: new Date(m.clock.now).toISOString(), status, reported: false, ...extra });
    return m;
  };

  it('of a failed update is told once, on stderr and in the update field', async () => {
    const m = await finished('failed', { reason: 'npm ended with code 1: ETIMEDOUT' });
    const r = await m.cli(...ANY);
    const line = `an automatic update to ${NEWER_PATCH} failed: npm ended with code 1: ETIMEDOUT; run popost update`;
    expect(r.stderr).toBe(`${line}\n`);
    expect(JSON.parse(r.stdout).update).toEqual({ current: VERSION, failed: { version: NEWER_PATCH, reason: 'npm ended with code 1: ETIMEDOUT' }, command: 'popost update', message: line });
    const again = await m.cli(...ANY);
    expect(again.stderr).toBe('');
    expect(JSON.parse(again.stdout)).not.toHaveProperty('update');
    expect(m.spawned).toEqual([]); // and it is not tried again today
  });

  it('of a successful update is told once by the new version', async () => {
    // The attempt was for the version these tests run as: the "new version" reports it.
    const m = machine();
    await m.putState('attempt.json', { version: VERSION, from: '4.0.0', startedAt: new Date(m.clock.now).toISOString(), status: 'ok', reported: false });
    const r = await m.cli(...ANY);
    expect(r.stderr).toBe(`popost was updated to ${VERSION}\n`);
    expect(JSON.parse(r.stdout).update).toEqual({ current: VERSION, updated: { from: '4.0.0', to: VERSION }, message: `popost was updated to ${VERSION}` });
    expect((await m.cli(...ANY)).stderr).toBe('');
    expect(await m.state('attempt.json')).toMatchObject({ reported: true });
  });

  it('of a successful update is not told by a command of the old version that was still running', async () => {
    const m = await finished('ok');
    expect((await m.cli(...ANY)).stderr).toBe('');
    expect(await m.state('attempt.json')).toMatchObject({ reported: false });
  });

  it('says to run popost install when only the Skill copies were not refreshed', async () => {
    const m = machine();
    await m.putState('attempt.json', { version: VERSION, from: '4.0.0', startedAt: new Date(m.clock.now).toISOString(), status: 'skill-failed', reason: 'EACCES', reported: false });
    const r = await m.cli(...ANY);
    expect(r.stderr).toBe(`popost was updated to ${VERSION}, but the agents' Skill copies could not be refreshed: EACCES; run popost install --existing\n`);
    expect(JSON.parse(r.stdout).update).toMatchObject({ updated: { from: '4.0.0', to: VERSION }, skill: { reason: 'EACCES' }, command: 'popost install --existing' });
  });

  it('of an update whose process died is a failure, told after half an hour', async () => {
    const m = machine({ latest: NEWER_PATCH });
    await m.cli(...ANY);
    m.clock.now += 10 * 60_000;
    expect((await m.cli(...ANY)).stderr).toBe('');
    m.clock.now += 25 * 60_000;
    expect((await m.cli(...ANY)).stderr).toBe(`an automatic update to ${NEWER_PATCH} failed: it did not finish; run popost update\n`);
    expect(await m.state('attempt.json')).toMatchObject({ status: 'failed', reported: true });
    expect(m.spawned).toHaveLength(1);
  });

  it('a whole round: learn, update in the background, report', async () => {
    const m = machine({ latest: NEWER_PATCH });
    await m.cli(...ANY);
    working(m, NEWER_PATCH);
    await m.cli(...m.spawned[0]!.argv.slice(2));
    // The old version is still what these tests run, so it stays silent; the record waits for the new one.
    expect(await m.state('attempt.json')).toMatchObject({ status: 'ok', reported: false, version: NEWER_PATCH });
    expect((await m.cli(...ANY)).stderr).toBe('');
    expect(m.spawned).toHaveLength(1);
  });
});

describe('popost update --check', () => {
  it('says whether this installation updates itself, and why not', async () => {
    const on = machine({ latest: NEWER_PATCH });
    await on.cli('update', '--check');
    expect(on.rt.json().auto).toEqual({ enabled: true });
    const off = machine({ latest: NEWER_PATCH, env: { POPOST_NO_AUTO_UPDATE: '1' } });
    await off.cli('update', '--check');
    expect(off.rt.json().auto).toEqual({ enabled: false, reason: 'POPOST_NO_AUTO_UPDATE is set' });
    const readOnly = machine({ latest: NEWER_PATCH });
    readOnly.readOnly.add(`${PREFIX}/lib/node_modules`);
    await readOnly.cli('update', '--check');
    expect(readOnly.rt.json().auto).toEqual({ enabled: false, reason: `${PREFIX}/lib/node_modules cannot be written by this user` });
    const source = machine({ latest: NEWER_PATCH, root: '/home/u/code/popost/skills/popost' });
    await source.cli('update', '--check');
    expect(source.rt.json().auto).toMatchObject({ enabled: false });
  });
});
