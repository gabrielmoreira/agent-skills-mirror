/**
 * Where `popost install` put the Skill: `<popost home>/installs.json`, a small list of skills directories. Every
 * install adds its targets, so `popost install --existing` (and `popost update`, which runs it) can refresh a copy that
 * was installed with `--dir`, which no table of agents could find. An entry whose directory no longer holds the Skill is
 * dropped. A copy installed with `--dir` by a version that kept no list is not in it and cannot be found.
 *
 * Nothing here can fail an install: a home that cannot be written keeps no list.
 */
import { credentialsDir } from '../credentials';
import type { Runtime } from '../runtime';
import { SKILL_DIR_NAME } from './skill-install';

export const INSTALLS_FILE = 'installs.json';

export interface InstallRecord {
  /** The skills directory; the Skill is in `<skillsDir>/popost`. */
  readonly skillsDir: string;
  /** The agent the copy was installed for (`custom` for a directory given with --dir, `shared` for the shared one). */
  readonly agent: string;
  readonly at: string;
}

const recordFile = (rt: Runtime): string | undefined => {
  const home = credentialsDir(rt);
  return home === undefined ? undefined : rt.path.join(home, INSTALLS_FILE);
};

/** True when `<skillsDir>/popost` holds a Skill. */
export const hasSkill = async (rt: Runtime, skillsDir: string): Promise<boolean> => {
  try {
    return (await rt.fs.stat(rt.path.join(skillsDir, SKILL_DIR_NAME, 'SKILL.md')))?.isFile === true;
  } catch {
    return false;
  }
};

/** The recorded installs, as written; empty when there is no list or it cannot be read. */
export const readInstalls = async (rt: Runtime): Promise<InstallRecord[]> => {
  const file = recordFile(rt);
  if (file === undefined) return [];
  try {
    if (!(await rt.fs.stat(file))) return [];
    const data = JSON.parse(await rt.fs.readText(file)) as { installs?: unknown };
    if (!Array.isArray(data?.installs)) return [];
    return data.installs.filter(
      (entry): entry is InstallRecord =>
        typeof entry === 'object' && entry !== null && typeof (entry as InstallRecord).skillsDir === 'string' && rt.path.isAbsolute((entry as InstallRecord).skillsDir) && typeof (entry as InstallRecord).agent === 'string',
    );
  } catch {
    return [];
  }
};

/** Adds the targets of an install to the list and drops the entries whose directory no longer holds the Skill. */
export const rememberInstalls = async (rt: Runtime, added: readonly Pick<InstallRecord, 'skillsDir' | 'agent'>[]): Promise<void> => {
  const file = recordFile(rt);
  if (file === undefined) return;
  const before = await readInstalls(rt);
  const at = rt.now().toISOString();
  const merged = new Map<string, InstallRecord>(before.map((entry) => [entry.skillsDir, entry]));
  for (const entry of added) merged.set(entry.skillsDir, { skillsDir: entry.skillsDir, agent: entry.agent, at });
  const kept: InstallRecord[] = [];
  for (const entry of merged.values()) if (await hasSkill(rt, entry.skillsDir)) kept.push(entry);
  if (!added.length && kept.length === before.length) return;
  const tmp = `${file}.${rt.randomUUID().slice(0, 8)}.tmp`;
  try {
    await rt.fs.writeFile(tmp, `${JSON.stringify({ installs: kept }, null, 2)}\n`);
    await rt.fs.rename(tmp, file);
  } catch {
    await rt.fs.rm(tmp).catch(() => undefined);
  }
};
