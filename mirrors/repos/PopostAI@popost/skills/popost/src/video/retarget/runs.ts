/**
 * One clip over consecutive shots of a fill, and the speech it carries. A footage shot may write "in": "continue": it
 * plays the clip of the shot right before it on from the source frame where that shot's play ended (sourceStarts),
 * counted on the clip's own frame rate, so a clip cut over several shots plays without a jump whatever its rate and
 * the canvas's. A run is a footage shot and the shots that continue it. A clip made with speech is heard whole in the
 * runs that sound it (speechHolds): no run starts inside a word, no word lies before the run that would play it, no
 * word is played by two runs, and a run lasts until its last word ends and a tail more. A run that is shorter is
 * lengthened (stretchMap: its shots grow in proportion, the shots after it move later), never cut. Pure: the clips'
 * rates and what they say are read by retarget/clips.ts.
 */
import { error } from '../project/check-common';
import { itemSpan } from './items';
import type { Problem } from '../types';

export const CONTINUE = 'continue';

/** A footage file's own frame rate and length in its own frames. */
export interface FootageClock { fps: number; frames: number }

/** What a clip says, in seconds of the clip. */
export interface ClipSpeech {
  /** Its words, in order: heard in this very clip, else the slot each line was asked for. */
  spans: readonly (readonly [number, number])[];
  /** true: heard (popost video speech-check, or an observation); false: the asked slots. */
  heard: boolean;
  /** Where it says the line of each beat its receipt names: heard when measured, else asked. */
  beats: Readonly<Record<number, { at: number; to: number }>>;
}

/** Shots first to last (from 0) of one clip: the first plays it from its own "in", the others continue it. */
export interface ShotRun { file: string; first: number; last: number }

/**
 * A run whose speech needs more frames than its shots have: it is lengthened to need frames. from: the second of the
 * clip it starts at; lead: an "in" that would skip most of a long silence before the first word.
 */
export interface SpeechHold { run: ShotRun; start: number; frames: number; need: number; from: number; speech: [number, number]; heard: boolean; lead?: number }

/** A silence longer than this before a run's first word is pointed out, and a later "in" keeps this much of it (seconds). */
const LEAD = { note: 0.5, keep: 0.2 };

type Shot = Record<string, unknown>;
const field = (s: unknown, key: string): unknown => (s && typeof s === 'object' ? (s as Shot)[key] : undefined);
const footageOf = (s: unknown): string | undefined => { const f = field(s, 'footage'); return typeof f === 'string' ? f : undefined; };
const speedOf = (s: unknown): number => { const v = field(s, 'speed'); return typeof v === 'number' && v > 0 ? v : 1; };
const kindOf = (s: unknown): string => ['picture', 'color', 'card', 'scene', 'keep'].find((k) => field(s, k) !== undefined) ?? 'empty';
const s2 = (v: number): string => v.toFixed(2) + ' s';
const shotsText = (r: ShotRun): string => (r.first === r.last ? 'shot ' + (r.first + 1) : 'shots ' + (r.first + 1) + '-' + (r.last + 1));

/** "in": "continue" on the first shot, on a shot that is not footage, or after a shot of other footage or none. */
export const continueProblems = (shots: readonly unknown[]): Problem[] => shots.flatMap((s, k): Problem[] => {
  if (field(s, 'in') !== CONTINUE) return [];
  const at = 'shots[' + k + '].in', file = footageOf(s), before = footageOf(shots[k - 1]);
  const own = 'write the frame of "' + file + '" to start at, counted in the clip\'s own frames ("in": 0 for its start)';
  if (file === undefined) return [error(at, '"in": "continue" belongs to a footage shot: it plays the clip of the shot before on.', 'Remove "in" from shot ' + (k + 1) + '.')];
  if (k === 0) return [error(at, 'Shot 1 cannot continue a shot before it: there is none.', 'In shot 1, ' + own + '.')];
  if (before === undefined) return [error(at, 'Shot ' + (k + 1) + ' continues the shot before it, but shot ' + k + ' is not footage (' + kindOf(shots[k - 1]) + '): "continue" plays the same clip on.', 'In shot ' + (k + 1) + ', ' + own + '.')];
  if (before !== file) return [error(at, 'Shot ' + (k + 1) + ' continues "' + file + '", but shot ' + k + ' shows "' + before + '": "continue" plays the clip of the shot before on.', 'Show "' + file + '" in shot ' + k + ' too, or ' + own + '.')];
  return [];
});

/**
 * The source frame each shot starts at (undefined for a shot that is not footage): its "in" (0 when left out), or for
 * "continue" the frame the shot before shows right after its last one: its start plus its length on the canvas
 * (lengths, after any re-flow) at its speed, counted in the clip's frames (timeline/footage.ts, sourceFrame).
 */
