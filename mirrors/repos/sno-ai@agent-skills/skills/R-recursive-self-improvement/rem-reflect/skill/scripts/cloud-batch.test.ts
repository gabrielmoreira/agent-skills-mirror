import { test } from 'node:test';
import { saveLocalSettings } from './local-settings.ts';
import assert from 'node:assert/strict';
import { chmodSync, existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildCloudBatch, sendCloudBatch } from './cloud.ts';
import { chunkRendering } from './chunk.ts';
import { appendLedger } from './ledger.ts';
import { serializeTrace } from './harvest.ts';
import type { Trace, StoredRecord } from './harvest.ts';
import { renderTrace, loadRenderBudgets } from './render.ts';
import { limits } from './config.ts';
import { run } from './rem-reflect.ts';
import { atomicWrite, writeJson } from './store.ts';
import { FixtureBackend, fixtureConfig, makeStore, tmp, writeInstalledSkill } from './test-helpers.ts';
import { fileURLToPath } from 'node:url';

function trace(session: string): Trace {
  const records: StoredRecord[] = [2, 3, 4, 5, 6].map((line, index) => ({
    line_number: line, source_line: line,
    record: { type: 'response_item', payload: { type: 'message', role: 'assistant', content: [{ type: 'output_text', text: `${session}-${index}-` + 'x'.repeat(15_000) }] } },
  }));
  return {
    user_id: 'local-u', project_id: 'p', agent_id: 'codex', source_harness: 'codex', originator: 'codex',
    trace_id: `${session}.v1`, session_id: session, version: 1, source_path: '/source', source_line_range: [1, 6],
    source_mtime: Date.parse('2026-09-21T00:00:00Z'), records, skipped_records: 0, skipped_blocks: 0,
    redactions: 0, trivial: false, skills_loaded: [],
  };
}

test('cloud batch sends every retained chunk, complete installed skill bodies, and only relevant actual reads', () => {
  const config = fixtureConfig();
  const first = writeInstalledSkill(config.claude_home, 'batch-first', 'FIRST-BODY-' + 'a'.repeat(1200));
  const second = writeInstalledSkill(config.codex_home, 'batch-second', 'SECOND-BODY-' + 'b'.repeat(1300));
  const store = makeStore(config);
  const retained = [trace('kept-a'), trace('kept-b')];
  const usage = join(store, 'ledger', 'usage.jsonl');
  mkdirSync(join(store, 'ledger'), { recursive: true });
  writeFileSync(usage, [
    { type: 'shown', session_id: 'kept-a', lesson_ids: ['L-a', 'L-b'] },
    { type: 'shown', session_id: 'kept-a', agent_id: 'codex', lesson_ids: ['L-b', 'L-c'] },
    { type: 'shown', session_id: 'kept-b', lesson_ids: [] },
    { type: 'shown', session_id: 'not-uploaded', lesson_ids: ['L-x'] },
    { type: 'read', session_id: 'kept-a', lesson_id: 'L-used' },
    { type: 'read', session_id: 'not-uploaded', lesson_id: 'L-irrelevant' },
  ].map(row => JSON.stringify(row)).join('\n') + '\n');
  const labels = new Map(retained.map(row => [`local-u/codex/${row.trace_id}`, {
    decision: 'keep' as const, outcome: 'fail' as const, reason: 'the task failed',
    evidence: [], key_ranges: [], labeled_by: 'codex', model: 'local-model',
  }]));

  const batch = buildCloudBatch(store, config, '20260921-0100', retained, labels, false);

  assert.equal(batch.halves.length, 1);
  assert.deepEqual(batch.halves[0].sessions.map(row => row.trace_id), retained.map(row => row.trace_id));
  for (const [index, row] of batch.halves[0].sessions.entries()) {
    const expected = chunkRendering(retained[index].trace_id, renderTrace(retained[index], loadRenderBudgets()));
    assert.ok(expected.length > 1, 'this fixture really exercises multi-chunk upload');
    assert.deepEqual(row.chunks.map(chunk => chunk.text), expected.map(chunk => chunk.text));
    assert.equal(row.local_outcome, 'fail');
    assert.equal(row.local_reason, 'the task failed');
  }
  const byPath = new Map(batch.catalogue.map(item => [item.path, item]));
  assert.match(byPath.get(join(first, 'SKILL.md'))?.skill_md ?? '', /FIRST-BODY-a{1200}/);
  assert.match(byPath.get(join(second, 'SKILL.md'))?.skill_md ?? '', /SECOND-BODY-b{1300}/);
  assert.equal(byPath.get(join(first, 'SKILL.md'))?.skill_md, readFileSync(join(first, 'SKILL.md'), 'utf8'));
  assert.deepEqual(batch.halves[0].sessions.map(row => row.external_verdicts), [[], []], 'a session without calls uploads no verdicts');
  assert.deepEqual(batch.usage_reads, [{ session_id: 'kept-a', lesson_id: 'L-used' }]);
  assert.deepEqual(batch.usage_shown, [{ session_id: 'kept-a', lesson_ids: ['L-a', 'L-b', 'L-c'] }]);
  assert.equal('history' in batch, false);

  appendLedger(store, { type: 'proposal', proposal_id: 'old-proposal', verdict: 'pending' });
  appendLedger(store, { type: 'verdict', proposal_id: 'old-proposal', verdict: 'Rejected' });
  const firstBatch = buildCloudBatch(store, config, '20260921-0100', retained, labels, true);
  assert.deepEqual(firstBatch.history?.proposals.map(row => row.proposal_id), ['old-proposal']);
  assert.deepEqual(firstBatch.history?.skill_impact_rows.map(row => row.verdict), ['Rejected']);
});

