import { execFileSync } from 'node:child_process';
import { chmodSync, closeSync, existsSync, openSync, readdirSync, readFileSync, readSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { opencodeBlocks } from './agent-sessions.ts';
import { defaultConfig, isObject, loadConfig, messages, type Config } from './config.ts';
import { cursorLines, cursorTranscripts, cursorUserText } from './cursor.ts';
import { geminiLines, geminiSessionId, geminiTranscripts } from './gemini.ts';
import { contentText, firstLine, redact, walk, type ParsedLine } from './harvest.ts';
import type { CommandResult } from './rem-reflect.ts';
import { atomicWrite, privateDirectory } from './store.ts';

type Row = Record<string, unknown>;
type Agent = 'Claude Code' | 'Codex' | 'Cursor' | 'Grok Build' | 'Gemini CLI' | 'Antigravity' | 'OpenCode';
type Result = 'failed' | 'done' | 'no result recorded yet' | '';
interface Entry { time: string; text: string }
interface Action extends Entry { id: string; result: Result; described?: boolean; paths?: string[] }
interface Work {
  agent: Agent; id: string; cwd: string; mtime: number; size: number; offset: number; excluded: boolean;
  lastCwd?: string; orders: Entry[]; peers: Entry[]; skipped: number; messages: Entry[]; steps: string[];
  files: [string, number][]; actions: Action[];
}

const str = (value: unknown): string => typeof value === 'string' ? value : '';
const object = (value: unknown): Row => isObject(value) ? value : {};
const blocks = (value: unknown): Row[] => Array.isArray(value) ? value.filter(isObject) : [];
const single = (text: string): string => text.replace(/[\r\n]+/g, ' ');
const spoken = (content: unknown): string => typeof content === 'string' ? content
  : contentText(blocks(content).filter(part => ['text', 'input_text', 'output_text'].includes(str(part.type))));
const cut = (text: string, limit: number): string => text.length <= limit ? text : text.slice(0, limit - 6) + ' [cut]';

// At most 4,000 characters of a text are shown. A pasted log of megabytes would hold the whole round up.
function clean(text: string): string {
  return redact(text.slice(0, 20_000)).text
    .replace(/(\b[\w.-]{0,64}(?:token|secret|password|passwd|passphrase|credential|(?:api|access|private)[ _-]?key)[\w.-]{0,64}["']?\s*[:=]\s*|--(?:password|passwd|pass|token|secret|api-key|auth)(?:\s+|=)|\bpassword\s+(?:is\s+)?)(?:"[^"]*"|'[^']*'|[^\s,;]+)/gi, '$1[REDACTED]')
    .replace(/(\bcurl(?=[ \t])[^\r\n;|&]*?[ \t](?:-u[ \t]*|--user(?:[ \t]+|=))|\bsshpass[ \t]+-p[ \t]+|(?<![\w.-])(?:mysql|mysqldump|mariadb)(?=[ \t])[^\r\n;|&]*?[ \t]-p)(?:"[^"]*"|'[^']*'|[^\s;|&]+)/g, '$1[REDACTED]')
    .replace(/(:\/\/)[^/\s:@]+:[^/\s@]*@/g, '$1[REDACTED]@')
    .replace(/\beyJ[\w-]+\.[\w-]+\.[\w-]*/g, messages.redacted)
    .replace(/(?<![\w+=/-])[\w+=-]{24,}(?![\w+=/-])/g, run =>
      run.split(/[-_]/).some(piece => piece.length >= 20 && /[a-z]/i.test(piece) && /\d/.test(piece)) ? messages.redacted : run);
}

const clock = new Intl.DateTimeFormat('en-US', {
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZoneName: 'short',
});
function local(at: unknown): string {
  const time = typeof at === 'number' ? at : Date.parse(str(at));
  if (!Number.isFinite(time)) return '';
  const { year, month, day, hour, minute, timeZoneName } = Object.fromEntries(clock.formatToParts(time).map(p => [p.type, p.value]));
  return `${year}-${month}-${day} ${hour}:${minute} ${timeZoneName}`;
}

function order(work: Work, text: string, at: unknown): void {
  text = text.trim();
  if (!text) return;
  if (!work.orders.length && /^(?:\/plan\s+)?\[sno-oneshot\]/.test(text)) {
    work.excluded = true;
    return;
  }
  const last = work.orders.at(-1);
  if (last && work.orders.length > 1) last.text = cut(last.text, 500);
  work.orders.push({ time: local(at), text: cut(clean(text), 4000) });
  if (work.orders.length > 8) { work.orders.splice(1, 1); work.skipped++; }
}

function said(work: Work, text: string, at: unknown): void {
  if (!text.trim()) return;
  const last = work.messages.at(-1);
  if (last) last.text = cut(last.text, 300);
  work.messages.push({ time: local(at), text: cut(clean(text.trim()), 2500) });
  if (work.messages.length > 5) work.messages.shift();
}

function claudeOrder(work: Work, row: Row, content: unknown): void {
  if (row.isSidechain || row.isCompactSummary) return;
  const attachment = object(row.attachment);
  if (row.type === 'attachment') {
    if (attachment.type !== 'queued_command') return;
    content = attachment.prompt;
  }
  const kind = object(attachment.origin ?? row.origin).kind;
  if (!(kind === 'human' || kind === 'peer' || (kind === undefined && !row.isMeta))) return;
  let text = spoken(content).replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g, '').trim();
  if (kind === 'peer' && text) {
    work.peers.push({ time: local(row.timestamp), text: cut(clean(text), 1500) });
    if (work.peers.length > 3) work.peers.shift();
    return;
  }
  // Only a message that is nothing but these tags is a typed command or its output. An order may quote them.
  if (/^<local-command-[\s\S]*<\/local-command-[\w-]+>$/.test(text)) return;
  const command = /^(?:<command-message>[^<]*<\/command-message>\s*)?<command-name>([^<]*)<\/command-name>\s*(?:<command-message>[^<]*<\/command-message>\s*)?(?:<command-args>([\s\S]*)<\/command-args>\s*)?(?:<skill-format>true<\/skill-format>)?$/.exec(text);
  if (command) text = command[1] + ' ' + (command[2] ?? '');
  if (/^\/(model|clear|compact|effort|fast|login|logout|status|usage|cost|config|context|resume|exit|mcp|permissions)$/.test(text.trim())) return;
  order(work, text, row.timestamp);
}

function absolutePath(work: Work, path: string): string {
  const cwd = work.lastCwd || work.cwd;
  return single(clean(cwd || isAbsolute(path) ? resolve(cwd, path) : path));
}

function pathName(work: Work, path: string): string {
  if (work.cwd && isAbsolute(path)) {
    const local = relative(work.cwd, path);
    if (local !== '..' && !local.startsWith('../')) path = local || '.';
  }
  return path;
}

function edited(work: Work, name: string): void {
  const at = work.files.findIndex(([path]) => path === name);
  const edits = at < 0 ? 0 : work.files.splice(at, 1)[0][1];
  work.files.unshift([name, edits + 1]);
}

function steps(work: Work, name: string, input: Row): void {
  const plan = name === 'update_plan' ? input.plan : /^(todo_?write)$/i.test(name) ? input.todos : undefined;
  if (!Array.isArray(plan)) return;
  work.steps = blocks(plan).map(item => cut(single(clean(`[${str(item.status)}] ${str(item.step ?? item.content)}`)), 500));
}

const pending = 'no result recorded yet';
const emptyCodexCall = (work: Work, text: string) => work.agent === 'Codex' && (text === 'exec' || text === 'wait');
function action(work: Work, name: string, input: Row, at: unknown, id: unknown, result: Result): void {
  steps(work, name, input);
  const path = str(input.file_path ?? input.path ?? input.filePath ?? input.notebook_path ?? input.Path ?? input.TargetFile);
  const edit = /^(write|edit|multiedit|notebookedit|strreplace|write_file|replace|(?:multi_)?replace_file_content|write_to_file|edit_file)$/i;
  const file = path && absolutePath(work, path);
  let target = file && pathName(work, file);
  const paths = file && edit.test(name) ? [file] : [];
  if (name === 'apply_patch') {
    const patch = str(input.patch ?? input.patchText ?? input.input);
    for (const match of patch.matchAll(/^\*\*\* (?:Add File|Update File|Delete File|Move to): (.+)$/gm)) {
      paths.push(absolutePath(work, match[1]));
      target ||= pathName(work, paths[0]);
    }
  }
  for (const file of paths) edited(work, file);
  const command = str(input.command ?? input.cmd ?? input.CommandLine).split(/[\r\n]/, 1)[0];
  target ||= str(input.description) || str(input.toolSummary) || command || str(input.pattern ?? input.query ?? input.url);
  const text = cut(single(clean([name, target.trim()].filter(Boolean).join(' '))), 200);
  if (result === 'done' && emptyCodexCall(work, text)) return;
  const call: Action = { id: str(id), time: local(at), text, result };
  if (work.agent === 'Codex' && paths.length) call.paths = paths;
  work.actions.push(call);
  // A pending Codex call may disappear when its output arrives. Keep the last 12 other actions until then.
  const provisional = work.agent === 'Codex' ? work.actions.filter(item => item.result === pending).length : 0;
  if (work.actions.length > 12 + Math.min(provisional, 12)) work.actions.shift();
}

function finish(work: Work, id: unknown, failed: boolean): void {
  const key = str(id);
  const index = work.actions.findLastIndex(call => call.id === key && call.result === pending);
  if (index < 0) return;
  const call = work.actions[index];
  if (call.described || (!failed && emptyCodexCall(work, call.text))) work.actions.splice(index, 1);
  else call.result = failed ? 'failed' : 'done';
}

function message(work: Work, row: Row): void {
  if (work.agent === 'Claude Code' && str(row.cwd)) {
    work.lastCwd = single(clean(str(row.cwd)));
    work.cwd ||= work.lastCwd;
  }
  const content = object(row.message).content;
  const parts = blocks(content);
  if (row.type === 'assistant') {
    said(work, spoken(content), row.timestamp);
  } else if (row.type === 'user' || row.type === 'attachment') {
    if (parts.some(part => part.type === 'tool_result')) {
      for (const part of parts) if (part.type === 'tool_result') finish(work, part.tool_use_id, part.is_error === true);
      return;
    }
    if (work.agent === 'Claude Code') claudeOrder(work, row, content);
    else if (work.agent === 'Cursor' || work.agent === 'Grok Build') {
      const raw = contentText(content);
      order(work, cursorUserText(raw) ?? raw, row.timestamp);
    } else order(work, contentText(content), row.timestamp);
    return;
  } else return;
  const noResult = ['Cursor', 'Grok Build', 'Antigravity'].includes(work.agent);
  for (const part of parts) {
    if (part.type === 'tool_use') action(work, str(part.name), object(part.input), row.timestamp, part.id, noResult ? '' : pending);
    if (part.type === 'tool_result') finish(work, part.tool_use_id, part.is_error === true);
  }
}

function argumentsOf(value: unknown): Row {
  if (typeof value !== 'string') return object(value);
  try { return object(JSON.parse(value)); }
  catch {
    const cmd = /\bcmd\s*:\s*"((?:\\.|[^"\\])*)"/.exec(value)?.[1];
    return { input: value, cmd: cmd?.replace(/\\n/g, '\n').replace(/\\"/g, '"') };
  }
}

function completed(work: Work, item: Row, at: unknown): void {
  const type = str(item.type);
  if (!['CommandExecution', 'FileChange', 'McpToolCall'].includes(type)) return;
  const command = Array.isArray(item.command) ? str(item.command[2]) : str(item.command);
  const paths = Object.keys(object(item.changes));
  const input = type === 'CommandExecution' ? { command } : type === 'FileChange' ? { path: paths[0] } : argumentsOf(item.arguments);
  const name = str(item.tool) || type;
  const key = str(item.call_id ?? item.id);
  const open = work.actions.filter(call => call.result === pending);
  const call = open.find(call => key && call.id === key)
    ?? open.find(call => command && call.text.endsWith(clean(command.split('\n')[0])))
    ?? open.findLast(call => !call.described && (call.paths || /(?:^| )exec(?:_command)?(?: |$)/.test(call.text)));
  if (call) call.described = true;
  for (const path of paths) {
    const file = absolutePath(work, path);
    if (!call?.paths?.includes(file)) edited(work, file);
  }
  const failed = item.status === 'failed' || item.is_error === true || object(item.result).isError === true
    || (typeof item.exit_code === 'number' && item.exit_code !== 0);
  action(work, name, input, at, '', failed ? 'failed' : 'done');
}

function codex(work: Work, row: Row): void {
  const data = object(row.payload);
  if (row.type === 'session_meta') {
    work.cwd = single(clean(str(data.cwd)));
    return;
  }
  if (row.type === 'event_msg' && data.type === 'item_completed') {
    completed(work, object(data.item), row.timestamp);
    return;
  }
  if (row.type !== 'response_item') return;
  if (data.type === 'message') {
    const text = spoken(data.content).trim();
    if (data.role === 'user' && !/^(?:<(?:skill|environment_context|user_instructions|hook_prompt|codex_internal_context|turn_aborted)\b|# AGENTS\.md instructions)[\s\S]*<\/\w+>$/.test(text)) order(work, text, row.timestamp);
    if (data.role === 'assistant') said(work, text, row.timestamp);
  } else if (data.type === 'function_call' || data.type === 'custom_tool_call') {
    action(work, str(data.name), argumentsOf(data.arguments ?? data.input), row.timestamp, data.call_id, pending);
  } else if (data.type === 'function_call_output' || data.type === 'custom_tool_call_output') {
    finish(work, data.call_id, data.is_error === true);
  }
}

// A timed task or a fork continues a conversation in a new file that starts with the original's messages under their
// own uuids. Such a copy of an excluded conversation is excluded too. Asked once, when a conversation is first seen.
function copyOf(path: string, size: number, originals: () => string[]): boolean {
  const wanted = new Set<string>();
  for (const { record } of rows(path, { offset: 0, size })) {
    if (typeof record.uuid === 'string') wanted.add(record.uuid);
    if (wanted.size === 50) break;
  }
  return wanted.size > 0 && originals().some(original => existsSync(original) && holdsMessage(original, wanted));
}

// A search of the bytes: reading every row of a 1 GB conversation takes many seconds.
function holdsMessage(path: string, wanted: Set<string>): boolean {
  const key = '"uuid":"';
  const length = key.length + 36;
  const buffer = Buffer.allocUnsafe(4 * 1024 * 1024);
  const fd = openSync(path, 'r');
  try {
    for (let position = 0, n; (n = readSync(fd, buffer, 0, buffer.length, position)) >= length; position += n - length + 1) {
      const chunk = buffer.subarray(0, n);
      for (let at = chunk.indexOf(key); at >= 0; at = chunk.indexOf(key, at + 1)) {
        if (wanted.has(chunk.toString('latin1', at + key.length, at + length))) return true;
      }
    }
    return false;
  } finally { closeSync(fd); }
}

// Keep byte positions even across a split UTF-8 character. Only one unfinished line spans chunks.
function* rows(path: string, work: Pick<Work, 'offset' | 'size'>): Generator<ParsedLine> {
  const fd = openSync(path, 'r');
  const buffer = Buffer.allocUnsafe(256 * 1024);
  let position = work.offset;
  let source_line = 0;
  const parts: Buffer[] = [];
  try {
    while (position < work.size) {
      const n = readSync(fd, buffer, 0, Math.min(buffer.length, work.size - position), position);
      if (!n) break;
      const chunk = buffer.subarray(0, n);
      let start = 0;
      for (let end = chunk.indexOf(10); end >= 0; end = chunk.indexOf(10, start)) {
        const tail = chunk.subarray(start, end);
        const line = parts.length ? Buffer.concat([...parts, tail]) : tail;
        parts.length = 0;
        start = end + 1;
        work.offset = position + start;
        source_line++;
        let record: unknown;
        try { record = JSON.parse(line.toString('utf8')); }
        catch { continue; }
        if (isObject(record)) yield { source_line, record };
      }
      if (start < n) parts.push(Buffer.from(chunk.subarray(start)));
      position += n;
    }
  } finally { closeSync(fd); }
}

function folder(agent: Agent, path: string, id: string, profile: string, config: Config): string {
  if (agent === 'Gemini CLI') {
    const file = join(dirname(dirname(path)), '.project_root');
    return existsSync(file) ? readFileSync(file, 'utf8').trim() : '';
  }
  if (agent === 'Grok Build') {
    const slug = basename(dirname(dirname(dirname(path))));
    const dir = join(config.grok_root, 'sessions');
    for (const entry of existsSync(dir) ? readdirSync(dir) : []) {
      const cwd = decodeURIComponent(entry);
      if (cwd.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') === slug) return cwd;
    }
  }
  if (agent !== 'Cursor' && agent !== 'Antigravity') return '';
  const file = join(profile, agent === 'Cursor' ? 'cursor' : 'gemini', 'conversations', `${id}.json`);
  if (!existsSync(file)) return '';
  const info = object(JSON.parse(readFileSync(file, 'utf8')));
  if (agent === 'Antigravity') return str(info.cwd) || str(info.project);
  return str(info.project) || (Array.isArray(info.workspace_roots) ? str(info.workspace_roots[0]) : '');
}

function readTranscript(path: string, work: Work): void {
  const first = work.offset === 0;
  const lines = rows(path, work);
  if (work.agent === 'Gemini CLI') {
    const log = Array.from(lines).filter(line => !('$rewindTo' in line.record));
    for (const line of geminiLines(path, log)) {
      message(work, line.record);
      if (work.excluded) break;
    }
    return;
  }
  for (const line of lines) {
    if (work.agent === 'Codex') {
      if (first && line.source_line === 1 && line.record.type === 'session_meta' && 'subagent' in object(object(line.record.payload).source)) work.excluded = true;
      else codex(work, line.record);
    } else if (work.agent === 'Cursor' || work.agent === 'Grok Build') {
      message(work, { ...cursorLines([line])[0].record, timestamp: line.record.timestamp });
    } else if (work.agent === 'Antigravity') message(work, geminiLines(path, [line])[0].record);
    else message(work, line.record);
    if (work.excluded) break;
  }
}

function readDatabase(db: DatabaseSync, work: Work): void {
  const parts = db.prepare('SELECT type, data, call_id FROM session_part WHERE session_id = ? AND message_id = ? ORDER BY ordinal');
  const history = db.prepare("SELECT id, type, data, time_created FROM session_message WHERE session_id = ? AND type IN ('user','assistant') ORDER BY seq");
  for (const row of history.iterate(work.id)) {
    if (row.type === 'user') order(work, str(object(JSON.parse(str(row.data))).text), row.time_created);
    else {
      const content = parts.all(work.id, row.id).flatMap(part => {
        const data = object(JSON.parse(str(part.data)));
        return opencodeBlocks({ ...data, id: data.id ?? part.call_id, type: part.type });
      });
      message(work, { type: 'assistant', timestamp: row.time_created, message: { content } });
    }
    if (work.excluded) break;
  }
}

const start = '<!-- sno-work:start (rewritten every minute while the agent works; write your own text outside these marks) -->';
const end = '<!-- sno-work:end -->';

function render(work: Work, path: string): string {
  const last = work.lastCwd && work.lastCwd !== work.cwd ? ` · Last folder: ${work.lastCwd}` : '';
  const lines = [start,
    `Written ${local(Date.now())} · Last changed ${local(work.mtime)} · ${work.agent} · ${work.id} · ${single(clean(path))} · Working folder: ${work.cwd || 'unknown'}${last}`,
    'These are recorded events. Check the files to confirm what changed.'];
  const section = (title: string, entries: string[]) => {
    if (entries.length) lines.push('', `### ${title}`, '', ...entries);
  };
  const quote = ({ time, text }: Entry) => `- ${time || 'time not in the conversation file'}\n> ` + text.replace(/\r\n?|\n/g, '\n> ');
  const orders = work.orders.map(quote);
  if (work.skipped) orders.splice(1, 0, `- ${work.skipped} orders in between are not shown.`);
  section('Orders', orders);
  section('Messages from other agent sessions', work.peers.map(quote));
  section('What the agent said last', work.messages.map(quote));
  section("The agent's own step list", work.steps.map(step => '- ' + step));
  const files = work.files.slice(0, 40).map(([path, edits]) => `- ${pathName(work, path)} (${edits} ${edits === 1 ? 'edit' : 'edits'})`);
  if (work.files.length > 40) files.push(`- ${work.files.length - 40} more files are not shown.`);
  section('Files changed', files);
  section('Last actions', work.actions.slice(-12).map(call => `- ${call.time ? call.time + ' ' : ''}${call.text}${call.result ? ' — ' + call.result : ''}`));
  return [...lines, end].join('\n');
}

function checkpoint(work: Work, file: string): void {
  const directory = (path: string) => path && statSync(path, { throwIfNoEntry: false })?.isDirectory();
  let repo = work.cwd;
  if (existsSync(file)) {
    const block = /^<!-- machine-record:start -->\r?\n(?:(?!<!-- machine-record:start -->$)[^\n]*\n)*?<!-- machine-record:end -->$/m.exec(readFileSync(file, 'utf8'))?.[0];
    const checkout = block && /^checkout: (.+)$/m.exec(block)?.[1];
    if (checkout && directory(checkout)) repo = checkout;
  }
  if (!directory(repo)) return;
  const env = { ...process.env };
  delete env.CLAUDE_SESSION_ID;
  delete env.CODEX_THREAD_ID;
  if (work.agent === 'Claude Code') env.CLAUDE_SESSION_ID = work.id;
  if (work.agent === 'Codex') env.CODEX_THREAD_ID = work.id;
  execFileSync(env.SNO_EXECUTABLE || 'sno', ['handoff-checkpoint', '--repo', repo, file],
    { env, stdio: 'pipe', timeout: 30_000, killSignal: 'SIGKILL' });
}

function writeRecord(work: Work, path: string, file: string, error: (path: string, e: unknown) => void): void {
  privateDirectory(dirname(file));
  const block = render(work, path);
  const exists = existsSync(file);
  if (!exists) {
    try { checkpoint(work, file); }
    catch (e) { error('handoff-checkpoint ' + file, e); }
  }
  const mode = exists ? statSync(file).mode & 0o777 : 0o600;
  const before = existsSync(file) ? readFileSync(file, 'utf8') : '# Progress record\n\n';
  const marks = /^<!-- sno-work:start[^\r\n]*-->\r?\n(?:(?!<!-- sno-work:start)[^\n]*\n)*?<!-- sno-work:end -->(?=\r?$)/m;
  const gap = before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
  const after = marks.test(before) ? before.replace(marks, () => block)
    : before + gap + '## Work so far, written by Sno\n' + block + '\n';
  atomicWrite(file, after);
  if (mode !== 0o600) chmodSync(file, mode);
}

interface Source {
  agent: Agent; path: string; mtime: number; size: number;
  db?: DatabaseSync; id?: string; cwd?: string;
}

function sessionId(source: Source): string | undefined {
  const { path, agent } = source;
  if (source.id) return source.id;
  if (agent === 'Antigravity') return geminiSessionId(path, []) ?? '';
  if (agent !== 'Gemini CLI' && agent !== 'Codex') return basename(path, '.jsonl');
  for (const line of rows(path, { offset: 0, size: source.size })) {
    return agent === 'Codex' ? str(object(line.record.payload).id) : geminiSessionId(path, [line]) ?? '';
  }
}

function loadWork(file: string): Work | undefined {
  if (!existsSync(file)) return undefined;
  const value: unknown = JSON.parse(readFileSync(file, 'utf8'));
  if (!isObject(value) || typeof value.id !== 'string' || typeof value.offset !== 'number'
    || typeof value.excluded !== 'boolean' || !Array.isArray(value.orders)) throw new Error('invalid work record');
  return value as unknown as Work; // Private state written by this command, with identity and cursor checked above.
}

function collect(source: Source, prior: Work | undefined, config: Config, profile: string, excluded: (id: string) => boolean,
  originals: () => string[]): Work | undefined {
  const { agent, path, mtime, size } = source;
  const id = prior?.id ?? sessionId(source);
  if (id === undefined) return; // The header has not reached its newline yet.
  if (!id || /[/\\\0\r\n]/.test(id) || id === '.' || id === '..') throw new Error('missing or invalid session id');
  const resume = prior && !source.db && agent !== 'Gemini CLI' && size >= prior.offset;
  const work: Work = resume ? prior : {
    agent, id, mtime, size, cwd: '', offset: 0, excluded: false,
    orders: [], peers: [], skipped: 0, messages: [], steps: [], files: [], actions: [],
  };
  work.mtime = mtime;
  work.size = size;
  work.excluded = excluded(id) || !prior && agent === 'Claude Code' && copyOf(path, size, originals);
  if (work.excluded) return work;
  const cwd = source.cwd || folder(agent, path, id, profile, config);
  if (cwd) work.cwd = single(clean(cwd));
  if (source.db) readDatabase(source.db, work);
  else readTranscript(path, work);
  return work;
}

function sources(config: Config, since: number, visit: (source: Source) => void, error: (path: string, e: unknown) => void): void {
  const claude = config.claude_root;
  const roots: [Agent, string, () => string[]][] = [
    ['Claude Code', claude, () => !existsSync(claude) ? [] : readdirSync(claude, { withFileTypes: true })
      .filter(dir => dir.isDirectory()).flatMap(dir => walk(join(claude, dir.name), false).filter(path => path.endsWith('.jsonl')))],
    ['Codex', config.codex_root, () => walk(config.codex_root, true).filter(path => /^rollout-.*\.jsonl$/.test(basename(path)))],
    ['Cursor', config.cursor_root, () => cursorTranscripts(config.cursor_root)],
    ['Grok Build', config.grok_root, () => cursorTranscripts(join(config.grok_root, 'agent-host', 'projects'))],
    ['Gemini CLI', config.gemini_root, () => geminiTranscripts(config.gemini_root)],
  ];
  for (const [agent, root, list] of roots) {
    let paths: string[];
    try { paths = list(); } catch (e) { error(root, e); continue; }
    for (const path of paths) {
      try {
        const { mtimeMs, size } = statSync(path);
        if (mtimeMs >= since) visit({ path, size, mtime: mtimeMs,
          agent: agent === 'Gemini CLI' && basename(path) === 'transcript_full.jsonl' ? 'Antigravity' : agent });
      } catch (e) { error(path, e); }
    }
  }
  const path = join(config.opencode_root, 'opencode.db');
  if (!existsSync(path)) return;
  try {
    const { DatabaseSync } = process.getBuiltinModule('node:sqlite');
    const db = new DatabaseSync(path, { readOnly: true });
    try {
      const changes = db.prepare(`SELECT s.id, s.directory, max(s.time_updated, coalesce(max(m.time_updated), 0)) AS changed
        FROM session_v2 s LEFT JOIN session_message m ON m.session_id = s.id
        WHERE s.parent_id IS NULL AND (s.time_updated >= ? OR m.time_updated >= ?) GROUP BY s.id`);
      for (const row of changes.iterate(since, since)) {
        visit({ agent: 'OpenCode', db, path, size: 0, id: str(row.id), cwd: str(row.directory), mtime: Number(row.changed) });
      }
    } finally { db.close(); }
  } catch (e) { error(path, e); }
}

export function keepRecords(store: string): CommandResult {
  const started = Date.now();
  const profile = process.env.SNO_PROFILE_DIR || join(homedir(), '.sno');
  const dir = join(profile, 'station', 'work-records');
  const round = join(dir, 'round.json');
  const previous = existsSync(round) ? object(JSON.parse(readFileSync(round, 'utf8'))) : {};
  const since = typeof previous.started === 'number' ? previous.started - 120_000 : started - 600_000;
  const waiting = new Set<string>(Array.isArray(previous.waiting) ? previous.waiting.filter(key => typeof key === 'string') : []);
  const next: string[] = [];
  const config = existsSync(join(store, 'config.json')) ? loadConfig(store) : defaultConfig();
  const stderr: string[] = [];
  const error = (path: string, e: unknown) => stderr.push(single(clean(`keep-records: ${path}: ${e instanceof SyntaxError ? 'invalid JSON' : String(e)}`)));
  const record = (id: string) => join(profile, 'station', 'handoff', `${id}.md`);
  let versions: string[] | undefined;
  let diaries: string[] | undefined;
  const stored = () => versions ??= walk(join(store, 'raw'), true).filter(file => /\.v\d+\.json$/.test(file));
  const header = (file: string) => object(JSON.parse(firstLine(file).replace(/,"records":\[$/, '}')));
  const excluded = (id: string) => {
    const prefix = encodeURIComponent(id) + '.v';
    return stored().some(file => basename(file).startsWith(prefix) && header(file).excluded === true);
  };
  const originals = () => diaries ??= stored().map(header)
    .filter(trace => trace.excluded === true && trace.agent_id === 'claude-code').map(trace => str(trace.source_path));
  sources(config, since, source => {
    const { agent, path, size, mtime } = source;
    const name = source.id || (agent === 'Antigravity' ? geminiSessionId(path, []) ?? '' : basename(path, '.jsonl'));
    const key = `${agent}-${encodeURIComponent(name)}.json`;
    try {
      const file = join(dir, key);
      const prior = loadWork(file);
      if (prior && (prior.excluded || (prior.mtime === mtime && prior.size === size))) return;
      waiting.delete(key);
      const work = collect(source, prior, config, profile, excluded, originals);
      if (!work) return;
      // A new file holds settings before its first messages. Saving it now would end the search for a copy.
      if (!prior && !work.excluded && !work.orders.length) return;
      if (!work.excluded && work.orders.length) {
        writeRecord(work, path, record(work.id), error);
        next.push(key);
      }
      atomicWrite(file, JSON.stringify(work));
    } catch (e) { error(source.id || path, e); }
  }, error);
  for (const key of waiting) {
    try {
      const work = loadWork(join(dir, key));
      if (work) checkpoint(work, record(work.id));
    } catch (e) { error(key, e); }
  }
  atomicWrite(round, JSON.stringify({ started, waiting: next }));
  return { code: 0, lines: [], stderr };
}