export const sourceStarts = (shots: readonly unknown[], lengths: readonly number[], fps: number, clocks: Readonly<Record<string, FootageClock>> = {}): { ins: (number | undefined)[]; problems: Problem[] } => {
  const ins: (number | undefined)[] = [], problems: Problem[] = [];
  // Counted from the start of the run, not from the shot before: the rounding of one shot is not carried into the next,
  // so the picture of the last shot of a long run is as close to the clip's sound as the first.
  let base = 0, moved = 0;
  shots.forEach((s, k) => {
    const file = footageOf(s), given = field(s, 'in');
    if (file === undefined) { ins.push(undefined); return; }
    if (given !== CONTINUE) { base = typeof given === 'number' ? given : 0; moved = 0; ins.push(base); return; }
    const clock = clocks[file], prev = ins[k - 1];
    if (!clock || prev === undefined) {
      if (!clock) problems.push(error('shots[' + k + '].in', '"in": "continue" counts the frames of "' + file + '", and its frame rate was not read.', 'Put the file in the project (template fill reads it there), or write the frame to start at.'));
      base = 0; moved = 0;
      ins.push(0);
      return;
    }
    moved += (lengths[k - 1] ?? 0) * speedOf(shots[k - 1]);
    ins.push(base + Math.round((moved * clock.fps) / fps));
  });
  return { ins, problems };
};

/** The runs of the shots: each footage shot that does not continue begins one. */
export const shotRuns = (shots: readonly unknown[]): ShotRun[] => {
  const out: ShotRun[] = [];
  shots.forEach((s, k) => {
    const file = footageOf(s), last = out[out.length - 1];
    if (file === undefined) return;
    if (field(s, 'in') === CONTINUE && last && last.file === file && last.last === k - 1) last.last = k;
    else out.push({ file, first: k, last: k });
  });
  return out;
};

/** A run with its window on the clip: from (seconds of the clip), its length on the canvas and its mean speed. */
interface RunWindow { run: ShotRun; start: number; from: number; frames: number; speed: number }

/** The runs that sound their clip: not muted ("audio": false) and not under a bed, which carries the sound instead. */
export const soundingRuns = (shots: readonly unknown[], beds: readonly { shots: readonly [number, number] }[]): ShotRun[] =>
  shotRuns(shots).filter((r) => {
    for (let k = r.first; k <= r.last; k++) if (field(shots[k], 'audio') === false || beds.some((b) => k >= b.shots[0] - 1 && k <= b.shots[1] - 1)) return false;
    return true;
  });

const windowOf = (r: ShotRun, o: HoldInput, clock: FootageClock): RunWindow => {
  let frames = 0, moved = 0;
  for (let k = r.first; k <= r.last; k++) { frames += o.lengths[k] ?? 0; moved += (o.lengths[k] ?? 0) * speedOf(o.shots[k]); }
  const given = field(o.shots[r.first], 'in');
  return { run: r, start: o.starts[r.first] ?? 0, from: (typeof given === 'number' ? given : 0) / clock.fps, frames, speed: frames ? moved / frames : 1 };
};

export interface HoldInput {
  shots: readonly unknown[];
  /** Where each shot starts and how long it is, on the canvas, before any run is lengthened. */
  starts: readonly number[];
  lengths: readonly number[];
  fps: number;
  /** Frames of air a run keeps after its last word (LINE_TAIL). */
  tail: number;
  footage?: Readonly<Record<string, FootageClock>>;
  speech?: Readonly<Record<string, ClipSpeech>>;
  beds?: readonly { shots: readonly [number, number] }[];
}