test('a lost cloud answer leaves the exact batch for the next entry to replay under its original id', t => {
  const config = fixtureConfig();
  const store = makeStore(config);
  const bin = tmp('sno-bin');
  const capture = join(bin, 'requests.jsonl');
  const executable = join(bin, 'sno');
  writeFileSync(executable, [
    '#!/usr/bin/env node',
    "const fs = require('node:fs');",
    "const raw = fs.readFileSync(0, 'utf8');",
    "const path = process.env.REM_REQUEST_CAPTURE;",
    "const first = !fs.existsSync(path);",
    "fs.appendFileSync(path, JSON.stringify(raw) + '\\n');",
    "if (first) { console.error('response lost'); process.exit(1); }",
    "const batch = JSON.parse(raw);",
    "console.log(JSON.stringify({schema_version:1,run_id:batch.run_id,history_acknowledged:true,history_links:[],halves:[],settings_version:'v1',local:{labeler_input_max_chars:120000,labeler_event_window_lines:60,recall_timeout_ms:5000}}));",
  ].join('\n') + '\n');
  chmodSync(executable, 0o755);
  const oldPath = process.env.PATH;
  const oldCapture = process.env.REM_REQUEST_CAPTURE;
  process.env.PATH = `${bin}:${oldPath ?? ''}`;
  process.env.REM_REQUEST_CAPTURE = capture;
  t.after(() => {
    if (oldPath === undefined) delete process.env.PATH; else process.env.PATH = oldPath;
    if (oldCapture === undefined) delete process.env.REM_REQUEST_CAPTURE; else process.env.REM_REQUEST_CAPTURE = oldCapture;
  });

  const firstBatch = { schema_version: 1, run_id: '20260921-0100', halves: [], catalogue: [], usage_reads: [], usage_shown: [], outcome_summary: {} };
  assert.throws(() => sendCloudBatch(store, firstBatch), /response lost/);
  const replacement = { ...firstBatch, run_id: '20260921-0300', outcome_summary: { changed: true } };
  const response = sendCloudBatch(store, replacement);
  assert.equal(response.run_id, firstBatch.run_id);
  saveLocalSettings(store, response);
  assert.deepEqual(JSON.parse(readFileSync(join(store, 'settings.local.json'), 'utf8')),
    { version: 'v1', labeler_input_max_chars: 120000, labeler_event_window_lines: 60, recall_timeout_ms: 5000 });
  const requests = readFileSync(capture, 'utf8').trim().split('\n').map(row => JSON.parse(row) as string);
  assert.equal(requests.length, 2);
  assert.equal(requests[1], requests[0], 'the complete stdin bytes, not a rebuilt batch, are replayed');
});

