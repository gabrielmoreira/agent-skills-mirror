import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { BackendError } from './backend.ts';
import type { Backend, SpawnRequest } from './backend.ts';
import type { Trace, StoredRecord } from './harvest.ts';
import { labelHalf } from './labeler.ts';
import { tmp } from './test-helpers.ts';

function rec(line: number, role: 'user' | 'assistant', text: string): StoredRecord {
  return { line_number: line, source_line: line,
    record: { type: 'response_item', payload: { type: 'message', role, content: [{ type: role === 'user' ? 'input_text' : 'output_text', text }] } } };
}

function trace(version: number, records: StoredRecord[]): Trace {
  return {
    user_id: 'u', project_id: 'p', agent_id: 'codex', source_harness: 'codex', originator: 'codex',
    trace_id: `s.v${version}`, session_id: 's', version, source_path: '/x', source_line_range: [1, records.length],
    source_mtime: version, records, skipped_records: 0, skipped_blocks: 0, redactions: 0,
    trivial: false, skills_loaded: [],
  };
}

function stored(trace: Trace): string {
  const store = tmp('filter');
  const raw = join(store, 'raw');
  mkdirSync(raw);
  writeFileSync(join(raw, `${trace.trace_id}.json`), JSON.stringify(trace));
  return store;
}

test('one session uses its own CLI once, keeping bounded typed context without prior tool output', () => {
  const old = trace(1, [rec(2, 'user', 'my typed goal'), {
    line_number: 3, source_line: 3,
    record: { type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'tool_result', content: 'TOOL-OUTPUT-' + 'X'.repeat(200_000) }] } },
  }]);
  const current = trace(2, [rec(2, 'user', 'finish the goal'), rec(3, 'assistant', 'Y'.repeat(90_000))]);
  const store = stored(current);
  const calls: SpawnRequest[] = [];
  const backend: Backend = {
    preflight: () => true,
    spawn(request) {
      calls.push(request);
      return { stdout: JSON.stringify({ decision: 'keep', outcome: 'fail', reason: 'the goal was not reached', evidence: [], key_ranges: [], notes: '' }) };
    },
  };

  const labels = [...labelHalf(store, 'run', 'codex', 'codex', [current], backend, [], [old, current]).values()];
  assert.equal(calls.length, 1);
  assert.equal(calls[0].cli, 'codex');
  assert.match(calls[0].input, /my typed goal/);
  assert.doesNotMatch(calls[0].input, /TOOL-OUTPUT-/);
  assert.ok(calls[0].input.length < 150_000, 'an earlier version cannot dominate the current session');
  assert.deepEqual(labels.map(label => [label.decision, label.outcome]), [['keep', 'fail']]);
});

test('an unavailable own CLI publishes a persisted keep/unknown decision instead of retrying it tomorrow', () => {
  const current = trace(1, [rec(2, 'user', 'do the task'), rec(3, 'assistant', 'not done')]);
  const store = stored(current);
  let calls = 0;
  const backend: Backend = {
    preflight: () => true,
    spawn() { calls++; throw new BackendError('labeler-unavailable'); },
  };
  const labels = [...labelHalf(store, 'run', 'codex', 'codex', [current], backend, [], [current]).values()];

  assert.equal(calls, 1);
  assert.equal(labels.length, 1);
  assert.deepEqual([labels[0].decision, labels[0].outcome], ['keep', 'unknown']);
  assert.match(labels[0].reason, /labeler-unavailable/);
});

test('a failed health check is asked once, and its reason is logged for every session it stops', () => {
  const sessions = ['a', 'b'].map(id => ({ ...trace(1, [rec(2, 'user', 'do the task')]), session_id: id, trace_id: `${id}.v1` }));
  const store = stored(sessions[0]);
  writeFileSync(join(store, 'raw', 'b.v1.json'), JSON.stringify(sessions[1]));
  let checks = 0;
  const log: string[] = [];
  const labels = [...labelHalf(store, 'run', 'codex', 'codex', sessions, {
    preflight() { checks++; throw new BackendError('labeler-unavailable', 'exit 1: Free usage limit reached.'); },
    spawn() { throw new Error('a CLI that failed its health check is not asked'); },
  }, log).values()];
  assert.equal(checks, 1);
  assert.deepEqual(labels.map(label => [label.decision, label.reason]), [['keep', 'labeler-unavailable'], ['keep', 'labeler-unavailable']]);
  assert.deepEqual(log.filter(line => line.includes('labeler_')).sort(),
    ['a', 'b'].map(id => `${id}.v1: labeler-unavailable (exit 1: Free usage limit reached.); labeler_codex`));
});

test('invalid model output cannot authorize a drop', () => {
  const current = trace(1, [rec(2, 'user', 'do the task'), rec(3, 'assistant', 'answer')]);
  const store = stored(current);
  const backend: Backend = {
    preflight: () => true,
    spawn: () => ({ stdout: '{"decision":"drop","outcome":"success"}' }),
  };
  const labels = [...labelHalf(store, 'run', 'codex', 'codex', [current], backend, [], [current]).values()];

  assert.deepEqual([labels[0].decision, labels[0].outcome], ['keep', 'unknown']);
  assert.match(labels[0].reason, /invalid-response/);
});

test('the run log says why an answer was refused, on one short line, and the label keeps only the reason', () => {
  const current = trace(1, [rec(2, 'user', 'do the task'), rec(3, 'assistant', 'answer')]);
  const answer = { decision: 'keep', outcome: 'success', reason: 'r', evidence: [], key_ranges: [], notes: '' };
  const refuse = (stdout: string): string => {
    const log: string[] = [];
    const [label] = labelHalf(stored(current), 'run', 'codex', 'codex', [current],
      { preflight: () => true, spawn: () => ({ stdout }) }, log, [current]).values();
    // The reason is uploaded with the session; the detail can hold a piece of the answer.
    assert.equal(label.reason, 'labeler-invalid-response');
    return log.find(line => line.startsWith('s.v1: ')) ?? '';
  };
  assert.match(refuse('I will record the label.'), /^s\.v1: labeler-invalid-response \(.*JSON object missing.*\); labeler_codex$/);
  const quote = { trace_id: 's.v1', line_start: 3, line_end: 3, quote: 'never said' };
  assert.match(refuse(JSON.stringify({ ...answer, evidence: [quote] })), /evidence quote absent.*\); labeler_codex$/);
  const long = refuse(JSON.stringify({ ...answer, [`two\nlines ${'x'.repeat(400)}`]: 1 }));
  assert.match(long, /two lines x+; labeler_codex$/);
  assert.ok(long.length < 260, String(long.length));
});
