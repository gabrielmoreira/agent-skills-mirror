/**
 * The shots of a clip made in one call, on the template's clock. A reference that cuts between the people of a
 * conversation cannot be re-made from one long two-shot: a close-up cropped out of it has no pixels, and a model that
 * is only told "quick cuts" makes one fixed picture. Told each shot with its seconds, it cuts where it is asked to.
 * So a request says what each shot shows ("shots": [{ "shot": 3, "shows": "..." }]), and this program writes when, by
 * the clock its lines are timed with (dialogue.ts). A clip that is one shot on purpose says "shots": "continuous". Pure.
 */
import { error } from '../project/check-common';
import { pl } from '../prompt-lang';
import type { Problem } from '../types';
import { clipZero, isDialogue, timedLines, type BeatTimes } from './dialogue';

/** One shot of the template (from 1) and what its picture shows: framing, who, what they do. */
export interface ShotAsked { shot: number; shows: string }
export type ShotList = ShotAsked[] | 'continuous';
/** A shot as it is asked of the model: its seconds in the clip, and the shots of the template it stands for. */
export interface TimedShot { shot: number; of: number[]; at: number; to: number }

/** The shortest shot asked for (seconds): a shorter one of the reference goes on in its neighbour. */
export const LEAST_SHOT = 0.6;

interface Asked { shots?: unknown; speech?: unknown; seconds?: unknown; cast?: unknown }

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const r2 = (v: number): number => Math.round(v * 100) / 100;

/** The frame of the template the clip starts at: by its lines, else by the first shot it lists. */
const zeroOf = (r: Asked, times: BeatTimes): number | undefined => {
  if (isDialogue(r.speech)) return r.speech.lines.some((l) => Number.isInteger(l?.beat)) || r.speech.shot !== undefined ? clipZero(r.speech, times) : undefined;
  const first = Array.isArray(r.shots) && isRecord(r.shots[0]) ? r.shots[0].shot : undefined;
  return Number.isInteger(first) ? times.shots[(first as number) - 1] : undefined;
};

/** Shots too short to ask for joined to the ones after them until they are long enough (the last: to the one before), named by the longest of them. */
const joinShort = (shots: readonly TimedShot[]): TimedShot[] => {
  const length = (s: TimedShot): number => s.to - s.at;
  const join = (a: TimedShot, b: TimedShot): TimedShot => ({ shot: length(b) > length(a) ? b.shot : a.shot, of: [...a.of, ...b.of], at: a.at, to: b.to });
  const short = (s: TimedShot | undefined): boolean => s !== undefined && length(s) < LEAST_SHOT - 0.01;
  const out = shots.reduce<TimedShot[]>((done, s) => { const last = done[done.length - 1]; return last && short(last) ? [...done.slice(0, -1), join(last, s)] : [...done, s]; }, []);
  const last = out[out.length - 1], before = out[out.length - 2];
  return last && before && short(last) ? [...out.slice(0, -2), join(before, last)] : out;
};

/** The shots of the template a clip plays over, with their seconds in it; undefined when nothing says where it starts. */
export const timedShots = (r: Asked, times: BeatTimes | undefined): TimedShot[] | undefined => {
  const zero = times ? zeroOf(r, times) : undefined;
  if (!times || zero === undefined || typeof r.seconds !== 'number') return undefined;
  const seconds = r.seconds, second = (frame: number): number => r2((frame - zero) / times.fps);
  const end = times.frames ?? Infinity;
  const all = times.shots.map((start, k): TimedShot => ({ shot: k + 1, of: [k + 1], at: Math.max(0, second(start)), to: Math.min(seconds, second(times.shots[k + 1] ?? end)) }));
  const played = joinShort(all.filter((s) => s.to - s.at > 0.01));
  // The clip is as long as it was ordered: its last shot runs to its end.
  return played.map((s, i) => (i === played.length - 1 ? { ...s, to: seconds } : s));
};

const named = (shots: readonly TimedShot[]): string => shots.map((s) => s.shot + ' (' + s.at.toFixed(1) + '-' + s.to.toFixed(1) + ' s' + (s.of.length > 1 ? ', with ' + s.of.filter((x) => x !== s.shot).join(', ') : '') + ')').join(', ');

