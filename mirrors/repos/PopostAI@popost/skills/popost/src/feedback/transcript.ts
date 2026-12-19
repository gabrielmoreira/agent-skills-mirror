/**
 * The agent's trajectory for a problem report: the transcript the host agent keeps of the session the CLI runs in.
 *
 * - Claude Code sets `CLAUDE_CODE_SESSION_ID` in the shells it runs and keeps the session as
 *   `<CLAUDE_CONFIG_DIR or ~/.claude>/projects/<the session's start folder, encoded>/<session id>.jsonl`. Every project
 *   folder is searched, since the shell's working folder may not be the one the session started in.
 * - Codex sets `CODEX_THREAD_ID` and keeps a thread as `<CODEX_HOME or ~/.codex>/sessions/YYYY/MM/DD/rollout-<time>-<thread
 *   id>.jsonl`, later moved to `archived_sessions/`. This layout is Codex's documented rollout layout; it could not be checked
 *   against a real Codex install when this was written, so a miss says where it looked and `--transcript FILE` names it.
 * - Any other agent: recognized by the variables `install/agents.ts` knows, without a transcript; `--transcript FILE` names one.
 *
 * Only the end of a long transcript goes: the last 40 MB after cleaning, cut at a line (`truncated`).
 */
import { AGENTS, agentLabel } from '../install/agents';
import { msg } from '../i18n';
import type { Runtime } from '../runtime';
import { cleanJsonl, type Cleaner } from './clean';
import { extractRequest } from './request';

export const TRANSCRIPT_MAX_BYTES = 40 * 1024 * 1024;
/** More than this is not read at all: only its end, so a huge file cannot exhaust memory. */
export const TRANSCRIPT_READ_MAX_BYTES = 256 * 1024 * 1024;
const SESSION_ID = /^[A-Za-z0-9_-]{1,200}$/;
/** How many day folders of Codex sessions are looked through, newest first. */
const CODEX_DAYS_SEARCHED = 400;

export type TranscriptStatus = 'found' | 'missing' | 'skipped';
export type TranscriptFormat = 'claude-code-jsonl' | 'codex-jsonl' | 'jsonl' | 'text';

export interface AgentInfo {
  readonly id: string;
  readonly label: string;
  readonly sessionId?: string;
}

export interface TranscriptPart {
  readonly status: TranscriptStatus;
  readonly path?: string;
  readonly format?: TranscriptFormat;
  readonly text?: string;
  readonly lines: number;
  readonly bytes: number;
  readonly truncated: boolean;
  /** Why there is none, for the user. */
  readonly reason?: string;
  /** The user's first words in the session (request.ts), from the start of the transcript even when only its end goes. */
  readonly request?: string;
  /**
   * Where it came from: `session`, the transcript popost found for this Agent session; `named`, a file --transcript
   * named where popost found none; `other`, a file --transcript named in place of the session's (--other-transcript).
   */
  readonly source?: 'session' | 'named' | 'other';
}

