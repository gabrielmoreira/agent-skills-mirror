// `sno rem-reflect keep-records`: an agent that is killed leaves a progress record with its order, its work and its
// last step. Real conversation file formats, real files, the real command and the real handoff-checkpoint.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const checkpoint = join(here, '..', '..', '..', '..', 'S-communication-and-handoff', 'handoff', 'skill', 'scripts', 'handoff-checkpoint');

// A copy of this skill alone has no handoff skill beside it: what that command writes cannot be checked there.
const whole = existsSync(checkpoint);
const skip = whole ? false : 'the handoff skill is not beside this copy';

function world() {
  const home = mkdtempSync(join(tmpdir(), 'keep-records-'));
  const repo = join(home, 'work');
  mkdirSync(repo);
  execFileSync('git', ['init', '-q', '-b', 'main', repo]);
  const sno = join(home, 'sno');
  writeFileSync(sno, `#!/bin/sh\n[ "$1" = handoff-checkpoint ] || exit 2\nshift\nexport HOME='${homedir()}' # a Mac finds Sno's own bash there\nexec '${checkpoint}' "$@"\n`, { mode: 0o755 });
  const records = join(home, '.sno', 'station', 'handoff');
  const env: NodeJS.ProcessEnv = { PATH: process.env.PATH, HOME: home, SNO_PROFILE_DIR: join(home, '.sno'), SNO_EXECUTABLE: sno,
    REM_REFLECT_STORE: join(home, 'store') };
  return {
    home, repo, records,
    record: (id: string) => readFileSync(join(records, `${id}.md`), 'utf8'),
    keep: () => {
      const result = spawnSync('node', ['--experimental-strip-types', join(here, 'rem-reflect.ts'), 'keep-records'], { env, encoding: 'utf8' });
      assert.equal(result.status, 0, result.stderr + result.stdout);
      return result;
    },
    write: (path: string, rows: unknown[]) => {
      const full = join(home, path);
      mkdirSync(dirname(full), { recursive: true });
      appendFileSync(full, rows.map(row => `${JSON.stringify(row)}\n`).join(''));
      return full;
    },
    done: () => rmSync(home, { recursive: true, force: true }),
  };
}
type World = ReturnType<typeof world>;
const at = (second: number) => new Date(Date.now() - 120_000 + second * 1000).toISOString();

const claudeId = '7a763c23-54ce-4d51-a169-7cd2cd9e6fda';
const claudePath = `.claude/projects/-work/${claudeId}.jsonl`;
const claudeUser = (w: World, text: string, second: number, extra: object = {}) => ({ type: 'user', uuid: `u${second}`, cwd: w.repo,
  sessionId: claudeId, timestamp: at(second), message: { role: 'user', content: text }, origin: { kind: 'human' }, ...extra });
const claudeSays = (w: World, content: object[], second: number) => ({ type: 'assistant', uuid: `a${second}`, cwd: w.repo,
  sessionId: claudeId, timestamp: at(second), message: { role: 'assistant', content } });
const claudeResult = (w: World, id: string, second: number, error = false) => ({ type: 'user', uuid: `r${second}`, cwd: w.repo,
  sessionId: claudeId, timestamp: at(second), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: 'OUTPUT-NOT-COPIED', is_error: error }] } });

function killedClaude(w: World): void {
  w.write(claudePath, [
    claudeUser(w, 'Write scripts/usage.py.\nCount each conversation once per skill.\n## Do not commit.', 0),
    { type: 'user', uuid: 'm1', cwd: w.repo, timestamp: at(1), isMeta: true, message: { role: 'user', content: 'HIDDEN-META' } },
    claudeSays(w, [{ type: 'text', text: 'I start with the reader of the files.' },
      { type: 'tool_use', id: 't1', name: 'Write', input: { file_path: join(w.repo, 'scripts/usage.py'), content: 'FILE-BODY' } }], 2),
    claudeResult(w, 't1', 3),
    claudeSays(w, [{ type: 'tool_use', id: 't2', name: 'Bash', input: { command: 'pytest -q', description: 'Run the usage tests' } }], 4),
    claudeResult(w, 't2', 5, true),
    { type: 'attachment', uuid: 'q1', cwd: w.repo, timestamp: at(6), attachment: { type: 'queued_command', prompt: 'Skip broken lines too.', origin: { kind: 'human' } } },
    { type: 'user', uuid: 'n1', cwd: w.repo, timestamp: at(7), origin: { kind: 'task-notification' }, message: { role: 'user', content: '<task-notification>HIDDEN-NOTICE</task-notification>' } },
    claudeSays(w, [{ type: 'text', text: 'The two failing tests come from the time zone. I now count the real data.' },
      { type: 'tool_use', id: 't3', name: 'Bash', input: { command: 'python3 scripts/usage.py --json', description: 'Count the real data' } }], 8),
  ]);
}