/** The words of one clip against its sounding runs: the refusals, and the runs to lengthen. */
const clipHolds = (file: string, said: ClipSpeech, clock: FootageClock, wins: RunWindow[], o: HoldInput): { holds: SpeechHold[]; problems: Problem[] } => {
  const eps = 0.5 / clock.fps, problems: Problem[] = [], holds: SpeechHold[] = [];
  const byFrom = [...wins].sort((x, y) => x.from - y.from), first = byFrom[0] as RunWindow;
  const word = said.heard ? 'a word heard' : 'a line asked for (not measured: popost video speech-check measures it)';
  const frameOf = (seconds: number): number => Math.max(0, Math.floor(seconds * clock.fps + 1e-6));
  const follows = (r: ShotRun): boolean => r.first > 0 && footageOf(o.shots[r.first - 1]) === file;
  const starts = (r: ShotRun): string => shotsText(r) + (r.first === r.last ? ' starts' : ' start');
  const owned = new Map<RunWindow, [number, number][]>();
  for (const [s, e] of said.spans) {
    const cut = byFrom.find((w) => w.from > s + eps && w.from < e - eps);
    if (cut) problems.push(error('shots[' + cut.run.first + '].in', starts(cut.run) + ' "' + file + '" at ' + s2(cut.from) + ' of the clip, inside ' + word + ' from ' + s2(s) + ' to ' + s2(e) + ': it would be cut.',
      (follows(cut.run) ? 'It follows the same clip: write "in": "continue" there. Or start' : 'Start') + ' it before that ("in": ' + frameOf(s) + ', frames of the clip at ' + Number(clock.fps.toFixed(3)) + ' fps), or mute it ("audio": false) if the clip is not meant to be heard there.'));
    const owner = byFrom.filter((w) => w.from <= s + eps).pop();
    if (owner) owned.set(owner, [...(owned.get(owner) ?? []), [s, e]]);
    else if (!cut) problems.push(error('shots[' + first.run.first + '].in', '"' + file + '" says ' + word + ' from ' + s2(s) + ' to ' + s2(e) + ' of the clip, and ' + starts(first.run) + ' it at ' + s2(first.from) + ': that speech would never be heard.',
      'Start it at "in": ' + frameOf(s) + ' or earlier (frames of the clip), or remake the line so that nothing is said before ' + s2(first.from) + '.'));
  }
  byFrom.forEach((w, i) => {
    const words = owned.get(w) ?? [];
    const twice = byFrom.slice(0, i).find((x) => words.some(([s, e]) => s < x.from + (x.frames * x.speed) / o.fps - eps && e > x.from + eps));
    if (twice) problems.push(error('shots[' + w.run.first + '].in', shotsText(w.run) + ' and ' + shotsText(twice.run) + ' both play the speech of "' + file + '" after ' + s2(w.from) + ' of the clip: it would be heard twice.',
      follows(w.run) ? 'Write "in": "continue" in shot ' + (w.run.first + 1) + ': it then plays on from where shot ' + w.run.first + ' stops.' : 'Start shot ' + (w.run.first + 1) + ' after the words the other shots play, or mute one of them ("audio": false).'));
    if (!words.length) return;
    const last = Math.max(...words.map(([, e]) => e));
    const later = byFrom.slice(i + 1).find((x) => x.from > w.from + eps);
    // The tail is air: the end of the clip, or where a later run of it takes over, gives it as well.
    const bound = Math.min(clock.frames / clock.fps, later && later.from >= last ? later.from : Infinity);
    const end = Math.min(last + (o.tail / o.fps) * w.speed, bound);
    const frames = ((end - w.from) * o.fps) / w.speed;
    const need = Math.max(Math.ceil(((last - w.from) * o.fps) / w.speed - 1e-6), end < bound ? Math.ceil(frames - 1e-6) : Math.floor(frames + 1e-6));
    const opening = Math.min(...words.map(([s]) => s));
    const lead = opening - w.from > LEAD.note ? { lead: frameOf(opening - LEAD.keep) } : {};
    if (need > w.frames) holds.push({ run: w.run, start: w.start, frames: w.frames, need, from: w.from, speech: [opening, last], heard: said.heard, ...lead });
  });
  return { holds, problems };
};

/**
 * What the speech of the clips asks of their runs: refusals (a word cut at a run's start, a word no run plays, a
 * word two runs play), and the runs that must be lengthened to hold their words and the tail.
 */
export const speechHolds = (o: HoldInput): { holds: SpeechHold[]; problems: Problem[] } => {
  const runs = soundingRuns(o.shots, o.beds ?? []);
  const out = { holds: [] as SpeechHold[], problems: [] as Problem[] };
  for (const [file, said] of Object.entries(o.speech ?? {})) {
    const clock = o.footage?.[file], mine = runs.filter((r) => r.file === file);
    if (!clock || !mine.length || !said.spans.length) continue;
    const r = clipHolds(file, said, clock, mine.map((x) => windowOf(x, o, clock)), o);
    out.holds.push(...r.holds);
    out.problems.push(...r.problems);
  }
  out.holds.sort((a, b) => a.start - b.start);
  return out;
};

/** The piecewise linear map that lengthens each held run to its need: the shots after it move later. */
export const stretchMap = (holds: readonly SpeechHold[], total: number): { map: (frame: number) => number; total: number } => {
  if (!holds.length) return { map: (f) => f, total };
  const knots: [number, number][] = [[0, 0]];
  let shift = 0;
  for (const h of holds) {
    knots.push([h.start, h.start + shift], [h.start + h.frames, h.start + shift + h.need]);
    shift += h.need - h.frames;
  }
  knots.push([total, total + shift]);
  const map = (frame: number): number => {
    for (let k = 1; k < knots.length; k++) {
      const [x0, y0] = knots[k - 1] as [number, number], [x1, y1] = knots[k] as [number, number];
      if (frame <= x1 || k === knots.length - 1) return x1 === x0 ? y1 : Math.round(y0 + ((frame - x0) * (y1 - y0)) / (x1 - x0));
    }
    return frame;
  };
  return { map, total: total + shift };
};

