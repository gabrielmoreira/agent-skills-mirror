/**
 * A problem report as it leaves the machine: one UTF-8 JSON document, gzip-compressed (`popost-feedback/1`). The
 * platform stores it as it is and does not read it; the team downloads it. Built the same way for the dry run and the
 * upload, so the dry run's counts and size are those of what is sent.
 *
 * ```
 * { format, createdAt, message, request?, client: { version, platform, arch?, node?, lang },
 *   agent: { id, sessionId?, transcriptPath? }, task: { dir?, id?, title?, kind? },
 *   project: { files: [{ path, bytes }], documents: { <path>: <text> } },
 *   transcript: { status, format?, text?, lines, bytes, truncated, omittedImages, source? }, redactions,
 *   media: [{ role, from, path, name, contentType, bytes, sha256 }] }
 * ```
 *
 * `request` is the user's first words in the session (request.ts); `media` lists the pictures the user gave and the
 * video the task produced (media.ts), which go as files of their own next to the bundle, never inside it.
 */
import { gzipSync } from 'fflate';
import { sha256 } from '../core/util';
import { currentLang, msg } from '../i18n';
import { enclosingProject, projectTask, type ProjectTask } from '../providers/task';
import type { Runtime } from '../runtime';
import { VERSION } from '../version';
import { createCleaner, environmentSecrets, type CleanStats } from './clean';
import { collectMedia, type ProjectMedia } from './media';
import { collectProjectFiles, type ProjectFiles } from './project-files';
import { detectAgent, FeedbackError, readTranscript, type AgentInfo, type TranscriptPart } from './transcript';

export const FORMAT = 'popost-feedback/1';
export const MESSAGE_MAX_CHARS = 4000;
/** The most the platform takes, compressed. */
export const MAX_BUNDLE_BYTES = 25 * 1024 * 1024;

export interface FeedbackOptions {
  readonly message: string;
  readonly dir?: string;
  readonly transcript?: string;
  readonly noTranscript?: boolean;
  /** The file --transcript names is sent in place of this session's own transcript, because the user asked for it. */
  readonly otherTranscript?: boolean;
  /** The app the Agent says it runs in. */
  readonly agent?: string;
  readonly session?: string;
  /** Send no pictures and no video. */
  readonly noMedia?: boolean;
}

export interface BuiltFeedback {
  readonly message: string;
  readonly agent: AgentInfo;
  readonly transcript: TranscriptPart & { readonly omittedImages: number };
  readonly projectDir?: string;
  readonly task?: ProjectTask;
  readonly project?: ProjectFiles;
  /** undefined with --no-media or without a project */
  readonly media?: ProjectMedia;
  readonly stats: CleanStats;
  readonly gzip: Uint8Array;
  readonly sha256: string;
}

/** A path under the home folder as `~/…`. */
export const tildify = (rt: Runtime, path: string): string => {
  const home = rt.homeDir?.replace(/[\\/]+$/, '');
  return home && home.length > 1 && (path === home || path.startsWith(home + rt.path.sep)) ? '~' + path.slice(home.length) : path;
};

const projectDirOf = async (rt: Runtime, dir: string | undefined): Promise<string | undefined> => {
  if (dir === undefined) return enclosingProject(rt, '.');
  const root = rt.path.resolve(rt.cwd, dir);
  if (!(await rt.fs.stat(root))?.isDirectory) throw new FeedbackError('NOT_A_DIRECTORY', msg(`--dir: ${dir} is not a folder`, `--dir：${dir} 不是文件夹`));
  return root;
};

const cleanMessage = (raw: string, clean: (text: string) => string): string => {
  const message = raw.trim();
  if (!message)
    throw new FeedbackError('EMPTY_MESSAGE', msg('--message is empty: say in the user\'s words what went wrong', '--message 为空：请用用户自己的话写明出了什么问题'));
  if ([...message].length > MESSAGE_MAX_CHARS)
    throw new FeedbackError('MESSAGE_TOO_LONG', msg(`--message is longer than ${MESSAGE_MAX_CHARS} characters; shorten it`, `--message 超过 ${MESSAGE_MAX_CHARS} 个字符，请缩短`));
  return clean(message);
};