test('a request holding half of an emoji reaches sno as well-formed JSON text', t => {
  const config = fixtureConfig();
  const store = makeStore(config);
  const bin = tmp('sno-bin');
  const capture = join(bin, 'stdin.txt');
  const executable = join(bin, 'sno');
  writeFileSync(executable, [
    '#!/usr/bin/env node',
    "const fs = require('node:fs');",
    "const raw = fs.readFileSync(0, 'utf8');",
    "fs.writeFileSync(process.env.REM_REQUEST_CAPTURE, raw);",
    "const batch = JSON.parse(raw);",
    "console.log(JSON.stringify({schema_version:1,run_id:batch.run_id,history_acknowledged:true,history_links:[],halves:[]}));",
  ].join('\n') + '\n');
  chmodSync(executable, 0o755);
  const oldPath = process.env.PATH;
  const oldCapture = process.env.REM_REQUEST_CAPTURE;
  process.env.PATH = `${bin}:${oldPath ?? ''}`;
  process.env.REM_REQUEST_CAPTURE = capture;
  t.after(() => {
    if (oldPath === undefined) delete process.env.PATH; else process.env.PATH = oldPath;
    if (oldCapture === undefined) delete process.env.REM_REQUEST_CAPTURE; else process.env.REM_REQUEST_CAPTURE = oldCapture;
  });
  const batch = { schema_version: 1, run_id: '20260923-0000', halves: [{ text: 'React with \ud83d[… 12 characters omitted …]' }, { signature: 'patch\0skills/peer-review/skill' }],
    catalogue: [], usage_reads: [], usage_shown: [], outcome_summary: {} };
  sendCloudBatch(store, batch);
  assert.doesNotMatch(readFileSync(capture, 'utf8'), /\\u[dD][89abAB][0-9a-fA-F]{2}(?!\\u[dD][c-fC-F])/);
  // the cloud's JSON column refuses NUL, which older proposal signatures and some session text carry
  assert.doesNotMatch(readFileSync(capture, 'utf8'), /\\u0000/);
});

// The service keeps the parts of a request it has not answered and refuses the same id with other bytes, so a saved
// request without a key has to go out exactly as before.
test('a saved request goes out without its keys under its own id, and one without keys byte for byte', t => {
  const store = makeStore(fixtureConfig());
  const bin = tmp('sno-bin');
  const capture = join(bin, 'stdin.txt');
  writeFileSync(join(bin, 'sno'), `#!/usr/bin/env node\nconst fs = require('node:fs');\nfs.writeFileSync(${JSON.stringify(capture)}, fs.readFileSync(0));\nprocess.exit(1);\n`);
  chmodSync(join(bin, 'sno'), 0o755);
  const oldPath = process.env.PATH;
  process.env.PATH = `${bin}:${oldPath ?? ''}`;
  t.after(() => { if (oldPath === undefined) delete process.env.PATH; else process.env.PATH = oldPath; });
  const secret = 'ab12'.repeat(10);
  const path = join(store, 'staging', '20260923-0000', 'cloud-request.json');
  const send = (said: string, advice: string) => {
    const saved = { schema_version: 1, run_id: '20260923-0000', halves: [{ harness: 'codex', sessions: [{ session_id: 's', chunks: [{ text: said }] }] }],
      catalogue: [{ skill_md: 'Set api_key: "your-key-goes-here"' }], usage_reads: [], usage_shown: [], outcome_summary: {}, history: { lessons: [{ advice }] } };
    writeJson(path, saved);
    const before = readFileSync(path, 'utf8');
    assert.throws(() => sendCloudBatch(store, undefined));
    assert.equal(readFileSync(path, 'utf8'), before, 'the saved request stays as it is');
    return { saved: JSON.stringify(saved), sent: readFileSync(capture, 'utf8') };
  };
  const { sent } = send(`export VENDOR_API_KEY=${secret}`, `VENDOR_API_KEY=${secret} worked`);
  assert.ok(!sent.includes(secret));
  assert.equal(JSON.parse(sent).run_id, '20260923-0000');
  const plain = send('nothing to hide', 'read the log');
  assert.equal(plain.sent, plain.saved);
});