/** What is wrong with the shots of one request: a conversation the reference cuts through without a list, or a list that does not fit. */
export const shotListProblems = (r: Asked, at: string, times: BeatTimes | undefined): Problem[] => {
  const where = at + '.shots', list = r.shots;
  if (list === 'continuous') return [];
  const shape = 'Write "shots": [{ "shot": <a shot of the template>, "shows": "close-up of the guest, looking up" }, ...], or "shots": "continuous" for a clip without a cut.';
  if (list !== undefined && (!Array.isArray(list) || !list.length || list.some((s) => !isRecord(s) || !Number.isInteger(s.shot) || typeof s.shows !== 'string' || !s.shows.trim())))
    return [error(where, 'A shot list names shots of the template and what each shows.', shape)];
  if (list !== undefined && !times) return [error(where, 'The seconds of the shots are the template\'s, and no template was given.', 'Run the command with --template <the template directory>.')];
  const played = timedShots(r, times);
  if (list === undefined) {
    // One person who talks on is filmed once and framed by the fill (takes.ts); a conversation is cut by the camera.
    const talking = isDialogue(r.speech) && Array.isArray(r.cast) && r.cast.length > 1;
    return talking && played && played.length > 1
      ? [error(where, 'The reference cuts ' + (played.length - 1) + ' time' + (played.length === 2 ? '' : 's') + ' in this conversation, and the request does not say what each shot shows: the model makes one fixed picture of it.', 'Say what each of these shots shows, the program writes their seconds: ' + named(played) + '. ' + shape)] : [];
  }
  if (!played) return [error(where, 'Nothing says where in the template this clip starts, or how long it is.', 'Give the clip its "seconds", and its lines their beats.')];
  const have = (list as ShotAsked[]).map((s) => s.shot), want = played.map((s) => s.shot);
  return have.join() === want.join() ? [] : [error(where, 'The list names shot' + (have.length === 1 ? ' ' : 's ') + have.join(', ') + '; the clip plays over ' + named(played) + '.', 'Name exactly these, in this order. A shot under ' + LEAST_SHOT + ' s goes on in its neighbour; for other shots change "seconds" or the lines.')];
};

/** The shot list as the model reads it, ahead of everything the program adds; '' for a clip of one shot. */
export const shotListPrompt = (r: Asked, times: BeatTimes | undefined): string => {
  const played = Array.isArray(r.shots) ? timedShots(r, times) : undefined;
  if (!played || played.length < 2) return '';
  const shows = (r.shots as ShotAsked[]).map((s) => s.shows.trim().replace(/[.。;；\s]+$/u, ''));
  const lines = isDialogue(r.speech) ? timedLines(r.speech, times).flatMap((l) => (l && !l.offscreen ? [l] : [])) : [];
  const speaks = (s: TimedShot): string[] => [...new Set(lines.filter((l) => Math.min(l.to, s.to) - Math.max(l.at, s.at) >= 0.2).map((l) => l.speaker))];
  const zh = pl('', 'zh') === 'zh';
  const rows = played.map((s, i) => {
    const who = speaks(s), span = s.at.toFixed(1) + '-' + s.to.toFixed(1);
    return zh ? '镜头' + (i + 1) + '（' + span + ' 秒）：' + (i ? '硬切到' : '') + shows[i] + (who.length ? '；' + who.join('、') + '说话' : '') + '。'
      : 'Shot ' + (i + 1) + ' (' + span + ' s): ' + (i ? 'HARD CUT to ' : '') + shows[i] + (who.length ? '; ' + who.join(' and ') + ' speaking' : '') + '.';
  }).join(zh ? '' : ' ');
  return zh ? ' 本片段共 ' + played.length + ' 个镜头，每个镜头是独立的机位，之间全部硬切，没有转场，时间从片段开始算起：' + rows
    : ' ' + played.length + ' shots with hard cuts and no transitions, each a separate camera setup, in seconds from the start of the clip: ' + rows;
};
