/**
 * The apps that say nothing about themselves to the shells they run (no variable `install/agents.ts` could look for),
 * and the transcript each keeps of a session (layouts checked 2026-12):
 *
 * - WorkBuddy: `~/.workbuddy/projects/<the session's folder, encoded>/<session id>.jsonl`; it makes a working folder
 *   `WorkBuddy/<date and time>` for a task.
 * - Doubao Work: `~/.doubao/agent_mode/workspace/.sessions/<chat id>/agents/<agent id>/system/trajectory.jsonl`; a chat
 *   works in `~/Doubao/chats/<chat id>/work/…`. On Windows that folder is named by day, so it only tells the app.
 * - Antigravity: `~/.gemini/antigravity/brain/<session id>/.system_generated/logs/transcript.jsonl`.
 *
 * A report must never carry another session of the user's, so a session counts only when it is certain:
 *
 * 1. `--session ID` names it;
 * 2. the working folder carries its id (Doubao Work's chat id), and its transcript was written in the last hour;
 * 3. its transcript holds this very `popost feedback` call: these apps write a command down before they run it. Only
 *    files written in the last hour are looked at, and exactly one of them must hold the call with this message.
 *
 * Anything less names the app at most, never a transcript. The files are read on the user's machine only.
 */
import { msg } from '../i18n';
import type { Runtime } from '../runtime';
import type { TranscriptFormat } from './transcript';

export interface HostTranscript {
  readonly path: string;
  readonly format: TranscriptFormat;
}

export interface HostSession {
  readonly id: string;
  readonly sessionId: string;
  readonly transcript: HostTranscript;
}

interface HostApp {
  readonly id: string;
  readonly format: TranscriptFormat;
  /** Path segments below the home folder; `*` is any one name. */
  readonly transcripts: readonly string[];
  /** Which segment is the session's id. */
  readonly idAt: number;
  /** The folder it keeps transcripts in. */
  readonly keeps: RegExp;
  /** A working folder only this app makes; its first group, when there is one, is the session id. */
  readonly works?: RegExp;
}

const APPS: readonly HostApp[] = [
  {
    id: 'workbuddy',
    format: 'workbuddy-jsonl',
    transcripts: ['.workbuddy', 'projects', '*', '*.jsonl'],
    idAt: 3,
    keeps: /\/\.workbuddy\/projects\//i,
    works: /\/workbuddy\/\d{4}-\d{2}-\d{2}-\d{2}-\d{2}-\d{2}(?:\/|$)/i,
  },
  {
    id: 'doubao',
    format: 'chat-jsonl',
    transcripts: ['.doubao', 'agent_mode', 'workspace', '.sessions', '*', 'agents', '*', 'system', 'trajectory.jsonl'],
    idAt: 4,
    keeps: /\/\.doubao\/agent_mode\//i,
    works: /\/doubao\/chats\/([^/]+)(?:\/|$)/i,
  },
  {
    id: 'antigravity',
    format: 'antigravity-jsonl',
    transcripts: ['.gemini', 'antigravity', 'brain', '*', '.system_generated', 'logs', 'transcript.jsonl'],
    idAt: 3,
    keeps: /\/\.gemini\/antigravity\/brain\//i,
  },
];

const RECENT_MS = 3_600_000;
/** Newest first, per app. */
const FILES_READ = 8;
const FILE_MAX_BYTES = 256 * 1024 * 1024;
const TAIL_BYTES = 1024 * 1024;
/** The call is the last thing a transcript holds; a few lines may follow it. */
const TAIL_LINES = 40;

interface Candidate extends HostSession {
  readonly mtimeMs: number;
  readonly size: number;
}

const slashes = (path: string): string => path.replace(/\\/g, '/');

/** The app a file or folder belongs to, and the session id a working folder carries. */
export const hostOfPath = (path: string): { id: string; sessionId?: string } | undefined => {
  const plain = slashes(path);
  for (const { id, keeps, works } of APPS) {
    const match = works?.exec(plain);
    if (match || keeps.test(plain)) return { id, ...(match?.[1] ? { sessionId: match[1] } : {}) };
  }
  return undefined;
};

/** The format of a file in an app's transcript folder. */
export const formatOfPath = (path: string): TranscriptFormat | undefined => APPS.find((app) => app.keeps.test(slashes(path)))?.format;

/** Where an app keeps its transcripts, to tell the user where popost looked. */
export const transcriptsFolder = (id: string): string | undefined => {
  const app = APPS.find((known) => known.id === id);
  return app && `~/${app.transcripts.join('/')}`;
};

/** The name of an app that `popost install` does not know. */
export const hostLabel = (id: string): string | undefined => (id === 'doubao' ? msg('Doubao Work', '豆包工作') : undefined);

