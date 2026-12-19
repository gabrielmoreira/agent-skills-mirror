/**
 * Footage whose frame rate does not fit the canvas's. A 'nearest' use (the default) shows each project frame the source
 * frame nearest its time, so a 24 fps clip on a 30 fps canvas shows one frame in five twice: on steady motion that
 * stutters six times a second (timeline/footage.ts cadenceOf). Check names such a use when its clip moves there, with
 * resample 'interpolate' as the fix. A clip in which a person speaks is left as it is: interpolation can smear hands
 * and mouths, and its picture must stay as it was made with its sound.
 */
import type { Runtime } from '../../runtime';
import type { FootageFacts, FootageInfo, FootageSpec, Problem, Project, Resolved, ResolvedPlay } from '../types';
import { cadenceOf, playsOf, sourceFrame } from '../timeline/footage';
import { clipMotion, MOVING_LEVEL } from '../media/motion';
import { warning } from './check-common';

/**
 * Irregular frames a second from which a use is named. Fewer pass unseen on most footage: a 24 fps clip on a 25 fps
 * canvas repeats one frame a second, which a talking head hides; 24 on 30 repeats six, which a steady move shows.
 */
export const STUTTER_PER_SECOND = 2;

/** A use whose clip is paced unevenly: where it is, how often frames repeat (or are skipped), and the source frames it shows. */
export interface UnevenUse {
  at: string;
  what: string;
  material: string;
  fps: number;
  speed: number;
  kind: 'repeat' | 'skip';
  perSecond: number;
  /** About one frame in this many is irregular. */
  every: number;
  /** The source frames shown: from .. from+count-1. */
  from: number;
  count: number;
}

const factsOf = (footage: Readonly<Record<string, FootageInfo>>, id: string): FootageFacts | undefined => {
  const f = footage[id];
  return f && !('error' in f) ? f : undefined;
};

/** Where a play is in the project, and what it says of itself (the use's FootageSpec). */
const placeOf = (project: Project, r: Resolved, play: ResolvedPlay): { at: string; what: string; spec: FootageSpec } | undefined => {
  const k = r.segments.findIndex((s) => s.base.kind === 'video' && s.base.play === play);
  const base = project.segments[k]?.base;
  if (k >= 0 && base && 'material' in base) return { at: 'segments[' + k + '].base', what: 'The base of segment "' + project.segments[k]?.id + '"', spec: base };
  const item = r.items.find((it) => it.play === play);
  const i = item ? project.tracks.findIndex((t) => t.id === item.id) : -1;
  const track = project.tracks[i];
  return track?.type === 'video' ? { at: 'tracks[' + i + ']', what: 'The video item "' + track.id + '"', spec: track } : undefined;
};

/** A use in which a person speaks: its sound is speech (its own word or its receipt), or its receipt times speech. */
const speaks = (spec: FootageSpec, f: FootageFacts): boolean => {
  const mode = spec.soundMode ?? f.sound;
  return mode === 'speech' || (mode === undefined && (f.speech?.length ?? 0) > 0);
};

/** The 'nearest' uses, not of a person speaking, whose clip is paced unevenly at STUTTER_PER_SECOND or more. Pure. */
export const unevenUses = (project: Project, r: Resolved, footage: Readonly<Record<string, FootageInfo>>): UnevenUse[] =>
  playsOf(r).flatMap(({ play, first, last }): UnevenUse[] => {
    const f = factsOf(footage, play.material), place = placeOf(project, r, play), src = r.footage?.[play.material];
    if (!f || !place || !src || play.resample === 'interpolate' || speaks(place.spec, f)) return [];
    const c = cadenceOf(play, src, r.canvas.fps, first, last);
    const irregular = c.repeats > 0 ? c.repeats : c.skips;
    const perSecond = (irregular * r.canvas.fps) / Math.max(1, c.frames);
    if (c.even || perSecond < STUTTER_PER_SECOND) return [];
    const from = sourceFrame(play, src, r.canvas.fps, Math.max(first, play.start));
    const to = sourceFrame(play, src, r.canvas.fps, Math.max(first, play.start) + c.frames - 1);
    return [{ ...place, material: play.material, fps: f.fps, speed: play.speed, kind: c.repeats > 0 ? 'repeat' : 'skip', perSecond, every: Math.max(2, Math.round(c.frames / irregular)), from, count: to - from + 1 }];
  });

/** The warning of a use that stutters, with the measured motion of its frames. */
export const stutterProblem = (u: UnevenUse, canvasFps: number, motion: number): Problem => {
  const rate = Number(u.fps.toFixed(3)) + ' fps clip' + (u.speed !== 1 ? ' at speed ' + u.speed : '') + ' on a ' + canvasFps + ' fps canvas';
  const per = Math.round(u.perSecond);
  const how = u.kind === 'repeat'
    ? per + ' frames a second show the frame before again, unevenly (about one in ' + u.every + ')'
    : per + ' source frames a second are skipped, unevenly (about one in ' + u.every + ')';
  return warning(u.at + '.resample', u.what + ' plays a ' + rate + ': ' + how + ', and the clip moves there (' + motion.toFixed(2) + ' levels a frame), so its motion stutters.',
    'Add "resample": "interpolate" to it: the build then makes the frames in between by motion interpolation (slower to build). Look at its frames afterwards (popost video frame): fast hands and things passing in front of each other can smear; where they do, remove "resample". Leave the canvas rate and "speed" as they are.');
};

/**
 * The warnings of every use that stutters: the uses paced unevenly, each with the motion of the source frames it
 * shows read from its file (media/motion.ts), named when that motion is at least MOVING_LEVEL. root: the project
 * directory, absolute.
 */
export const cadenceProblems = async (rt: Runtime, root: string, project: Project, r: Resolved, footage: Readonly<Record<string, FootageInfo>>): Promise<Problem[]> => {
  const out: Problem[] = [];
  for (const u of unevenUses(project, r, footage)) {
    const src = r.footage?.[u.material]?.src;
    if (!src) continue;
    const motion = await clipMotion(rt, rt.path.resolve(root, src), u.from, u.count).catch(() => undefined);
    if (motion !== undefined && motion >= MOVING_LEVEL) out.push(stutterProblem(u, r.canvas.fps, motion));
  }
  return out;
};