test('a killed Claude Code session leaves its order, its files, its steps and its last words', () => {
  const w = world();
  try {
    killedClaude(w);
    w.keep();
    const text = w.record(claudeId);
    assert.match(text, /^## Work so far, written by Sno$/m);
    for (const line of ['> Write scripts/usage.py.', '> Count each conversation once per skill.', '> ## Do not commit.', '> Skip broken lines too.']) assert.ok(text.includes(`${line}\n`), line);
    assert.match(text, /scripts\/usage\.py/);
    assert.match(text, /Run the usage tests.*failed/);
    assert.match(text, /Count the real data.*no result/);
    assert.ok(text.includes('The two failing tests come from the time zone. I now count the real data.'));
    for (const hidden of ['HIDDEN-META', 'HIDDEN-NOTICE', 'OUTPUT-NOT-COPIED', 'FILE-BODY']) assert.ok(!text.includes(hidden), hidden);
    assert.ok(text.includes(claudePath), 'names the conversation file');
    if (whole) assert.ok(text.includes('runtime: claude-code') && text.includes(`session-id: ${claudeId}`));
    assert.equal(statSync(join(w.records, `${claudeId}.md`)).mode & 0o077, 0, 'only the user can read it');
  } finally { w.done(); }
});

test('what the agent and the user wrote, and the Due section, stay byte for byte', { skip }, () => {
  const w = world();
  try {
    killedClaude(w);
    w.keep();
    const path = join(w.records, `${claudeId}.md`);
    const mine = w.record(claudeId).replace('## Done\n', '## Done\n\nReader works.\n') + '\n## Due\nat: 2099-01-01 09:00 America/Los_Angeles\ndo: look again\n\n## My notes\nkeep me\n';
    writeFileSync(path, mine);
    w.write(claudePath, [claudeResult(w, 't3', 9), claudeSays(w, [{ type: 'text', text: 'All numbers are in.' }], 10)]);
    w.keep();
    const after = w.record(claudeId);
    const outside = (text: string) => text.replace(/<!-- sno-work:start[\s\S]*?<!-- sno-work:end -->/, '').replace(/<!-- machine-record:start[\s\S]*?<!-- machine-record:end -->/, '');
    assert.equal(outside(after), outside(mine));
    assert.ok(after.includes('All numbers are in.'));
    assert.ok(after.includes('> Write scripts/usage.py.'), 'the first order stays after later rounds');
    assert.equal(after.match(/^## Work so far, written by Sno$/gm)?.length, 1);
    assert.ok(!/Count the real data.*no result/.test(after));
  } finally { w.done(); }
});

test('the git part of the record is brought up to date once the conversation has stopped', { skip }, () => {
  const w = world();
  try {
    killedClaude(w);
    w.keep();
    mkdirSync(join(w.repo, 'scripts'));
    writeFileSync(join(w.repo, 'scripts', 'made-by-a-shell-command.py'), 'x\n');
    w.keep();
    assert.match(w.record(claudeId), /^- \?\? scripts\/made-by-a-shell-command\.py sha256:/m);
    const settled = w.record(claudeId);
    w.keep();
    assert.equal(w.record(claudeId), settled, 'a conversation at rest costs no more writes');
  } finally { w.done(); }
});

test('a session that ended while nothing ran is written on the next round', () => {
  const w = world();
  try {
    w.keep();
    killedClaude(w);
    const old = new Date(Date.now() - 30 * 1000);
    utimesSync(join(w.home, claudePath), old, old);
    w.keep();
    assert.ok(w.record(claudeId).includes('> Write scripts/usage.py.'));
  } finally { w.done(); }
});

test('only new lines of a conversation are read again, and a half written line waits', () => {
  const w = world();
  try {
    killedClaude(w);
    w.keep();
    const path = join(w.home, claudePath);
    const size = statSync(path).size;
    // The part already read is made unreadable in place: a second full read would lose the order.
    writeFileSync(path, `${'x'.repeat(size - 1)}\n`);
    const row = JSON.stringify(claudeSays(w, [{ type: 'text', text: 'Second round.' }], 11));
    appendFileSync(path, row.slice(0, 40));
    w.keep();
    appendFileSync(path, `${row.slice(40)}\n`);
    w.keep();
    const text = w.record(claudeId);
    assert.ok(text.includes('> Write scripts/usage.py.') && text.includes('Second round.'));
  } finally { w.done(); }
});

test('no secret from an order, a command or a message reaches the record', () => {
  const w = world();
  try {
    const secrets = ['hunter2-Pa55', 'tok3nValue99', 'aGVsbG8gd29ybGQ0MTIzNDU2Nzg5MA', 'sk-proj-abc123def456', 'pw0rdInUrl', 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0In0.sig4Fake',
      '3f9a1c0b7e2d4f5a6b8c9d0e1f2a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4c',
      'winter-7', 'summer-8', 'autumn-9', 'spring-6', 'monsoon-5'];
    w.write(claudePath, [
      claudeUser(w, `Deploy it. The key is ${secrets[6]} and DEPLOY_TOKEN=${secrets[1]}`, 0),
      claudeUser(w, `The password is ${secrets[7]}, and for the database the password: ${secrets[8]}`, 0),
      claudeSays(w, [{ type: 'tool_use', id: 's3', name: 'Bash', input: { command: `curl -u admin:${secrets[9]} https://host/x` } },
        { type: 'tool_use', id: 's4', name: 'Bash', input: { command: `sshpass -p ${secrets[10]} ssh host` } },
        { type: 'tool_use', id: 's5', name: 'Bash', input: { command: `mysql -uroot -p${secrets[11]} shop` } }], 1),
      claudeSays(w, [{ type: 'text', text: `I use ${secrets[3]} for the call.` },
        { type: 'tool_use', id: 's1', name: 'Bash', input: { command: `DB_PASSWORD='${secrets[0]}' curl -H "Authorization: Bearer ${secrets[5]}" https://me:${secrets[4]}@host/x --token ${secrets[2]}` } },
        { type: 'tool_use', id: 's2', name: 'Bash', input: { command: `cat <<E\n${secrets[2]}\nE`, description: `Send password ${secrets[2]}x1` } }], 1),
    ]);
    w.keep();
    const text = w.record(claudeId);
    assert.ok(text.includes('Deploy it.') && text.includes('curl'), 'the readable part stays');
    for (const secret of secrets) assert.ok(!text.includes(secret), secret);
    const state = readdirSync(join(w.home, '.sno', 'station'), { recursive: true, withFileTypes: true }).filter(entry => entry.isFile())
      .map(entry => readFileSync(join(entry.parentPath, entry.name), 'utf8')).join('\n');
    for (const secret of secrets) assert.ok(!state.includes(secret), `state: ${secret}`);
  } finally { w.done(); }
});

test('the record stays short after hours of work', () => {
  const w = world();
  try {
    const rows: object[] = [claudeUser(w, 'FIRST ORDER: build the whole thing.', 0)];
    for (let i = 1; i <= 400; i++) rows.push(claudeUser(w, `order ${i} ${'word '.repeat(400)}`, 1),
      claudeSays(w, [{ type: 'text', text: `answer ${i} ${'word '.repeat(400)}` }, { type: 'tool_use', id: `t${i}`, name: 'Write', input: { file_path: join(w.repo, `f${i}.txt`), content: 'x' } }], 2), claudeResult(w, `t${i}`, 3));
    w.write(claudePath, rows);
    w.keep();
    const text = w.record(claudeId);
    assert.ok(text.length < 24_000, `${text.length} characters`);
    assert.ok(text.includes('FIRST ORDER: build the whole thing.') && text.includes('order 400 ') && text.includes('answer 400 ') && text.includes('f400.txt'));
  } finally { w.done(); }
});

test('the user\'s orders stay when other agents send many messages, and each entry says when and who', () => {
  const w = world();
  try {
    const peer = (text: string, second: number) => claudeUser(w, `<cross-session-message from="x">\n${text}\n</cross-session-message>`, second, { isMeta: true, origin: { kind: 'peer' } });
    w.write(claudePath, [
      claudeUser(w, '<command-name>/model</command-name>\n<command-args></command-args>', 0),
      claudeUser(w, 'FIRST ORDER', 1), claudeUser(w, 'SECOND ORDER', 2),
      ...Array.from({ length: 30 }, (_, i) => peer(`peer message ${i}.`, 3)),
      claudeSays(w, [{ type: 'text', text: 'first words' }], 4), claudeSays(w, [{ type: 'text', text: 'second words' }], 5),
    ]);
    w.keep();
    const text = w.record(claudeId);
    assert.ok(text.includes('> FIRST ORDER') && text.includes('> SECOND ORDER'));
    assert.ok(text.includes('peer message 29.') && !text.includes('peer message 20.'), 'only the newest few messages of other agents');
    assert.ok(!text.includes('/model'), 'a settings command is no order');
    assert.match(text, /^- \d{4}-\d\d-\d\d \d\d:\d\d \S+.*\n> FIRST ORDER$/m);
    assert.match(text, /^- \d{4}-\d\d-\d\d \d\d:\d\d \S+.*\n> second words$/m);
  } finally { w.done(); }
});

test('an order that only mentions a tag of the program is kept as written', () => {
  const w = world();
  try {
    w.write(claudePath, [
      claudeUser(w, 'Count the uses. A use is a user message with <command-name>/NAME</command-name> or a Skill call.', 0),
      claudeUser(w, '<command-name>/model</command-name>\n            <command-message>model</command-message>\n            <command-args></command-args>', 1),
      claudeUser(w, '<command-message>review</command-message>\n<command-name>/review</command-name>\n<command-args>only the last commit</command-args>', 2),
      claudeUser(w, '<local-command-stdout>Set model to X</local-command-stdout>', 3),
      claudeUser(w, '<command-name>/model</command-name>\nThis line is from the log. Why is it there?', 4),
      claudeUser(w, '<local-command-stdout>boom</local-command-stdout>\nExplain this output.', 5),
      claudeUser(w, 'Caveat: do not touch the database.', 6),
    ]);
    w.keep();
    const text = w.record(claudeId);
    assert.ok(text.includes('> Count the uses. A use is a user message with <command-name>/NAME</command-name> or a Skill call.'), text);
    assert.ok(text.includes('> /review only the last commit'));
    assert.ok(text.includes('> This line is from the log. Why is it there?'));
    assert.ok(text.includes('> Explain this output.'));
    assert.ok(text.includes('> Caveat: do not touch the database.'));
    assert.ok(!text.includes('Set model to X') && !text.includes('> /model'), 'a settings command and its output are no order');
  } finally { w.done(); }
});

test('an agent that changes folder keeps one name per file, and the record keeps the folder it was started in', { skip }, () => {
  const w = world();
  try {
    const other = join(w.home, 'elsewhere');
    mkdirSync(other);
    const inside = (row: object, cwd: string) => ({ ...row, cwd });
    const edit = (id: string, path: string, second: number, cwd: string) => inside(claudeSays(w, [{ type: 'tool_use', id, name: 'Edit', input: { file_path: path, old_string: 'a', new_string: 'b' } }], second), cwd);
    w.write(claudePath, [claudeUser(w, 'Change both.', 0), edit('e1', join(w.repo, 'src/a.ts'), 1, w.repo), edit('e2', join(other, 'b.ts'), 2, other), edit('e3', join(w.repo, 'src/a.ts'), 3, other)]);
    w.keep();
    w.keep();
    const text = w.record(claudeId);
    assert.match(text, /^- `?src\/a\.ts`? \(2 edits\)/m);
    assert.ok(text.includes(`- ${join(other, 'b.ts')} (1 edit)`) || text.includes(`- \`${join(other, 'b.ts')}\` (1 edit)`));
    assert.ok(text.includes(`\ncheckout: ${w.repo}\n`), 'a timed task resumes the conversation from this folder');
    assert.ok(text.includes(other), 'and the folder it worked in last is named');
  } finally { w.done(); }
});

test('a refresh keeps the checkout the record already names', { skip }, () => {
  const w = world();
  try {
    const named = join(w.home, 'named');
    execFileSync('git', ['init', '-q', '-b', 'chosen', named]);
    execFileSync(join(w.home, 'sno'), ['handoff-checkpoint', '--repo', named, join((mkdirSync(w.records, { recursive: true }), w.records), `${claudeId}.md`)], { env: { PATH: process.env.PATH, HOME: w.home, CLAUDE_SESSION_ID: claudeId } });
    killedClaude(w);
    w.keep();
    w.keep();
    const text = w.record(claudeId);
    assert.ok(text.includes(`\ncheckout: ${named}\n`) && text.includes('\nbranch: chosen\n') && text.includes('\ncheckpoint: 2\n'), text.slice(0, 900));
  } finally { w.done(); }
});

test('a lost end mark never costs the text around it', { skip }, () => {
  const w = world();
  try {
    killedClaude(w);
    w.keep();
    const path = join(w.records, `${claudeId}.md`);
    writeFileSync(path, `${w.record(claudeId).replace('<!-- sno-work:end -->\n', '').replace('<!-- machine-record:end -->\n', '')}\n## Due\nat: 2099-01-01 09:00 UTC\ndo: KEEP THIS TASK\n`);
    for (let i = 20; i < 26; i++) {
      if (i < 23) w.write(claudePath, [claudeSays(w, [{ type: 'text', text: `round ${i}` }], i)]);
      w.keep();
      const text = w.record(claudeId);
      assert.ok(text.includes('do: KEEP THIS TASK') && text.includes('## Known failure'), `round ${i}`);
    }
    const text = w.record(claudeId);
    assert.ok(text.includes('round 22'));
    assert.equal(text.match(/^<!-- sno-work:start/gm)?.length, 2, 'the damaged part stays, one good part is kept up to date');
    assert.equal(text.match(/^<!-- machine-record:start -->$/gm)?.length, 2);
  } finally { w.done(); }
});

test('the record is written even when the git part cannot be', () => {
  const w = world();
  try {
    writeFileSync(join(w.home, 'sno'), '#!/bin/sh\nexit 1\n', { mode: 0o755 });
    killedClaude(w);
    assert.match(w.keep().stderr, /handoff-checkpoint/);
    assert.ok(w.record(claudeId).includes('> Write scripts/usage.py.'));
  } finally { w.done(); }
});

test('a copy of an excluded conversation under another id gets no record either', () => {
  const w = world();
  try {
    const original = '11111111-54ce-4d51-a169-7cd2cd9e6fda';
    const rows = [claudeUser(w, 'PRIVATE DIARY', 0, { uuid: 'aaaaaaaa-0000-4000-8000-000000000001' }), claudeSays(w, [{ type: 'text', text: 'PRIVATE ANSWER' }], 1)];
    const source = w.write(`.claude/projects/-work/${original}.jsonl`, rows);
    w.write(`store/raw/user/project/claude-code/${original}.v1.json`, [{ session_id: original, agent_id: 'claude-code', version: 1, source_path: source, excluded: true, records: [] }]);
    w.write(claudePath, [{ type: 'queue-operation', timestamp: at(0) }, ...rows, claudeUser(w, 'Timed task: PRIVATE CHECK', 5, { uuid: 'bbbbbbbb-0000-4000-8000-000000000002' })]);
    const other = '22222222-54ce-4d51-a169-7cd2cd9e6fda';
    w.write(`.claude/projects/-work/${other}.jsonl`, [claudeUser(w, 'An ordinary order.', 0, { uuid: 'cccccccc-0000-4000-8000-000000000003' })]);
    w.keep();
    w.write(claudePath, [claudeUser(w, 'PRIVATE AGAIN', 6)]);
    w.keep();
    assert.deepEqual(readdirSync(w.records).filter(name => name.endsWith('.md')), [`${other}.md`]);
  } finally { w.done(); }
});

test('a copy first seen before its messages were written is still recognised', () => {
  const w = world();
  try {
    const original = '11111111-54ce-4d51-a169-7cd2cd9e6fda';
    const rows = [claudeUser(w, 'PRIVATE DIARY', 0, { uuid: 'aaaaaaaa-0000-4000-8000-000000000001' })];
    const source = w.write(`.claude/projects/-work/${original}.jsonl`, rows);
    w.write(`store/raw/user/project/claude-code/${original}.v1.json`, [{ session_id: original, agent_id: 'claude-code', version: 1, source_path: source, excluded: true, records: [] }]);
    w.write(claudePath, [{ type: 'queue-operation', timestamp: at(0) }]);
    w.keep();
    w.write(claudePath, [{ type: 'queue-operation', timestamp: at(0) }, ...rows]);
    w.keep();
    assert.equal(existsSync(join(w.records, `${claudeId}.md`)), false);
  } finally { w.done(); }
});

test('a conversation the user excludes later is left alone from then on', () => {
  const w = world();
  try {
    killedClaude(w);
    w.keep();
    w.write(`store/raw/user/project/claude-code/${claudeId}.v1.json`, [{ session_id: claudeId, agent_id: 'claude-code', version: 1, excluded: true, records: [] }]);
    w.write(claudePath, [claudeUser(w, 'PRIVATE FROM HERE', 12)]);
    w.keep();
    assert.ok(!w.record(claudeId).includes('PRIVATE FROM HERE'));
  } finally { w.done(); }
});

test('a huge pasted text costs a round no time', () => {
  const w = world();
  try {
    w.write(claudePath, [claudeUser(w, `Read this log. ${'a.b-'.repeat(200_000)}`, 0),
      claudeSays(w, [{ type: 'tool_use', id: 'h1', name: 'Bash', input: { command: `echo ${'a.b-'.repeat(200_000)}` } }], 1)]);
    const started = Date.now();
    w.keep();
    assert.ok(Date.now() - started < 3000, `${Date.now() - started} ms`);
    assert.ok(w.record(claudeId).includes('Read this log.'));
  } finally { w.done(); }
});

test('Codex: order, commands, changed files and the command that was still running', () => {
  const w = world();
  const id = '01a2c8ba-17fa-7e02-a56e-e4b2c5304703';
  const row = (type: string, payload: object, second: number) => ({ timestamp: at(second), type, payload });
  const item = (value: object, second: number) => row('event_msg', { type: 'item_completed', item: value }, second);
  try {
    w.write(`.codex/sessions/2027/01/01/rollout-2027-01-01T02-40-54-${id}.jsonl`, [
      row('session_meta', { id, cwd: w.repo, source: 'exec', originator: 'codex_exec' }, 0),
      row('response_item', { type: 'message', role: 'user', content: [{ type: 'input_text', text: '# AGENTS.md instructions for /work\n\n<INSTRUCTIONS>\nHIDDEN-RULES\n</INSTRUCTIONS>' }] }, 1),
      row('response_item', { type: 'message', role: 'user', content: [{ type: 'input_text', text: 'Fix the broken reader.' }] }, 1),
      ...['<skill>\n<name>HIDDEN-SKILL</name>', '<environment_context>HIDDEN-ENV</environment_context>', '<image name=[Image #1] path="a.png">  </image> The button in the picture is cut off.', '<task>also this</task>',
        '# AGENTS.md needs a new section about tests.', '<environment_context>pasted</environment_context> Why does Codex send this?']
        .map(text => row('response_item', { type: 'message', role: 'user', content: [{ type: 'input_text', text }] }, 1)),
      row('response_item', { type: 'message', role: 'assistant', content: [{ type: 'output_text', text: 'The reader drops the last line.' }] }, 2),
      row('response_item', { type: 'custom_tool_call', name: 'exec', call_id: 'c1', input: 'text(await tools.exec_command({cmd:"cat reader.py"}))' }, 3),
      item({ type: 'CommandExecution', command: ['/usr/bin/zsh', '-lc', 'cat reader.py'], cwd: `file://${w.repo}`, status: 'completed', exit_code: 0, aggregated_output: 'OUTPUT-NOT-COPIED' }, 4),
      row('response_item', { type: 'custom_tool_call_output', call_id: 'c1', output: 'OUTPUT-NOT-COPIED' }, 4),
      item({ type: 'FileChange', changes: { [join(w.repo, 'reader.py')]: { type: 'update', unified_diff: 'DIFF-NOT-COPIED' } } }, 5),
      item({ type: 'CommandExecution', command: ['/usr/bin/zsh', '-lc', 'make test'], cwd: `file://${w.repo}`, status: 'failed', exit_code: 2 }, 6),
      row('response_item', { type: 'custom_tool_call', name: 'exec', call_id: 'c2', input: 'text(await tools.exec_command({cmd:"make slow-check"}))' }, 7),
    ]);
    w.write('.codex/sessions/2027/01/01/rollout-2027-01-01T02-41-00-01a2c8ba-0000-7e02-a56e-e4b2c5304703.jsonl', [
      row('session_meta', { id: '01a2c8ba-0000-7e02-a56e-e4b2c5304703', cwd: w.repo, source: { subagent: { thread_spawn: { parent_thread_id: id } } } }, 0),
      row('response_item', { type: 'message', role: 'user', content: [{ type: 'input_text', text: 'part of a job' }] }, 1),
    ]);
    w.keep();
    const text = w.record(id);
    assert.ok(text.includes('> Fix the broken reader.\n') && text.includes('The reader drops the last line.'));
    assert.match(text, /make test.*failed/);
    assert.match(text, /make slow-check.*no result/);
    assert.match(text, /^- `?reader\.py/m);
    assert.ok(text.includes('The button in the picture is cut off.') && text.includes('<task>also this</task>'), 'orders with a picture or a tag of their own');
    assert.ok(text.includes('> # AGENTS.md needs a new section about tests.') && text.includes('Why does Codex send this?'), 'orders that begin like a text of the program');
    for (const hidden of ['HIDDEN-RULES', 'HIDDEN-SKILL', 'HIDDEN-ENV', 'OUTPUT-NOT-COPIED', 'DIFF-NOT-COPIED']) assert.ok(!text.includes(hidden), hidden);
    if (whole) assert.ok(text.includes('runtime: codex') && text.includes(`session-id: ${id}`));
    assert.deepEqual(readdirSync(w.records).filter(name => name.endsWith('.md')), [`${id}.md`], 'a helper of another agent gets no record');
  } finally { w.done(); }
});

const cursorRows = (w: World) => [
  { role: 'user', message: { content: [{ type: 'text', text: '<timestamp>Friday, Jan 1, 2027</timestamp>\n<user_query>\nMake the page load.\n</user_query>' }] } },
  { role: 'assistant', message: { content: [{ type: 'text', text: 'The import is missing.' }, { type: 'tool_use', id: 'x1', name: 'Write', input: { path: join(w.repo, 'page.ts'), contents: 'FILE-BODY' } }] } },
  { role: 'assistant', message: { content: [{ type: 'text', text: 'Now the build.' }, { type: 'tool_use', id: 'x2', name: 'Shell', input: { command: 'npm run build', description: 'Build the page' } }] } },
];
function readsLikeCursor(w: World, text: string, agent: string): void {
  assert.ok(text.includes('> Make the page load.\n') && text.includes('Now the build.'), text);
  assert.match(text, /^- `?page\.ts/m);
  assert.match(text, /Build the page/);
  assert.ok(text.includes(agent) && text.includes(w.repo) && !text.includes('FILE-BODY') && !text.includes('<timestamp>'));
  if (whole) assert.match(text, /^branch: main$/m);
  assert.ok(!/^- \(no time/m.test(text), 'a file without times does not fill the list with that remark');
}

test('Cursor: the same record, with the folder its hooks noted', () => {
  const w = world();
  const id = 'f1ab5029-42f3-4650-9ec4-886e948ce4d5';
  try {
    w.write(`.sno/cursor/conversations/${id}.json`, [{ conversation_id: id, project: null, workspace_roots: [w.repo] }]);
    w.write(`.cursor/projects/work/agent-transcripts/${id}/${id}.jsonl`, cursorRows(w));
    w.keep();
    readsLikeCursor(w, w.record(id), 'Cursor');
  } finally { w.done(); }
});

test('Grok Build: the same record, with the folder from its own session list', () => {
  const w = world();
  const id = '179f8f3a-7cee-4f33-bc3d-ad2ca67b6af8';
  try {
    mkdirSync(join(w.home, '.grok', 'sessions', encodeURIComponent(w.repo)), { recursive: true });
    const slug = w.repo.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '');
    w.write(`.grok/agent-host/projects/${slug}/agent-transcripts/${id}/${id}.jsonl`, cursorRows(w));
    w.keep();
    readsLikeCursor(w, w.record(id), 'Grok');
  } finally { w.done(); }
});

test('Antigravity: order, files and the last step', () => {
  const w = world();
  const id = '1aaa4d3a-2d3e-45d7-aa49-d36c32a1a199';
  const step = (type: string, source: string, rest: object, second: number) => ({ step_index: second, source, type, status: 'DONE', created_at: at(second), ...rest });
  try {
    w.write(`.sno/gemini/conversations/${id}.json`, [{ conversation_id: id, runtime: 'agy', project: w.repo, cwd: w.repo }]);
    w.write(`.gemini/antigravity-cli/brain/${id}/.system_generated/logs/transcript_full.jsonl`, [
      step('USER_INPUT', 'USER_EXPLICIT', { content: '<USER_REQUEST>\nMake the page load.\n</USER_REQUEST>\n<ADDITIONAL_METADATA>\nHIDDEN-META\n</ADDITIONAL_METADATA>' }, 0),
      step('SYSTEM_MESSAGE', 'SYSTEM_SDK', { content: 'HIDDEN-HOOK' }, 1),
      step('PLANNER_RESPONSE', 'MODEL', { thinking: 'HIDDEN-THINKING', tool_calls: [{ name: 'write_file', args: { Path: join(w.repo, 'page.ts'), Content: 'FILE-BODY' } }] }, 2),
      step('GENERIC', 'MODEL', { content: 'OUTPUT-NOT-COPIED' }, 3),
      step('PLANNER_RESPONSE', 'MODEL', { content: 'Now the build.', tool_calls: [{ name: 'run_command', args: { CommandLine: 'npm run build', toolSummary: 'Build the page' } }] }, 4),
    ]);
    w.keep();
    const text = w.record(id);
    readsLikeCursor(w, text, 'Antigravity');
    for (const hidden of ['HIDDEN-META', 'HIDDEN-HOOK', 'HIDDEN-THINKING', 'OUTPUT-NOT-COPIED']) assert.ok(!text.includes(hidden), hidden);
  } finally { w.done(); }
});

test('Gemini CLI: the turn survives when Gemini CLI takes it back after running out of quota', () => {
  const w = world();
  const id = '9ad9d57e-b42d-460b-9402-4e5d0b6e5ace';
  try {
    w.write('.gemini/tmp/work/chats/session-2027-01-01T02-56-9ad9d57e.jsonl', [
      { sessionId: id, projectHash: 'e18f', startTime: at(0), lastUpdated: at(0), kind: 'main' },
      { id: 'm0', timestamp: at(0), type: 'user', content: [{ text: '<session_context>\nHIDDEN-CONTEXT' }] },
      { id: 'm1', timestamp: at(1), type: 'user', content: [{ text: '<hook_context>HIDDEN-HOOK</hook_context>\nMake the page load.' }] },
      { id: 'm2', timestamp: at(2), type: 'gemini', content: 'The import is missing.', toolCalls: [{ id: 'g1', name: 'write_file', args: { file_path: join(w.repo, 'page.ts'), content: 'FILE-BODY' }, result: 'OUTPUT-NOT-COPIED' }] },
      { id: 'm3', timestamp: at(3), type: 'gemini', content: 'Now the build.', toolCalls: [{ id: 'g2', name: 'run_shell_command', args: { command: 'npm run build', description: 'Build the page' } }] },
      { $set: { lastUpdated: at(4) } },
      { $rewindTo: 'm1' },
    ]);
    writeFileSync(join(w.home, '.gemini/tmp/work/.project_root'), w.repo);
    w.keep();
    const text = w.record(id);
    readsLikeCursor(w, text, 'Gemini CLI');
    for (const hidden of ['HIDDEN-CONTEXT', 'HIDDEN-HOOK', 'OUTPUT-NOT-COPIED']) assert.ok(!text.includes(hidden), hidden);
  } finally { w.done(); }
});

test('OpenCode: the record comes from its database while OpenCode has it open', () => {
  const w = world();
  const dir = join(w.home, '.local', 'share', 'opencode');
  mkdirSync(dir, { recursive: true });
  const db = new DatabaseSync(join(dir, 'opencode.db'));
  try {
    db.exec(`PRAGMA journal_mode=WAL;
      CREATE TABLE session_v2 (id TEXT PRIMARY KEY, parent_id TEXT, directory TEXT NOT NULL, time_created INTEGER, time_updated INTEGER);
      CREATE TABLE session_message (id TEXT PRIMARY KEY, session_id TEXT, type TEXT, seq INTEGER, time_created INTEGER, time_updated INTEGER, data TEXT);
      CREATE TABLE session_part (message_id TEXT, session_id TEXT, ordinal INTEGER, type TEXT, call_id TEXT, data TEXT);`);
    const now = Date.now();
    for (const [id, parent] of [['ses_main', null], ['ses_helper', 'ses_main']] as const) {
      db.prepare('INSERT INTO session_v2 VALUES (?,?,?,?,?)').run(id, parent, w.repo, now, now);
      db.prepare('INSERT INTO session_message VALUES (?,?,?,?,?,?,?)').run(`${id}1`, id, 'user', 1, now, now, JSON.stringify({ text: 'Make the page load.' }));
      db.prepare('INSERT INTO session_message VALUES (?,?,?,?,?,?,?)').run(`${id}2`, id, 'assistant', 2, now, now, '{}');
      const part = db.prepare('INSERT INTO session_part VALUES (?,?,?,?,?,?)');
      part.run(`${id}2`, id, 1, 'tool', 'p1', JSON.stringify({ id: 'p1', name: 'write', state: { status: 'completed', input: { filePath: join(w.repo, 'page.ts'), content: 'FILE-BODY' }, content: [{ type: 'text', text: 'OUTPUT-NOT-COPIED' }] } }));
      part.run(`${id}2`, id, 2, 'text', null, JSON.stringify({ text: 'Now the build.' }));
      part.run(`${id}2`, id, 3, 'tool', 'p2', JSON.stringify({ id: 'p2', name: 'bash', state: { status: 'running', input: { command: 'npm run build', description: 'Build the page' } } }));
    }
    w.keep();
    const text = w.record('ses_main');
    readsLikeCursor(w, text, 'OpenCode');
    assert.match(text, /Build the page.*no result/);
    assert.ok(!text.includes('OUTPUT-NOT-COPIED'));
    assert.ok(!existsSync(join(w.records, 'ses_helper.md')));
  } finally { db.close(); w.done(); }
});

test('Station one-shot runs and conversations the user excluded get no record', () => {
  const w = world();
  try {
    w.write('.claude/projects/-work/one-shot.jsonl', [claudeUser(w, '[sno-oneshot] Station one-shot run, not a user session.', 0)]);
    w.write(claudePath, [claudeUser(w, 'PRIVATE DIARY', 0)]);
    w.write(`store/raw/user/project/claude-code/${claudeId}.v1.json`, [{ session_id: claudeId, agent_id: 'claude-code', version: 1, excluded: true, records: [] }]);
    w.keep();
    w.keep();
    assert.equal(existsSync(w.records) ? readdirSync(w.records).filter(name => name.endsWith('.md')).length : 0, 0);
  } finally { w.done(); }
});

test('one unreadable conversation does not stop the others', () => {
  const w = world();
  try {
    w.write('.claude/projects/-work/0-broken.jsonl', [{ type: 'user', cwd: 42, timestamp: {}, message: 7 }, 'text', null]);
    appendFileSync(join(w.home, '.claude/projects/-work/0-broken.jsonl'), '{"half\n');
    killedClaude(w);
    w.keep();
    assert.ok(w.record(claudeId).includes('> Write scripts/usage.py.'));
  } finally { w.done(); }
});