const listDir = async (rt: Runtime, dir: string): Promise<string[]> => rt.fs.readdir(dir).catch(() => []);

/** The files a pattern names; `fixed` puts a known name in place of the segment at that position. */
const expand = async (rt: Runtime, base: string, app: HostApp, fixed?: string): Promise<string[][]> => {
  let found: string[][] = [[]];
  for (const [index, segment] of app.transcripts.entries()) {
    const suffix = segment.startsWith('*') ? segment.slice(1) : undefined;
    if (suffix === undefined) found = found.map((names) => [...names, segment]);
    else if (fixed !== undefined && index === app.idAt) found = found.map((names) => [...names, fixed + suffix]);
    else {
      const next: string[][] = [];
      for (const names of found)
        for (const name of await listDir(rt, rt.path.join(base, ...names))) if (name.endsWith(suffix)) next.push([...names, name]);
      found = next;
    }
  }
  return found;
};

const candidatesOf = async (rt: Runtime, home: string, app: HostApp, sessionId?: string): Promise<Candidate[]> => {
  const found: Candidate[] = [];
  for (const names of await expand(rt, home, app, sessionId)) {
    const path = rt.path.join(home, ...names);
    const stat = await rt.fs.stat(path).catch(() => null);
    if (!stat?.isFile) continue;
    found.push({ id: app.id, sessionId: (names[app.idAt] ?? '').replace(/\.jsonl$/, ''), transcript: { path, format: app.format }, mtimeMs: stat.mtimeMs, size: stat.size });
  }
  return found.sort((a, b) => b.mtimeMs - a.mtimeMs);
};

/** Letters and digits only: a message reads the same through a shell's quotes and any depth of JSON escapes. */
const letters = (text: string): string =>
  text
    .replace(/\\+[nrt]/g, ' ')
    .replace(/[^\p{L}\p{N}]+/gu, '')
    .toLowerCase();

/** From this many letters on, a message is its own proof wherever it stands in the call (`M='…'; popost feedback --message "$M"`). */
const DISTINCT_LETTERS = 16;

/** Whether the end of a transcript holds this call: `popost feedback` with this message. */
const holdsThisCall = async (rt: Runtime, candidate: Candidate, message: string): Promise<boolean> => {
  const data = await rt.fs.readFile(candidate.transcript.path).catch(() => new Uint8Array());
  const text = new TextDecoder().decode(data.subarray(Math.max(0, data.length - TAIL_BYTES)));
  const words = letters(JSON.stringify(message));
  const call = words.length >= DISTINCT_LETTERS ? words : `message${words}`;
  return text
    .trimEnd()
    .split('\n')
    .slice(-TAIL_LINES)
    .some((line) => /\bfeedback\b[\s\S]*--message\b/.test(line) && letters(line).includes(call));
};

export interface HostQuery {
  /** The report's message as it was given. */
  readonly message: string;
  /** Folders to tell the app by: the working folder, the project. */
  readonly folders: readonly string[];
  /** Only this app (`--agent`). */
  readonly app?: string;
  /** `--session`. */
  readonly session?: string;
}

const strip = ({ id, sessionId, transcript }: Candidate): HostSession => ({ id, sessionId, transcript });

const namedSession = async (rt: Runtime, home: string, apps: readonly HostApp[], sessionId: string, since = 0): Promise<HostSession | undefined> => {
  for (const app of apps) {
    const [newest] = await candidatesOf(rt, home, app, sessionId);
    if (newest && newest.mtimeMs >= since) return strip(newest);
  }
  return undefined;
};

/** The one session this command certainly runs in; undefined when none, or more than one, can be told. */
export const findHostSession = async (rt: Runtime, query: HostQuery): Promise<HostSession | undefined> => {
  const home = rt.homeDir;
  if (!home) return undefined;
  const apps = APPS.filter((app) => query.app === undefined || app.id === query.app);
  if (query.session !== undefined) return namedSession(rt, home, apps, query.session);
  const since = rt.now().getTime() - RECENT_MS;
  for (const folder of query.folders) {
    const host = hostOfPath(folder);
    const app = apps.find((known) => known.id === host?.id);
    const session = app && host?.sessionId ? await namedSession(rt, home, [app], host.sessionId, since) : undefined;
    if (session) return session;
  }
  const holding: Candidate[] = [];
  for (const app of apps) {
    const recent = (await candidatesOf(rt, home, app)).filter((c) => c.mtimeMs >= since && c.size <= FILE_MAX_BYTES);
    for (const candidate of recent.slice(0, FILES_READ)) if (await holdsThisCall(rt, candidate, query.message)) holding.push(candidate);
  }
  const [only] = holding;
  return only && holding.length === 1 ? strip(only) : undefined;
};