/** Where a media file is, as the user would name it: inside the project relative to it, else with home as `~`. */
export const mediaPath = (rt: Runtime, projectDir: string | undefined, file: string): string => {
  const rel = projectDir ? rt.path.relative(projectDir, file) : '';
  return rel && !rel.startsWith('..') && !rt.path.isAbsolute(rel) ? rel.split(rt.path.sep).join('/') : tildify(rt, file);
};

const mediaList = (rt: Runtime, built: Omit<BuiltFeedback, 'gzip' | 'sha256'>) =>
  (built.media?.files ?? []).map((f) => ({ role: f.role, from: f.from, path: mediaPath(rt, built.projectDir, f.file), name: f.name, contentType: f.contentType, bytes: f.bytes, sha256: f.sha256 }));

const documentOf = (rt: Runtime, built: Omit<BuiltFeedback, 'gzip' | 'sha256'>, createdAt: string) => ({
  format: FORMAT,
  createdAt,
  message: built.message,
  ...(built.transcript.request ? { request: built.transcript.request } : {}),
  client: { version: VERSION, platform: rt.platform ?? 'unknown', ...(rt.arch ? { arch: rt.arch } : {}), ...(rt.nodeVersion ? { node: rt.nodeVersion } : {}), lang: currentLang() },
  agent: { id: built.agent.id, ...(built.agent.sessionId ? { sessionId: built.agent.sessionId } : {}), ...(built.transcript.path ? { transcriptPath: tildify(rt, built.transcript.path) } : {}) },
  task: {
    ...(built.projectDir ? { dir: tildify(rt, built.projectDir) } : {}),
    ...(built.task?.id ? { id: built.task.id } : {}),
    ...(built.task?.title ? { title: built.task.title } : {}),
    ...(built.task ? { kind: built.task.kind } : {}),
  },
  project: { files: built.project?.files ?? [], documents: built.project?.documents ?? {} },
  transcript: {
    status: built.transcript.status,
    ...(built.transcript.format ? { format: built.transcript.format } : {}),
    ...(built.transcript.text !== undefined ? { text: built.transcript.text } : {}),
    lines: built.transcript.lines,
    bytes: built.transcript.bytes,
    truncated: built.transcript.truncated,
    omittedImages: built.transcript.omittedImages,
    ...(built.transcript.source ? { source: built.transcript.source } : {}),
  },
  redactions: built.stats.redactions,
  media: mediaList(rt, built),
});

/** Everything that would be sent, cleaned and compressed. Reads only local files; sends nothing. */
export const buildFeedback = async (rt: Runtime, options: FeedbackOptions): Promise<BuiltFeedback> => {
  const cleaner = createCleaner({ homeDir: rt.homeDir, secrets: environmentSecrets(rt.env) });
  const message = cleanMessage(options.message, cleaner.text);
  const agent = await detectAgent(rt, options);
  const before = cleaner.stats.omittedImages;
  const transcript = await readTranscript(rt, agent, cleaner, { file: options.transcript, skip: options.noTranscript, other: options.otherTranscript });
  const transcriptImages = cleaner.stats.omittedImages - before;
  const projectDir = await projectDirOf(rt, options.dir);
  const task = projectDir ? await projectTask(rt, { dir: projectDir, kind: 'found' }, false).catch(() => undefined) : undefined;
  const project = projectDir ? await collectProjectFiles(rt, projectDir, cleaner) : undefined;
  const media = projectDir && !options.noMedia ? await collectMedia(rt, projectDir) : undefined;
  const parts = { message, agent, transcript: { ...transcript, omittedImages: transcriptImages }, projectDir, task, project, media, stats: { ...cleaner.stats } };
  const json = JSON.stringify(documentOf(rt, parts, rt.now().toISOString()));
  const gzip = gzipSync(new TextEncoder().encode(json), { level: 6, mtime: 0 });
  return { ...parts, gzip, sha256: sha256(gzip) };
};
