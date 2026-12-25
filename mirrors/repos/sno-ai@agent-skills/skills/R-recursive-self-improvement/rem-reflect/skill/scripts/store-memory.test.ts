import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { run } from './rem-reflect.ts';
import { existingTraces, traceFiles } from './harvest.ts';
import { fixtureConfig, makeStore, tmp, FixtureBackend, writeCodexSession, writeStationSettings, codexMeta, codexUser, codexAssistant, codexFailedTest } from './test-helpers.ts';
import { git } from './store.ts';

const DAY = 86_400_000;
const NIGHT = new Date('2026-09-08T00:00:00Z');
const NEXT = new Date('2026-09-09T00:00:00Z');

// A store of many old, large sessions plus one fresh session. Old ones are inside the first-run window
// but past the three-day eligibility, so they are stored and never processed again.
function bigStore(old: number, messages: number) {
  const config = fixtureConfig({ claude_root: tmp('c'), codex_root: tmp('x') });
  const store = makeStore(config);
  const text = (n: number) => `${n} ${'lorem ipsum '.repeat(120)}`;
  for (let i = 0; i < old; i++) {
    const records = Array.from({ length: messages }, (_, n) => (n % 2 ? codexAssistant(text(n)) : codexUser(text(n))));
    writeCodexSession(config.codex_root, `old${i}`, [codexMeta(`old${i}`, '/n'), ...records], NIGHT.getTime() - 5 * DAY);
  }
  assert.equal(run(store, NIGHT, 'u', new FixtureBackend()).code, 0);
  writeCodexSession(config.codex_root, 'fresh', [codexMeta('fresh', '/n'), codexUser('do it'), codexAssistant('ok')], NEXT.getTime() - 2 * 3_600_000);
  return { config, store };
}

test('listing the stored sessions reads each file only up to its metadata line; its records are read on use', () => {
  const { store } = bigStore(2, 20);
  const [first, second] = traceFiles(store);
  assert.ok(first.trace.records.length > 0);
  const lines = readFileSync(second.path, 'utf8').split('\n');
  writeFileSync(second.path, [lines[0], 'not JSON'].join('\n'));
  const listed = existingTraces(store);
  assert.deepEqual(listed.map(trace => trace.trace_id), [first, second].map(file => file.trace.trace_id));
  assert.throws(() => listed[1].records, SyntaxError);
});

test('a night over a large history holds only its own sessions in memory', t => {
  const { config, store } = bigStore(30, 2500);
  t.after(() => { for (const dir of [store, config.claude_root, config.codex_root]) rmSync(dir, { recursive: true, force: true }); });
  const size = readdirSync(join(store, 'raw'), { recursive: true }).length;
  assert.ok(size > 30, 'the history is on disk');
  const scripts = pathToFileURL(new URL('./', import.meta.url).pathname).href;
  const child = spawnSync(process.execPath, ['--max-old-space-size=150', '--input-type=module', '-e',
    `import { run } from '${scripts}rem-reflect.ts'; import { FixtureBackend } from '${scripts}test-helpers.ts';
     const r = run(process.env.STORE, new Date(process.env.NIGHT), 'u', new FixtureBackend());
     console.log(r.lines.join('\\n')); process.exit(r.code);`],
  { encoding: 'utf8', env: { ...process.env, STORE: store, NIGHT: NEXT.toISOString() }, timeout: 120_000 });
  assert.equal(child.status, 0, `${child.signal ?? ''} ${child.stderr.slice(-300)}`);
  assert.ok(readdirSync(join(store, 'staging'), { recursive: true }).map(String).some(path => path.endsWith('cloud-request.json')),
    'the fresh session went to the cloud');
});

for (const mode of ['upload', 'local']) test(`a night whose new sessions exceed the heap finishes and commits (${mode})`, t => {
  const config = fixtureConfig({ claude_root: tmp('c'), codex_root: tmp('x') });
  const store = makeStore(config);
  t.after(() => { for (const dir of [store, config.claude_root, config.codex_root]) rmSync(dir, { recursive: true, force: true }); });
  const output = 'lorem ipsum '.repeat(8000);
  for (let i = 0; i < 40; i++) {
    const records = Array.from({ length: 50 }, (_, n) => ({ type: 'event_msg', payload: { type: 'item_completed', turn_id: 't', item: { type: 'CommandExecution',
      id: `c${n}`, parsed_cmd: [{ type: 'unknown', cmd: 'python3 -m pytest -q' }], status: 'failed', exit_code: 1, aggregated_output: `${n} ${output}1 failed` } } }));
    writeCodexSession(config.codex_root, `new${i}`, [codexMeta(`new${i}`, '/n'), codexUser('do it'), codexFailedTest(), ...records, codexAssistant('ok')], NIGHT.getTime() - DAY);
  }
  const scripts = pathToFileURL(new URL('./', import.meta.url).pathname).href;
  const child = spawnSync(process.execPath, ['--max-old-space-size=100', '--input-type=module', '-e',
    `import { run } from '${scripts}rem-reflect.ts'; import { FixtureBackend } from '${scripts}test-helpers.ts';
     process.env.SNO_PROFILE_DIR = process.env.PROFILE || process.env.SNO_PROFILE_DIR;
     const r = run(process.env.STORE, new Date(process.env.NIGHT), 'u', new FixtureBackend());
     console.log(r.lines.join('\\n')); process.exit(r.code);`],
  { encoding: 'utf8', timeout: 120_000,
    env: { ...process.env, STORE: store, NIGHT: NIGHT.toISOString(), PROFILE: mode === 'local' ? writeStationSettings('local-first') : '' } });
  assert.equal(child.status, 0, `${child.signal ?? ''} ${child.stderr.slice(-300)}`);
  assert.match(child.stdout, mode === 'local' ? /local writer: 3 sessions asked/ : /cloud run \S+ sent/);
  assert.equal(git(store, ['log', '--format=%s']).trim().split('\n').length, 2, 'the night is committed');
});

test('a commit that takes git longer than 30 seconds still lands', t => {
  const config = fixtureConfig({ claude_root: tmp('c'), codex_root: tmp('x') });
  const store = makeStore(config);
  const bin = tmp('slow-git');
  const path = process.env.PATH;
  const real = execFileSync('sh', ['-c', 'command -v git'], { encoding: 'utf8' }).trim();
  writeFileSync(join(bin, 'git'), `#!/bin/sh\nfor arg; do [ "$arg" = add ] && sleep 31; done\nexec ${real} "$@"\n`);
  chmodSync(join(bin, 'git'), 0o755);
  process.env.PATH = `${bin}:${path}`;
  t.after(() => { process.env.PATH = path; });
  assert.equal(run(store, NIGHT, 'u', new FixtureBackend()).code, 0);
  assert.equal(git(store, ['log', '--format=%s']).trim().split('\n').length, 2);
});
