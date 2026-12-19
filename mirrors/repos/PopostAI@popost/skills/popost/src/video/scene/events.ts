/**
 * What a scene sets to happen outside its shot, as the build resolved it (scene check): a sound cue or an animation
 * that starts after the shot ends is never heard or seen, and a line, a beat or a word the scene waits for that its
 * shot does not have leaves the scene on the time it gave instead (popost-times.js records those). A shot whose length
 * follows speech is as long as its clip speaks, so a scene timed in seconds for the reference's shot can run past it.
 */
import type { SceneFact } from '../page/contract';
import { warning } from '../project/check-common';
import type { Problem } from '../types';

/** The shot as the scene's clock sees it: its length in seconds of the video, the clock's offset and rate. */
export interface SceneShot { seconds: number; offset: number; rate?: number }

const s2 = (v: number): string => v.toFixed(2) + ' s';
const list = (xs: readonly number[]): string => xs.slice(0, 6).map(s2).join(', ') + (xs.length > 6 ? ' and ' + (xs.length - 6) + ' more' : '');
const FIX = 'Put them on the line times the scene is given (popostTimes.line, .beat, .word: "On the voice" in video-scenes.md), or write "planned": <the seconds it was written for> on its base or overlay so that its clock fits the shot.';

/** Warnings for one scene: cues and animations after its shot, and what it waited for that its shot does not have. */
export const sceneEventProblems = (at: string, src: string, fact: SceneFact, shot: SceneShot): Problem[] => {
  const rate = shot.rate ?? 1, end = shot.seconds * rate;
  const out: Problem[] = [];
  // Cues count from the start of the segment; animations run on the document's clock, which starts at the offset.
  const cues = fact.cues.filter((c) => c.at >= end - 1e-6).map((c) => c.at);
  const starts = (fact.starts ?? []).filter((t) => t >= shot.offset + end - 1e-6);
  const length = 'its shot ends at ' + s2(end) + ' of its clock' + (shot.rate === undefined ? '' : ' (it runs ' + rate.toFixed(2) + ' times as fast as the video: "planned")');
  if (cues.length) out.push(warning(at, 'The scene "' + src + '" declares ' + cues.length + ' sound cue' + (cues.length === 1 ? '' : 's') + ' at ' + list(cues) + ', and ' + length + ': ' + (cues.length === 1 ? 'it is' : 'they are') + ' never heard.', FIX));
  if (starts.length) out.push(warning(at, 'The scene "' + src + '" starts ' + starts.length + ' animation' + (starts.length === 1 ? '' : 's') + ' at ' + list(starts) + ', and ' + length + ': ' + (starts.length === 1 ? 'it is' : 'they are') + ' never seen.', FIX));
  if (fact.missed?.length) out.push(warning(at, 'The scene "' + src + '" waits for ' + fact.missed.slice(0, 6).join(', ') + ', which its shot does not have: it falls back to the time it gave instead.',
    'Wait for a line its shot has (popostTimes.lines lists them), or for the line a clip says by its beat (popostTimes.beat). A shot whose length follows speech ends with its clip\'s lines.'));
  return out;
};
