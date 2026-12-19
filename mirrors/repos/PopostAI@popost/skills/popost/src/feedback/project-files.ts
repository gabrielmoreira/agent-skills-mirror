/**
 * The project part of a problem report: every file of the project is listed (path and size), and the text of its small
 * text files goes along, cleaned like the transcript (clean.ts). Media is listed, never sent. Never sent or listed:
 * dependency, version-control, build and cache folders, folders named `secrets` / `.secrets`; never sent: `.env*` files
 * and anything named like credentials or secrets.
 */
import { compareCodePoints } from '../core/pyjson';
import type { Runtime } from '../runtime';
import type { Cleaner } from './clean';

export const MAX_DEPTH = 6;
export const MAX_LISTED = 2000;
export const DOCUMENT_MAX_BYTES = 512 * 1024;
export const DOCUMENTS_MAX_BYTES = 5 * 1024 * 1024;
const TEXT_EXTENSIONS = new Set(['.json', '.md', '.txt', '.html', '.css', '.log', '.yaml', '.yml']);
const SKIPPED_DIRS = new Set(['node_modules', '.git', '.hg', '.svn', 'dist', '.cache', 'cache', '.next', '.turbo', '__pycache__', '.venv', 'venv', 'secrets', '.secrets']);
const PRIVATE_NAME = /^\.env|^\.npmrc$|^\.netrc$|(^|[._-])(credentials?|secrets?)([._-]|$)/i;

export interface ListedFile {
  readonly path: string;
  readonly bytes: number;
}

export interface ProjectFiles {
  /** Every file found, POSIX paths relative to the project. */
  readonly files: readonly ListedFile[];
  /** The text that goes, by relative path. */
  readonly documents: Readonly<Record<string, string>>;
  /** More files than MAX_LISTED: the list stops there. */
  readonly listTruncated: boolean;
}

const extensionOf = (name: string): string => {
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(dot).toLowerCase() : '';
};

/** Files under `root`, shallow ones first, then by path; at most MAX_LISTED + 1 (to know the list was cut). */
const listFiles = async (rt: Runtime, root: string): Promise<ListedFile[]> => {
  const found: ListedFile[] = [];
  let level: string[] = [''];
  for (let depth = 0; depth <= MAX_DEPTH && level.length && found.length <= MAX_LISTED; depth++) {
    const next: string[] = [];
    for (const rel of level) {
      const names = await rt.fs.readdir(rel ? rt.path.join(root, ...rel.split('/')) : root).catch(() => [] as string[]);
      for (const name of [...names].sort(compareCodePoints)) {
        const path = rel ? `${rel}/${name}` : name;
        const stat = await rt.fs.stat(rt.path.join(root, ...path.split('/')));
        if (stat?.isDirectory && !SKIPPED_DIRS.has(name.toLowerCase())) next.push(path);
        else if (stat?.isFile) found.push({ path, bytes: stat.size });
        if (found.length > MAX_LISTED) return found;
      }
    }
    level = next;
  }
  return found;
};

const isDocument = (file: ListedFile): boolean => {
  const name = file.path.split('/').pop() ?? '';
  return TEXT_EXTENSIONS.has(extensionOf(name)) && file.bytes <= DOCUMENT_MAX_BYTES && !PRIVATE_NAME.test(name);
};

export const collectProjectFiles = async (rt: Runtime, root: string, cleaner: Cleaner): Promise<ProjectFiles> => {
  const listed = await listFiles(rt, root);
  const files = listed.slice(0, MAX_LISTED);
  const documents: Record<string, string> = {};
  let total = 0;
  for (const file of files.filter(isDocument)) {
    if (total + file.bytes > DOCUMENTS_MAX_BYTES) continue;
    const text = await rt.fs.readText(rt.path.join(root, ...file.path.split('/'))).catch(() => undefined);
    if (text === undefined) continue;
    documents[file.path] = cleaner.text(text);
    total += file.bytes;
  }
  return { files, documents, listTruncated: listed.length > MAX_LISTED };
};