test('an answered batch keeps only what later nights read, so the store does not grow by the session text every night', t => {
  // Each night's request kept every uploaded session's text after the cloud answered it (up to ~29 MB a night, never removed).
  const config = fixtureConfig();
  const store = makeStore(config);
  const bin = tmp('sno-bin');
  const executable = join(bin, 'sno');
  writeFileSync(executable, [
    '#!/usr/bin/env node',
    "const batch = JSON.parse(require('node:fs').readFileSync(0, 'utf8'));",
    "console.log(JSON.stringify({schema_version:1,run_id:batch.run_id,history_acknowledged:true,history_links:[],halves:[],settings_version:'v1',local:{labeler_input_max_chars:120000,labeler_event_window_lines:60,recall_timeout_ms:5000}}));",
  ].join('\n') + '\n');
  chmodSync(executable, 0o755);
  const oldPath = process.env.PATH;
  process.env.PATH = `${bin}:${oldPath ?? ''}`;
  t.after(() => { if (oldPath === undefined) delete process.env.PATH; else process.env.PATH = oldPath; });
  const catalogue = [{ name: 'heartbeat', path: 'claude/heartbeat/SKILL.md', skill_md: 'name: heartbeat' }];
  const batch = { schema_version: 1, run_id: '20260921-0100', catalogue, usage_reads: [], usage_shown: [], outcome_summary: {},
    halves: [{ harness: 'codex', sessions: [{ session_id: 's1', version: 2, chunks: [{ text: 'secret session text '.repeat(1000) }] }] }] };
  sendCloudBatch(store, batch);
  const saved = readFileSync(join(store, 'staging', '20260921-0100', 'cloud-request.json'), 'utf8');
  assert.doesNotMatch(saved, /secret session text/);
  assert.deepEqual(JSON.parse(saved), { schema_version: 1, run_id: '20260921-0100', catalogue,
    halves: [{ harness: 'codex', sessions: [{ session_id: 's1', version: 2 }] }] });
});

test('the upload carries the code-computed verdicts of a real session beside its calls', () => {
  const config = fixtureConfig();
  const store = makeStore(config);
  const fixtures = JSON.parse(readFileSync(fileURLToPath(new URL('./selftest/fixtures/verdict-traces.json', import.meta.url)), 'utf8')) as Record<string, Trace>;
  const real = fixtures.claude_vitest;
  const labels = new Map([[`${real.user_id}/claude-code/${real.trace_id}`, { decision: 'keep' as const, outcome: 'success' as const, reason: 'tests pass',
    evidence: [], key_ranges: [], labeled_by: 'claude', model: 'local-model' }]]);
  const session = buildCloudBatch(store, config, '20261022-0100', [real], labels, false).halves[0].sessions[0];
  assert.deepEqual(session.external_verdicts.map(item => [item.line, item.kind, item.passed]), [[184, 'test', false], [202, 'test', true]]);
  assert.match(session.external_verdicts[1].command, /npx vitest run/);
  assert.equal(session.calls.length, 2);
});