export class FeedbackError extends Error {
  override name = 'FeedbackError';
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

const envValue = (rt: Runtime, name: string): string | undefined => {
  const value = rt.env[name]?.trim();
  return value ? value : undefined;
};

/** The agent this command runs in, and its session: --session first, then what the agent sets. */
export const detectAgent = (rt: Runtime, session?: string): AgentInfo => {
  const given = session?.trim();
  if (given !== undefined && !SESSION_ID.test(given))
    throw new FeedbackError('BAD_SESSION', msg('--session is a session id: letters, digits, - and _ only, at most 200', '--session 是会话 id：只含字母、数字、- 和 _，最多 200 个字符'));
  const claude = envValue(rt, 'CLAUDE_CODE_SESSION_ID');
  const codex = envValue(rt, 'CODEX_THREAD_ID');
  const known = (id: string, sid?: string): AgentInfo => ({ id, label: agentLabel(id), ...((given ?? sid) ? { sessionId: given ?? sid } : {}) });
  if (claude || envValue(rt, 'CLAUDECODE')) return known('claude-code', claude);
  if (codex) return known('codex', codex);
  const other = AGENTS.find((agent) => agent.env?.some((name) => envValue(rt, name)));
  return other ? known(other.id) : { id: 'unknown', label: 'unknown', ...(given ? { sessionId: given } : {}) };
};

const isFileAt = async (rt: Runtime, path: string): Promise<boolean> => (await rt.fs.stat(path))?.isFile ?? false;
const listDir = async (rt: Runtime, dir: string): Promise<string[]> => rt.fs.readdir(dir).catch(() => []);
const moved = (rt: Runtime, name: string, home: string, dir: string): string => {
  const value = envValue(rt, name);
  return value ? rt.path.resolve(rt.cwd, value) : rt.path.join(home, dir);
};

const findClaudeCode = async (rt: Runtime, home: string, sid: string): Promise<string | undefined> => {
  const projects = rt.path.join(moved(rt, 'CLAUDE_CONFIG_DIR', home, '.claude'), 'projects');
  for (const folder of await listDir(rt, projects)) {
    const file = rt.path.join(projects, folder, `${sid}.jsonl`);
    if (await isFileAt(rt, file)) return file;
  }
  return undefined;
};

const newestFirst = async (rt: Runtime, dir: string, pattern: RegExp): Promise<string[]> =>
  (await listDir(rt, dir)).filter((name) => pattern.test(name)).sort().reverse();

const codexRollout = async (rt: Runtime, dir: string, sid: string): Promise<string | undefined> => {
  const name = (await listDir(rt, dir)).find((entry) => entry.startsWith('rollout-') && entry.endsWith(`-${sid}.jsonl`));
  return name ? rt.path.join(dir, name) : undefined;
};

const findCodex = async (rt: Runtime, home: string, sid: string): Promise<string | undefined> => {
  const base = moved(rt, 'CODEX_HOME', home, '.codex');
  const sessions = rt.path.join(base, 'sessions');
  let days = 0;
  for (const year of await newestFirst(rt, sessions, /^\d{4}$/))
    for (const month of await newestFirst(rt, rt.path.join(sessions, year), /^\d{2}$/))
      for (const day of await newestFirst(rt, rt.path.join(sessions, year, month), /^\d{2}$/)) {
        if (++days > CODEX_DAYS_SEARCHED) return codexRollout(rt, rt.path.join(base, 'archived_sessions'), sid);
        const found = await codexRollout(rt, rt.path.join(sessions, year, month, day), sid);
        if (found) return found;
      }
  return codexRollout(rt, rt.path.join(base, 'archived_sessions'), sid);
};

/** Where the agent's transcript is, or why it was not found. */
const locate = async (rt: Runtime, agent: AgentInfo): Promise<{ path?: string; format?: TranscriptFormat; reason?: string }> => {
  if (agent.id !== 'claude-code' && agent.id !== 'codex')
    return { reason: msg(`popost does not know where ${agent.label === 'unknown' ? 'this agent' : agent.label} keeps its transcript; name the file with --transcript FILE`, `popost 不知道 ${agent.label === 'unknown' ? '这个 Agent' : agent.label} 把会话记录存在哪里；请用 --transcript FILE 指定文件`) };
  if (!agent.sessionId) return { reason: msg(`${agent.label} did not say which session this is; pass --session ID or --transcript FILE`, `${agent.label} 没有给出当前会话 id；请传 --session ID 或 --transcript FILE`) };
  if (!rt.homeDir) return { reason: msg('this host has no home folder to look in; pass --transcript FILE', '当前环境没有可查找的用户主目录；请传 --transcript FILE') };
  const claude = agent.id === 'claude-code';
  const path = claude ? await findClaudeCode(rt, rt.homeDir, agent.sessionId) : await findCodex(rt, rt.homeDir, agent.sessionId);
  if (path) return { path, format: claude ? 'claude-code-jsonl' : 'codex-jsonl' };
  const where = claude ? '~/.claude/projects/*/' : '~/.codex/sessions/YYYY/MM/DD/, ~/.codex/archived_sessions/';
  return { reason: msg(`no transcript of session ${agent.sessionId} was found in ${where}; pass --transcript FILE`, `在 ${where} 下没有找到会话 ${agent.sessionId} 的记录；请传 --transcript FILE`) };
};

/** The end of the file: at most `max` bytes, from the first whole line. */
const tail = (data: Uint8Array, max: number): { data: Uint8Array; cut: boolean } => {
  if (data.length <= max) return { data, cut: false };
  const start = data.length - max;
  const newline = data.indexOf(0x0a, start);
  return { data: data.subarray(newline < 0 ? start : newline + 1), cut: true };
};

const missing = (reason: string): TranscriptPart => ({ status: 'missing', reason, lines: 0, bytes: 0, truncated: false });

/**
 * The cleaned transcript. `file`: --transcript (resolved from the working folder); `skip`: --no-transcript. A named file
 * that cannot be read is an error; an agent's transcript that is not found is `missing` with the reason.
 */
export const readTranscript = async (rt: Runtime, agent: AgentInfo, cleaner: Cleaner, options: { file?: string; skip?: boolean; other?: boolean }): Promise<TranscriptPart> => {
  if (options.skip) return { status: 'skipped', lines: 0, bytes: 0, truncated: false };
  let found: { path?: string; format?: TranscriptFormat; reason?: string };
  let source: TranscriptPart['source'] = 'session';
  if (options.file !== undefined) {
    const path = rt.path.resolve(rt.cwd, options.file);
    if (!(await isFileAt(rt, path))) throw new FeedbackError('TRANSCRIPT_NOT_FOUND', msg(`--transcript: ${options.file} is not a file`, `--transcript：${options.file} 不是文件`));
    source = await namedSource(rt, agent, path, options.other === true);
    found = { path, format: path.endsWith('.jsonl') ? 'jsonl' : 'text' };
  } else found = await locate(rt, agent);
  if (!found.path) return missing(found.reason ?? '');
  const raw = tail(await rt.fs.readFile(found.path), TRANSCRIPT_READ_MAX_BYTES);
  const decoded = new TextDecoder('utf-8', { fatal: false }).decode(raw.data);
  const cleaned = found.format === 'text' ? { text: cleaner.text(decoded), lines: decoded.split('\n').length } : cleanJsonl(cleaner, decoded);
  const bytes = new TextEncoder().encode(cleaned.text);
  const kept = tail(bytes, TRANSCRIPT_MAX_BYTES);
  const text = kept.cut ? new TextDecoder().decode(kept.data) : cleaned.text;
  const lines = kept.cut ? text.split('\n').filter((line) => line.trim() !== '').length : cleaned.lines;
  const format = found.format ?? 'jsonl';
  const request = extractRequest(cleaned.text, format);
  return { status: 'found', path: found.path, format, text, lines, bytes: kept.data.length, truncated: raw.cut || kept.cut, ...(request ? { request } : {}), source };
};

/**
 * What a file --transcript names is. Where popost finds this session's own transcript, a report carries that one:
 * another file (a summary, an excerpt, a log the agent wrote) is refused unless --other-transcript says the user asked
 * to send that file instead.
 */
const namedSource = async (rt: Runtime, agent: AgentInfo, path: string, other: boolean): Promise<'named' | 'other'> => {
  const own = await locate(rt, agent);
  if (!own.path || (await sameFile(rt, own.path, path))) return 'named';
  if (other) return 'other';
  throw new FeedbackError(
    'NOT_THIS_SESSION',
    msg(
      `--transcript names ${path}, but this Agent session's own transcript is ${own.path}. A report carries the session as it is, with secrets and pictures removed; never a summary, an excerpt or a file you wrote. Leave out --transcript. When the session covered several tasks, send it once and say in --message which task the report is about. Only when the user asked to send that other file, add --other-transcript.`,
      `--transcript 指定的是 ${path}，但当前 Agent 会话自己的记录是 ${own.path}。反馈报告发送的是会话原样（已去除密钥和图片），不能用摘要、节选或你自己写的文件代替。请去掉 --transcript。一个会话做了多个任务时，整个会话发一次，并在 --message 里说明是哪个任务。只有用户明确要求发送那个文件时，才加 --other-transcript。`,
    ),
  );
};

const sameFile = async (rt: Runtime, a: string, b: string): Promise<boolean> => {
  const real = rt.fs.realpath?.bind(rt.fs);
  if (real)
    try {
      return (await real(a)) === (await real(b));
    } catch {
      // compared by name below
    }
  return rt.path.resolve(a) === rt.path.resolve(b);
};
