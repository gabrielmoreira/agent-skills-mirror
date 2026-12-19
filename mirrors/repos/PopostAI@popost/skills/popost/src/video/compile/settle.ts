/**
 * A parsed project as the build sees it: every length that follows speech and every footage that plays on set to
 * plain numbers (timeline/follow.ts), from what its clips say (project/said.ts) and their rates (probe). Everything
 * that reads a timeline goes through it: the build (render, Studio, draft export, check), the Studio's edits, and the
 * commands that only want the video's length or its cuts (music, compare). A project with fixed lengths is returned as
 * it is, and nothing is read for it.
 */
import type { Runtime } from '../../runtime';
import type { FootageInfo, Project } from '../types';
import { parseProject } from '../project/schema';
import { readSaid } from '../project/said';
import { settleProject, timedBySpeech, type SaidTable, type Settled } from '../timeline/follow';
import { probeFootage } from './footage';

/** projectDir: as typed, against rt.cwd. footage: what the build already read of the video materials, when it has. */
export const settleOnDisk = async (rt: Runtime, project: Project, projectDir: string, footage?: Readonly<Record<string, FootageInfo>>): Promise<Settled & { said?: SaidTable }> => {
  if (!timedBySpeech(project)) return { project, problems: [] };
  const info = footage ?? (await probeFootage(rt, project, projectDir)).info;
  const said = await readSaid(rt, rt.path.resolve(rt.cwd, projectDir), project);
  return { ...settleProject(project, { footage: info, said }), said };
};

/** The video.json of a project directory, parsed and settled; undefined when it cannot be read or parsed. */
export const readSettled = async (rt: Runtime, projectDir: string): Promise<Project | undefined> => {
  const raw = await rt.fs.readText(rt.path.resolve(rt.cwd, projectDir, 'video.json')).then((t) => JSON.parse(t) as unknown, () => undefined);
  const parsed = raw === undefined ? undefined : parseProject(raw).project;
  return parsed ? (await settleOnDisk(rt, parsed, projectDir)).project : undefined;
};