test('a saved request too large for the cloud goes out as several runs, without the sessions already answered', t => {
  // A 145 MB night, sent as one upload, took the cloud's database down.
  const store = makeStore(fixtureConfig());
  const bin = tmp('sno-bin');
  const capture = join(bin, 'sent.jsonl');
  writeFileSync(join(bin, 'sno'), [
    '#!/usr/bin/env node',
    "const fs = require('node:fs'); const raw = fs.readFileSync(0, 'utf8'); const batch = JSON.parse(raw);",
    `fs.appendFileSync(${JSON.stringify(capture)}, JSON.stringify({ bytes: Buffer.byteLength(raw), run_id: batch.run_id, history: 'history' in batch,`,
    "  halves: batch.halves.map(half => [half.harness, half.sessions.map(row => row.session_id)]), shown: batch.usage_shown.map(row => row.session_id), skills: batch.catalogue.length }) + '\\n');",
    "console.log(JSON.stringify({schema_version:1,run_id:batch.run_id,history_acknowledged:true,history_links:[],halves:[]}));",
  ].join('\n') + '\n');
  chmodSync(join(bin, 'sno'), 0o755);
  const oldPath = process.env.PATH;
  process.env.PATH = `${bin}:${oldPath ?? ''}`;
  t.after(() => { if (oldPath === undefined) delete process.env.PATH; else process.env.PATH = oldPath; });
  const session = (id: string): object => ({ session_id: id, version: 1, chunks: [{ text: '\u8bb0'.repeat(3_500_000) }] });
  writeJson(join(store, 'staging', '20261215-0337', 'cloud-request.json'), { schema_version: 1, run_id: '20261215-0337', catalogue: [{ name: 'heartbeat' }],
    halves: [{ harness: 'claude-code', sessions: ['answered', 'a', 'b'].map(session) }, { harness: 'codex', sessions: ['c', 'd'].map(session) }],
    usage_reads: [], usage_shown: ['a', 'd'].map(id => ({ session_id: id, lesson_ids: ['L'] })), outcome_summary: {}, history: { pages: [] } });
  const answered = new Set(['claude-code/answered/1']);
  sendCloudBatch(store, undefined, undefined, answered);
  sendCloudBatch(store, undefined, undefined, answered);
  assert.throws(() => sendCloudBatch(store, undefined, undefined, answered), /nothing to send/);
  const sent = readFileSync(capture, 'utf8').trim().split('\n').map(line => JSON.parse(line));
  assert.deepEqual(sent.map(({ bytes, ...row }) => row), [
    { run_id: '20261215-0337-part1', history: true, halves: [['claude-code', ['a', 'b']]], shown: ['a'], skills: 1 },
    { run_id: '20261215-0337-part2', history: false, halves: [['codex', ['c', 'd']]], shown: ['d'], skills: 1 },
  ]);
  assert.ok(sent.every(row => row.bytes <= 25_000_000), JSON.stringify(sent.map(row => row.bytes)));
});

