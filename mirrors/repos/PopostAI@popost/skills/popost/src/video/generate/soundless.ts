/**
 * A list of clips that would leave the video without a sound. The reference's own soundtrack cannot go under an AI
 * clip, so clips that are all ordered silent for it are paid for and delivered mute. Held where that happened: clips
 * that follow a motion guide, and clips of a shot whose living things are generated.
 */
import { readMusicPlan } from '../music/provenance';
import { error } from '../project/check-common';
import { readRoutes } from '../template/routes-record';
import type { Runtime } from '../../runtime';
import type { Problem } from '../types';

/** Whether a shot of the project is made with a clip (popost video routes). */
export const routedToClips = async (rt: Runtime, dir: string): Promise<boolean> =>
  Object.values((await readRoutes(rt, dir))?.shots ?? {}).some((d) => d.method === 'clip' || d.method === 'follow');

/** clips: the clips of the list; made: the files that are there already, whose sound is settled; guided: one follows a motion guide. */
export const soundlessProblems = async (rt: Runtime, dir: string, clips: readonly { file?: unknown; sound?: unknown }[], made: ReadonlySet<string>, guided: boolean): Promise<Problem[]> => {
  if (!clips.length || clips.some((c) => c.sound !== 'silent') || clips.every((c) => made.has(c.file as string))) return [];
  if (!guided && !(await routedToClips(rt, dir))) return [];
  const plan = await readMusicPlan(rt, dir);
  if (plan?.music === 'own' || plan?.music === 'generated' || plan?.silentEnd) return [];
  return [error('(root)', 'Every clip of this list is ordered silent and the project has no music file: the video would have no sound. The reference\'s own soundtrack cannot go under AI clips.',
    'Let the clips make the sound: leave "sound" out, put the lines the reference speaks into "speech" ("offscreen": true when nobody on screen says them), describe its music and effects in "prompt" in the same words for every clip, and record popost video music plan --project <dir> --native-clips. '
    + 'A music file of the user\'s goes in with popost video music own. A video that has no sound on purpose: popost video music plan --project <dir> --native-clips --silent-end "<the user\'s words, or what the reading says>".')];
};
