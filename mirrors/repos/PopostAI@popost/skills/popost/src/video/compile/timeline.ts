/** The timeline of a project as its files stand now, without the build's checks: for a step that measures the project before it is written. */
import type { Runtime } from '../../runtime';
import { resolve } from '../timeline/resolve';
import type { Project, Resolved } from '../types';
import { probeFootage } from './footage';
import { settleOnDisk } from './settle';
import { loadWords } from './words';

export const timelineOnDisk = async (rt: Runtime, project: Project, projectDir: string): Promise<Resolved> => {
  const [probed, words] = await Promise.all([probeFootage(rt, project, projectDir), loadWords(rt, project, projectDir)]);
  return resolve((await settleOnDisk(rt, project, projectDir, probed.info)).project, probed.info, words);
};
