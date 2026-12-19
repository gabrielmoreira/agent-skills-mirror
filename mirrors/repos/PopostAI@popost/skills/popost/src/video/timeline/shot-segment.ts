/**
 * The segment of a project that holds a shot of its reference. A template fill names every segment after the first
 * reference shot it re-makes ("shot-05"), and a clip that plays on over several shots is one segment (retarget:
 * blocks), so shot 7 of the reference may lie inside "shot-05". A project whose segments are not all named so (made by
 * hand) has its shots where it always had them: shot k in segment k.
 */
import type { Project } from '../types';

const numberOf = (id: string): number | undefined => {
  const m = /^shot-(\d+)$/.exec(id);
  return m ? Number(m[1]) : undefined;
};

/** The index of the segment that holds reference shot k (from 0); it may name no segment of a shorter project. */
export const segmentOfShot = (project: Pick<Project, 'segments'>, k: number): number => {
  const nums = project.segments.map((s) => numberOf(s.id));
  if (!nums.length || nums.some((n, i) => n === undefined || (i > 0 && n <= (nums[i - 1] as number)))) return k;
  let found = -1;
  nums.forEach((n, i) => { if ((n as number) <= k + 1) found = i; });
  return found < 0 ? k : found;
};