/** A sentence for each lengthened run, for the fill's notes. */
export const holdNotes = (holds: readonly SpeechHold[], fps: number): string[] => holds.map((h) =>
  shotsText(h.run) + ' ("' + h.run.file + '") lengthened from ' + s2(h.frames / fps) + ' to ' + s2(h.need / fps) + ': the clip says words from ' + s2(h.speech[0]) + ' to ' + s2(h.speech[1]) + ' of it (' + (h.heard ? 'heard' : 'as asked; run popost video speech-check to measure them') + ') and a clip is never cut inside its speech. The shots after them start ' + s2((h.need - h.frames) / fps) + ' later.' +
  (h.lead === undefined ? '' : ' It is silent for ' + s2(h.speech[0] - h.from) + ' before its first word: "in": ' + h.lead + ' on shot ' + (h.run.first + 1) + ' (frames of the clip) skips most of that, if its picture allows.'));

/**
 * Where the lines of the beats a clip says fall on the canvas, from its runs as they finally are (starts, lengths and
 * source starts after any lengthening): a line at t seconds of the clip is on the frame of its run where the clip
 * shows t. A beat is placed by the run that plays its line's start (the last that starts before it). The lines of a
 * clip laid over a shot (an item) fall where the item plays them.
 */
export const saidBeats = (o: { shots: readonly unknown[]; starts: readonly number[]; lengths: readonly number[]; ins: readonly (number | undefined)[]; fps: number; itemSpans?: ReadonlyMap<number, ReadonlyMap<number, readonly [number, number]>>; footage?: Readonly<Record<string, FootageClock>>; speech?: Readonly<Record<string, ClipSpeech>>; beds?: readonly { shots: readonly [number, number] }[] }): Map<number, { from: number; to: number }> => {
  const out = new Map<number, { from: number; to: number }>();
  const runs = soundingRuns(o.shots, o.beds ?? []);
  for (const [file, said] of Object.entries(o.speech ?? {})) {
    const clock = o.footage?.[file], mine = runs.filter((r) => r.file === file).sort((a, b) => (o.ins[a.first] ?? 0) - (o.ins[b.first] ?? 0));
    if (!clock || !mine.length) continue;
    const frameAt = (r: ShotRun, t: number): number => {
      let k = r.first;
      while (k < r.last && t >= ((o.ins[k + 1] ?? 0) / clock.fps)) k++;
      return Math.max(0, (o.starts[k] ?? 0) + Math.round(((t - (o.ins[k] ?? 0) / clock.fps) / speedOf(o.shots[k])) * o.fps));
    };
    for (const [beat, line] of Object.entries(said.beats)) {
      const run = mine.filter((r) => (o.ins[r.first] ?? 0) / clock.fps <= line.at + 0.5 / clock.fps).pop() ?? mine[0] as ShotRun;
      out.set(Number(beat), { from: frameAt(run, line.at), to: frameAt(run, line.to) });
    }
  }
  // A clip laid over a shot (a picture-in-picture) says its lines where it plays: from its span of the shot, at its own "in" and speed.
  o.shots.forEach((shot, k) => {
    const items = field(shot, 'items');
    (Array.isArray(items) ? items : []).forEach((item: unknown, j) => {
      const file = field(item, 'video'), said = typeof file === 'string' ? o.speech?.[file] : undefined, clock = typeof file === 'string' ? o.footage?.[file] : undefined;
      if (typeof file !== 'string' || !said || !clock || field(item, 'audio') === false) return;
      const length = o.lengths[k] ?? 1, part = field(item, 'span');
      const [f0, f1] = o.itemSpans?.get(k)?.get(j) ?? itemSpan(length, Array.isArray(part) ? [Number(part[0]), Number(part[1])] : undefined);
      const start = (o.starts[k] ?? 0) + f0, end = (o.starts[k] ?? 0) + f1, given = field(item, 'in');
      const frameAt = (t: number): number => start + Math.round(((t - (typeof given === 'number' ? given : 0) / clock.fps) / speedOf(item)) * o.fps);
      for (const [beat, line] of Object.entries(said.beats)) {
        const from = Math.max(start, frameAt(line.at)), to = Math.min(end, frameAt(line.to));
        if (to > from && !out.has(Number(beat))) out.set(Number(beat), { from, to });
      }
    });
  });
  return out;
};