test('a night stops uploading when its time is used up and leaves the rest for the next one', t => {
  // 29 saved nights at an hour or more each would have held the run, and every later night, for days.
  const config = fixtureConfig();
  const store = makeStore(config);
  const bin = tmp('sno-bin');
  writeFileSync(join(bin, 'sno'), [
    '#!/usr/bin/env node',
    "const batch = JSON.parse(require('node:fs').readFileSync(0, 'utf8') || '{}');",
    "if (process.argv[3] === 'judge') setTimeout(() => console.log(JSON.stringify({schema_version:1,run_id:batch.run_id,history_acknowledged:true,history_links:[],halves:[]})), 300);",
  ].join('\n') + '\n');
  chmodSync(join(bin, 'sno'), 0o755);
  const oldPath = process.env.PATH;
  const oldWait = limits.cloudWaitMs;
  process.env.PATH = `${bin}:${oldPath ?? ''}`;
  t.after(() => { limits.cloudWaitMs = oldWait; if (oldPath === undefined) delete process.env.PATH; else process.env.PATH = oldPath; });
  for (let night = 1; night <= 9; night++) {
    writeJson(join(store, 'staging', `2026101${night}-0000`, 'cloud-request.json'), { schema_version: 1, run_id: `2026101${night}-0000`, catalogue: [],
      halves: [{ harness: 'codex', sessions: [{ session_id: `s${night}`, version: 1, chunks: [] }] }], usage_reads: [], usage_shown: [], outcome_summary: {} });
  }
  limits.cloudWaitMs = 1500;
  const result = run(store, new Date('2026-10-20T00:00:00Z'), 'u', new FixtureBackend());
  assert.equal(result.code, 0, result.lines.join('\n'));
  const answered = Array.from({ length: 9 }, (_, i) => existsSync(join(store, 'staging', `2026101${i + 1}-0000`, 'cloud-response.json')));
  assert.ok(answered[8] && !answered[0], answered.join(' '));
  assert.match(result.lines.join('\n'), /time for uploads is used up|gave no answer/);
});

test('the newest night goes first, and an upload cut off halfway goes before it once', t => {
  // Oldest first, a two-month pile used up every day's budget and no new night was ever judged. Without the one turn for
  // a cut upload, answers that were paid for would wait behind every newer night.
  const store = makeStore(fixtureConfig());
  const bin = tmp('sno-bin');
  const capture = join(bin, 'sent.txt');
  const down = join(bin, 'down');
  writeFileSync(join(bin, 'sno'), [
    '#!/usr/bin/env node',
    "const fs = require('node:fs'); const batch = JSON.parse(fs.readFileSync(0, 'utf8'));",
    `fs.appendFileSync(${JSON.stringify(capture)}, batch.run_id + '\\n');`,
    `if (fs.existsSync(${JSON.stringify(down)})) { console.error('connection lost'); process.exit(1); }`,
    "console.log(JSON.stringify({schema_version:1,run_id:batch.run_id,history_acknowledged:true,history_links:[],halves:[]}));",
  ].join('\n') + '\n');
  chmodSync(join(bin, 'sno'), 0o755);
  const oldPath = process.env.PATH;
  process.env.PATH = `${bin}:${oldPath ?? ''}`;
  t.after(() => { if (oldPath === undefined) delete process.env.PATH; else process.env.PATH = oldPath; });
  const night = (id: string): void => writeJson(join(store, 'staging', id, 'cloud-request.json'), { schema_version: 1, run_id: id, catalogue: [],
    halves: [{ harness: 'codex', sessions: [{ session_id: id, version: 1, chunks: [] }] }], usage_reads: [], usage_shown: [], outcome_summary: {} });
  for (const id of ['20261219-0337-part2', '20261219-0337-part3', '20261227-0337']) night(id);
  writeFileSync(down, '');
  assert.throws(() => sendCloudBatch(store, undefined), /connection lost/);
  night('20261228-0337');
  assert.throws(() => sendCloudBatch(store, undefined), /connection lost/);
  assert.throws(() => sendCloudBatch(store, undefined), /connection lost/);
  unlinkSync(down);
  for (let left = 4; left > 0; left--) sendCloudBatch(store, undefined);
  assert.deepEqual(readFileSync(capture, 'utf8').trim().split('\n'), [
    '20261227-0337', // cut
    '20261227-0337', // goes before the newer night, cut again
    '20261228-0337', // had its turn: now the newest night, cut
    '20261228-0337', '20261227-0337', '20261219-0337-part2', '20261219-0337-part3',
  ]);
});

