import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmp } from './test-helpers.ts';

// The launcher as `sno update` installs it (alone), a program that ends the way `program` says, and a `sno` that records its call.
const delivered = 'echo delivered to developer.human@host';
function launch(program: string, args: string[], sno: string | undefined = delivered): { status: number | null; stdout: string; stderr: string; notices: string[][] } {
  const home = tmp('launcher-home');
  const scripts = join(home, '.claude', 'skills', 'rem-reflect', 'scripts');
  const bin = join(home, 'bin');
  mkdirSync(scripts, { recursive: true });
  mkdirSync(bin);
  copyFileSync(fileURLToPath(new URL('./rem-reflect', import.meta.url)), join(bin, 'rem-reflect'));
  writeFileSync(join(scripts, 'rem-reflect.ts'), program);
  symlinkSync(process.execPath, join(bin, 'node'));
  symlinkSync('/usr/bin/true', join(bin, 'sleep')); // the wait for the desktop notice
  const calls = join(home, 'calls');
  if (sno) {
    writeFileSync(join(bin, 'sno'), `#!/bin/bash\nprintf '%s\\0' "$@" >>${calls}; printf '\\n' >>${calls}\n${sno}\n`);
    chmodSync(join(bin, 'sno'), 0o755);
  }
  const result = spawnSync('bash', [join(bin, 'rem-reflect'), ...args], { encoding: 'utf8',
    env: { HOME: home, PATH: `${bin}:/usr/bin:/bin` } });
  const notices = existsSync(calls) ? readFileSync(calls, 'utf8').split('\n').filter(Boolean).map(line => line.split('\0').filter(Boolean)) : [];
  return { status: result.status, stdout: result.stdout, stderr: result.stderr, notices };
}
const timer = ['run', '--trigger', 'timer'];
const killed = "process.kill(process.pid, 'SIGKILL'); setTimeout(() => {}, 5000);\n";

test('a scheduled run whose node is killed tells the owner once and keeps the exit status', () => {
  const run = launch(killed, timer);
  assert.equal(run.status, 137);
  assert.equal(run.notices.length, 1);
  assert.deepEqual(run.notices[0].slice(0, 5), ['reach', 'notify', '--type', 'failure', '--subject']);
  assert.match(run.notices[0].join(' '), /Self Learning.*exit 137.*sno rem-reflect status/);
  assert.equal(run.stdout, '', 'the notice command prints nothing into the output of the run');
});

test('a scheduled run that reports its own failure tells the owner once', () => {
  const run = launch("console.log('harvest failed: x'); process.exitCode = 1;\n", timer);
  assert.equal(run.status, 1);
  assert.equal(run.notices.length, 1);
  assert.equal(run.stdout, 'harvest failed: x\n');
});

test('no notice after a scheduled run that succeeds, or after a failed run or command the user started', () => {
  assert.deepEqual(launch("console.log('ok');\n", timer), { status: 0, stdout: 'ok\n', stderr: '', notices: [] });
  for (const args of [['run'], ['run', '--trigger', 'manual'], ['status']]) {
    const run = launch(killed, args);
    assert.deepEqual(run.notices, [], args.join(' '));
    assert.notEqual(run.status, 0);
  }
});

test('a notice that cannot be sent is logged and does not change the exit status', () => {
  for (const [sno, reason] of [
    ['echo mailbox is read-only >&2; exit 69', /failure notice was not sent: mailbox is read-only/],
    // `sno` without Station prints its help and exits 0 for a command it does not have.
    ["echo Usage: sno; echo 'sno has no command named \"reach\". Nothing was run.'", /failure notice was not sent: [^]*no command named "reach"/],
    ['', /failure notice was not sent: .*sno: command not found/],
  ] as const) {
    const run = launch('process.exitCode = 1;\n', timer, sno);
    assert.equal(run.status, 1);
    assert.match(run.stderr, reason);
  }
});

// systemd stops the rest of a service when the kernel kills one of its processes for memory.
test('the notice is still sent when the scheduled run is told to stop together with node', () => {
  const run = launch("process.kill(process.ppid, 'SIGTERM'); process.kill(process.pid, 'SIGKILL'); setTimeout(() => {}, 5000);\n", timer);
  assert.equal(run.status, 137);
  assert.equal(run.notices.length, 1);
});