test('a saved upload leaves out a session that was marked drop after it was saved', t => {
  // 162 test conversations were found in a saved night: marking them has to be enough to keep them from being paid for.
  const store = makeStore(fixtureConfig());
  const bin = tmp('sno-bin');
  const capture = join(bin, 'sent.jsonl');
  writeFileSync(join(bin, 'sno'), [
    '#!/usr/bin/env node',
    "const fs = require('node:fs'); if (process.argv[3] !== 'judge') process.exit(0);",
    "const batch = JSON.parse(fs.readFileSync(0, 'utf8'));",
    `fs.appendFileSync(${JSON.stringify(capture)}, JSON.stringify(batch.halves.flatMap(half => half.sessions.map(row => row.session_id))) + '\\n');`,
    "console.log(JSON.stringify({schema_version:1,run_id:batch.run_id,history_acknowledged:true,history_links:[],halves:[]}));",
  ].join('\n') + '\n');
  chmodSync(join(bin, 'sno'), 0o755);
  const oldPath = process.env.PATH;
  process.env.PATH = `${bin}:${oldPath ?? ''}`;
  t.after(() => { if (oldPath === undefined) delete process.env.PATH; else process.env.PATH = oldPath; });
  const saved = ['work', 'grading'].map(trace);
  for (const item of saved) {
    const path = join(store, 'raw', 'local-u', 'p', 'codex', item.trace_id);
    atomicWrite(`${path}.json`, serializeTrace(item));
    writeJson(`${path}.label.json`, { decision: item.session_id === 'work' ? 'keep' : 'drop', outcome: 'unknown', reason: 'test', evidence: [], key_ranges: [], labeled_by: 'codex', model: '' });
  }
  writeJson(join(store, 'staging', '20260922-0337', 'cloud-request.json'), { schema_version: 1, run_id: '20260922-0337', catalogue: [],
    halves: [{ harness: 'codex', sessions: saved.map(item => ({ trace_id: item.trace_id, session_id: item.session_id, version: 1, chunks: [] })) }],
    usage_reads: [], usage_shown: [], outcome_summary: {} });
  const result = run(store, new Date('2026-10-20T00:00:00Z'), 'local-u', new FixtureBackend());
  assert.equal(result.code, 0, result.lines.join('\n'));
  const sent = readFileSync(capture, 'utf8').trim().split('\n').flatMap(line => JSON.parse(line) as string[]);
  assert.deepEqual(sent, ['work']);
});

test('an upload that cannot be made smaller keeps its id on every night', t => {
  // The cloud keeps paid answers under the upload's id. A part just over the limit got a new id at every look.
  const store = makeStore(fixtureConfig());
  const bin = tmp('sno-bin');
  const capture = join(bin, 'sent.txt');
  writeFileSync(join(bin, 'sno'), `#!/usr/bin/env node\nconst fs = require('node:fs');\nfs.appendFileSync(${JSON.stringify(capture)}, JSON.parse(fs.readFileSync(0, 'utf8')).run_id + '\\n');\nprocess.exit(1);\n`);
  chmodSync(join(bin, 'sno'), 0o755);
  const oldPath = process.env.PATH;
  process.env.PATH = `${bin}:${oldPath ?? ''}`;
  t.after(() => { if (oldPath === undefined) delete process.env.PATH; else process.env.PATH = oldPath; });
  writeJson(join(store, 'staging', '20261227-0337-part2', 'cloud-request.json'), { schema_version: 1, run_id: '20261227-0337-part2', catalogue: [],
    halves: [{ harness: 'codex', sessions: [{ session_id: 's', version: 1, chunks: [{ text: 'x'.repeat(24_990_000) }] }] }],
    usage_reads: [], usage_shown: [{ session_id: 's', lesson_ids: ['L'.repeat(20_000)] }], outcome_summary: {} });
  assert.throws(() => sendCloudBatch(store, undefined));
  assert.throws(() => sendCloudBatch(store, undefined));
  assert.deepEqual(readFileSync(capture, 'utf8').trim().split('\n'), ['20261227-0337-part2', '20261227-0337-part2']);
});
