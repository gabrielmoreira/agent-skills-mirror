/**
 * Lengths that follow speech and footage that plays on, turned into plain numbers before check and resolve. A segment
 * with "follow" (types.ts Follow) lasts from where its clip starts in it to the end of the clip's speech, or of the
 * line "until" names, and a tail of air: never into the next line or any other word, never past the clip. With "from"
 * the clip starts in it at a line: at that line's first word less a short lead, never inside the words before it, so
 * a use that plays some lines of a longer take names them and no source frame is computed by hand. A segment base with
 * "in": "continue" starts at the source frame where the segment before stopped showing the same clip, whatever that
 * segment's length. A window does the same ("continues": true on a video track, an item's "in": "continue" in a fill):
 * it starts where the segment before stopped showing or sounding the same clip, as its footage or in a window, so one
 * take plays through the cuts of a run of shots without a source frame skipped or shown twice, whatever is drawn
 * around it. All are worked out in segment order, so a run of segments over one clip, each to the end of one of
 * its lines, cuts at the clip's own pauses. Then what is placed on a line of speech gets its frames (timeline/lines.ts).
 * Pure: what each clip says is read by project/said.ts. A project with none of these is returned as it is, the same
 * object, so a project with fixed lengths builds exactly as before.
 */
import type { Base, FootageInfo, Problem, Project, Segment, Track } from '../types';
import { error, warning } from '../project/check-common';
import { hasLineSpans, placeLines } from './lines';

/** The tail of air after the last word when "follow" gives none, in seconds of the video. */
export const FOLLOW_TAIL_SECONDS = 0.2;
export const followTail = (fps: number): number => Math.round(FOLLOW_TAIL_SECONDS * fps);

/** The air kept before the first word of the line "from" names, in seconds of the clip. */
export const FOLLOW_LEAD_SECONDS = 0.12;

/** One line of a clip's speech receipt, in seconds of the clip: heard there, else the slot it was asked for. */
export interface SaidLine { at: number; to: number; beat?: number; text?: string }

/**
 * What a clip says: its lines in the receipt's order (null for a line that was not heard), the slots they were asked
 * for (null for a line without one), the words heard in it (seconds of the clip; none when it was not measured), and on
 * what basis the times of "lines" are known.
 */
export interface SaidClip {
  lines: (SaidLine | null)[]; asked: (SaidLine | null)[]; words: readonly { text: string; start: number; end: number }[]; basis: 'measured' | 'asked';
  /** Stretches of heard words that belong to no line (seconds of the clip): a length that ends at a line never runs into them. */
  besides?: readonly (readonly [number, number])[];
}

/** What the clips of a project say, by material id (project/said.ts). A video material not in it has no speech receipt. */
export type SaidTable = Readonly<Record<string, SaidClip>>;

export interface Settled { project: Project; problems: Problem[] }

const continues = (b: Base): boolean => 'material' in b && b.continues === true;

/** Whether anything of the project is timed by speech, so that the build has to read what the clips say. */
export const timedBySpeech = (project: Project): boolean =>
  project.segments.some((s) => s.follow !== undefined || continues(s.base)) || project.tracks.some((t) => t.type === 'video' && t.continues === true) || hasLineSpans(project);

/** How a clip plays where a segment follows it: its material, first source frame, speed, and frames into the segment. */
interface Use { material: string; in: number; speed: number; offset: number; name: string; track?: string }

/** done: the segments before the one being settled, with their lengths (the frames a window that runs on has played by then). */
interface Ctx {
  project: Project; footage: Readonly<Record<string, FootageInfo>>; said: SaidTable; fps: number; unmeasured: Set<string>; done: Segment[];
  /** Windows that play on ("continues"): the source frame each starts at, once its segment is reached. */
  starts: Map<string, number>;
}

type Window = Extract<Track, { type: 'video' }>;
/** The windows placed in a segment by its id (not on a phrase or a line). */
const windowsOf = (project: Project, id: string): Window[] =>
  project.tracks.filter((t): t is Window => t.type === 'video' && t.during.segment === id && t.during.phrase === undefined);

const s2 = (v: number): string => v.toFixed(2) + ' s';
const fileOf = (ctx: Ctx, id: string): string => ctx.project.materials.find((m) => m.id === id)?.file ?? id;

/**
 * A window placed in an earlier segment that stays on screen through this one ("during": { "segment", "through" }):
 * the clip is by now as far as the segments between have played it, so this segment follows it from there. undefined
 * when the window does not run on into the segment, or its clip's rate was not read.
 */
const runsOn = (ctx: Ctx, t: Extract<Track, { type: 'video' }>, s: Segment): Use | undefined => {
  const ids = ctx.project.segments.map((x) => x.id);
  const first = t.during.segment === undefined ? -1 : ids.indexOf(t.during.segment), last = t.during.through === undefined ? -1 : ids.indexOf(t.during.through);
  const k = ctx.done.length, facts = ctx.footage[t.material];
  if (first < 0 || first >= k || last < k || ids[k] !== s.id || !facts || 'error' in facts) return undefined;
  const played = ctx.done.slice(first).reduce((n, x) => n + (x.frames ?? 0), 0) - Math.max(0, t.during.from ?? 0);
  if (played < 0) return undefined;
  const speed = t.speed ?? 1;
  return { material: t.material, in: (t.in ?? 0) + Math.round((played * facts.fps * speed) / ctx.fps), speed, offset: 0, name: '"' + t.id + '"' };
};

/** The clip a following segment follows: the window "clip" names, placed in this segment, or the segment's own footage. */
const useOf = (ctx: Ctx, s: Segment, base: Base, at: string): Use | Problem => {
  const name = s.follow?.clip;
  if (name !== undefined) {
    const t = ctx.project.tracks.find((x): x is Extract<Track, { type: 'video' }> => x.id === name && x.type === 'video');
    if (!t) return error(at + '.clip', 'Segment "' + s.id + '" follows the speech of "' + name + '", which is not a video track of the project.', 'Name the video track (the window) that plays the speaking clip in this segment, or leave "clip" out to follow the segment\'s own footage.', ctx.project.tracks.filter((x) => x.type === 'video').map((x) => x.id));
    const on = runsOn(ctx, t, s);
    if (on) return on;
    if (t.during.segment !== s.id || t.during.phrase !== undefined) return error(at + '.clip', 'Segment "' + s.id + '" follows the speech of "' + name + '", which is not placed in it ("during": { "segment": "' + s.id + '" }).', 'Place the window in this segment, or one that runs on through it ("during": { "segment": "<an earlier segment>", "through": "<this one or a later one>" }), or follow the clip of a window that is.');
    return { material: t.material, in: ctx.starts.get(t.id) ?? t.in ?? 0, speed: t.speed ?? 1, offset: Math.max(0, t.during.from ?? 0), name: '"' + name + '"', track: name };
  }
  const m = 'material' in base ? ctx.project.materials.find((x) => x.id === base.material) : undefined;
  if (!('material' in base) || m?.kind !== 'video') return error(at, 'Segment "' + s.id + '" follows the speech of its own footage, and its base is not a clip.', 'Name the window that speaks in it: "follow": { "clip": "<video track id>" }, or give it "frames".');
  return { material: base.material, in: base.in ?? 0, speed: base.speed ?? 1, offset: 0, name: 'its footage' };
};

/** The heard lines with their numbers (from 1). */
const numbered = (lines: readonly (SaidLine | null)[]): { n: number; line: SaidLine }[] =>
  lines.flatMap((line, i) => (line ? [{ n: i + 1, line }] : []));

/** Where the speech a following segment plays ends in the clip, and where the next line starts (seconds of the clip). */
const speechEnd = (said: SaidClip, until: number | undefined, from: number): { end: number; next?: number } | string => {
  const lines = numbered(said.lines);
  if (until !== undefined) {
    if (until > said.lines.length) return '"until": ' + until + ', and the clip has ' + said.lines.length + ' line' + (said.lines.length === 1 ? '' : 's');
    const last = lines.filter((x) => x.n <= until).pop();
    if (!last) return 'none of its lines 1 to ' + until + ' was heard';
    // What is said next: the next line, or words of no line (the take says more than its lines).
    const after = [lines.find((x) => x.n > until)?.line.at, ...(said.besides ?? []).map(([a]) => a)].filter((t): t is number => t !== undefined && t >= last.line.to - 1e-6);
    return { end: last.line.to, ...(after.length ? { next: Math.min(...after) } : {}) };
  }
  const ends = [...said.words.map((w) => w.end), ...lines.map((x) => x.line.to)].filter((t) => t > from);
  return ends.length ? { end: Math.max(...ends) } : 'it says nothing after ' + s2(from) + ' of the clip, where the segment starts it';
};

/**
 * The second of the clip a use starts at when it follows "from" line n: the line's first word less the lead, and not
 * before the end of what is said before it (the line before, words of no line), so the use plays none of that.
 */
const lineStart = (said: SaidClip, n: number): number | string => {
  if (n > said.lines.length) return '"from": ' + n + ', and the clip has ' + said.lines.length + ' line' + (said.lines.length === 1 ? '' : 's');
  const line = numbered(said.lines).find((x) => x.n >= n)?.line;
  if (!line) return 'none of its lines from ' + n + ' on was heard';
  const before = [...numbered(said.lines).filter((x) => x.n < n).map((x) => x.line.to), ...(said.besides ?? []).map(([, b]) => b)].filter((t) => t <= line.at + 1e-6);
  return Math.max(0, line.at - FOLLOW_LEAD_SECONDS, ...before);
};

/** The frames of a following segment: its clip's speech from where the segment starts it, the tail, the clip's end. */
const followFrames = (ctx: Ctx, s: Segment, base: Base, k: number): { frames: number; start?: { frame: number; track?: string } } | Problem => {
  const at = 'segments[' + k + '].follow';
  const used = useOf(ctx, s, base, at);
  if ('level' in used) return used;
  const facts = ctx.footage[used.material], said = ctx.said[used.material], file = fileOf(ctx, used.material);
  if (!facts || 'error' in facts) return error(at, 'Segment "' + s.id + '" follows the speech of "' + file + '", and the file could not be read' + (facts ? ' (' + facts.error + ')' : '') + '.', 'Put the clip in the project and check its path.');
  if (!said) return error(at, 'Segment "' + s.id + '" follows the speech of "' + file + '", which has no speech receipt: nothing says when it speaks.', 'Give it "frames", or follow a clip made with speech.');
  if (said.basis !== 'measured') ctx.unmeasured.add(file);
  const first = s.follow?.from, begin = first === undefined ? undefined : lineStart(said, first);
  if (typeof begin === 'string') return error(at + '.from', 'Segment "' + s.id + '" follows the speech of "' + file + '" (' + used.name + '), and ' + begin + '.', 'Write "from" as a line of the clip (its speech receipt numbers them from 1), or leave it out and give the frame the clip starts at ("in").');
  if (first !== undefined && s.follow?.until !== undefined && s.follow.until < first) return error(at + '.until', 'Segment "' + s.id + '" follows "' + file + '" from line ' + first + ' until line ' + s.follow.until + ', which is before it.', 'Write "until" as the last line the segment plays: ' + first + ' or later.');
  // Not before the first frame at or after that second: a frame earlier could show the end of the word before.
  const use = begin === undefined ? used : { ...used, in: Math.min(Math.ceil(begin * facts.fps - 1e-6), Math.max(0, facts.frames - 1)) };
  const from = use.in / facts.fps, clipEnd = facts.frames / facts.fps;
  const end = speechEnd(said, s.follow?.until, from);
  if (typeof end === 'string') return error(at, 'Segment "' + s.id + '" follows the speech of "' + file + '" (' + use.name + '), and ' + end + '.', 'Write "until" as a line of the clip that it plays, or give the segment "frames".');
  const frames = (seconds: number, round: (x: number) => number): number => round(((seconds - from) / use.speed) * ctx.fps);
  const tail = s.follow?.tail ?? followTail(ctx.fps);
  const want = Math.min(frames(end.end + (tail / ctx.fps) * use.speed, Math.round), end.next !== undefined ? frames(end.next, (x) => Math.floor(x + 1e-6)) : Infinity, frames(clipEnd, (x) => Math.floor(x + 1e-6)));
  return { frames: use.offset + Math.max(1, frames(end.end, (x) => Math.ceil(x - 1e-6)), want), ...(begin !== undefined ? { start: { frame: use.in, ...(use.track ? { track: use.track } : {}) } } : {}) };
};

/** The source frame a base with "in": "continue" starts at: where the segment before stopped showing the same clip. */
const continued = (ctx: Ctx, s: Segment, k: number, before: { material: string; in: number; frames: number; speed: number } | undefined): number | Problem => {
  const at = 'segments[' + k + '].base.in', mine = 'material' in s.base ? s.base.material : '';
  const facts = ctx.footage[mine];
  if (!before || before.material !== mine) return error(at, 'Segment "' + s.id + '" plays its clip on ("in": "continue") from the segment before, which does not show "' + fileOf(ctx, mine) + '".', 'Write the frame of the clip to start at ("in": 0 for its start, frames of the clip at its own rate), or put it after a segment that shows the same clip.');
  if (!facts || 'error' in facts) return error(at, 'Segment "' + s.id + '" plays "' + fileOf(ctx, mine) + '" on ("in": "continue"), and its frame rate was not read.', 'Put the clip in the project and check its path.');
  return before.in + Math.round((before.frames * facts.fps * before.speed) / ctx.fps);
};

/** The base without the "continue" mark, at the frame it starts. */
const placed = (base: Base, from: number | undefined): Base => {
  if (!('material' in base) || from === undefined) return base;
  const { continues: _c, ...rest } = base;
  return { ...rest, in: from };
};

/**
 * Every following length and every "continue" of a project as plain numbers. footage: what the build read from each
 * video material's file (its rate and length); said: what each clip says (project/said.ts). A segment that cannot be
 * settled keeps what it has (a following segment without "frames" gets 1) and an error says why; a length that
 * follows slots that were asked for, not heard, is said once.
 */
export const settleProject = (project: Project, o: { footage: Readonly<Record<string, FootageInfo>>; said: SaidTable }): Settled => {
  if (!timedBySpeech(project)) return { project, problems: [] };
  const segments: Segment[] = [];
  /** Windows that start at a line ("from" with "clip") or play on ("continues"): the source frame each starts at. */
  const starts = new Map<string, number>();
  const ctx: Ctx = { project, footage: o.footage, said: o.said, fps: project.canvas.fps, unmeasured: new Set(), done: segments, starts };
  const problems: Problem[] = [];
  let before: { material: string; in: number; frames: number; speed: number } | undefined;
  /** Where the segment before stopped each clip it showed or sounded, as footage or in a window: the next source frame. */
  let stopped = new Map<string, number>();
  const rate = (material: string): number | undefined => { const f = o.footage[material]; return f && !('error' in f) ? f.fps : undefined; };
  project.segments.forEach((s, k) => {
    let from: number | undefined;
    if (continues(s.base)) {
      const mine = 'material' in s.base ? s.base.material : '';
      // The segment before showed the clip in a window, not as its footage: the footage plays on from there all the same.
      const got = (!before || before.material !== mine) && stopped.has(mine) ? (stopped.get(mine) as number) : continued(ctx, s, k, before);
      if (typeof got === 'number') from = got; else { problems.push(got); from = 0; }
    }
    const windows = windowsOf(project, s.id);
    // Windows placed earlier that are still on screen ("through"): where each has got to in its clip by now.
    const running = project.tracks.filter((t): t is Window => t.type === 'video' && runsOn(ctx, t, s) !== undefined);
    for (const w of windows) {
      if (w.continues !== true) continue;
      const at = stopped.get(w.material);
      if (at !== undefined) starts.set(w.id, at);
      else problems.push(error('tracks.' + w.id + '.continues', 'The window "' + w.id + '" plays its clip on from the segment before ("continues"), and that segment neither shows nor sounds "' + fileOf(ctx, w.material) + '".', 'Put it after a segment that plays the same clip (as footage or in a window), or remove "continues" and write the frame to start at ("in"), or the line ("follow": { "clip": "' + w.id + '", "from": n } on the segment).'));
    }
    let base = placed(s.base, from);
    let frames = s.frames;
    if (s.follow) {
      if (s.frames !== undefined) problems.push(error('segments[' + k + '].frames', 'Segment "' + s.id + '" has "frames" and "follow": its length is one or the other.', 'Remove "frames" to let the length follow the speech, or remove "follow" to fix it.'));
      if (s.follow.from !== undefined && s.follow.clip !== undefined && windows.some((w) => w.id === s.follow?.clip && w.continues === true)) problems.push(error('segments[' + k + '].follow.from', 'Segment "' + s.id + '" starts the window "' + s.follow.clip + '" at line ' + s.follow.from + ' ("from"), and the window plays on from the segment before ("continues"): it is one or the other.', 'Remove "from" to play the take on without a jump, or remove "continues" from the window to start at the line.'));
      if (s.follow.from !== undefined && s.follow.clip === undefined && continues(s.base)) problems.push(error('segments[' + k + '].follow.from', 'Segment "' + s.id + '" plays its clip on from the segment before ("in": "continue") and also starts it at line ' + s.follow.from + ' ("from"): it is one or the other.', 'Remove "from" to play the clip on without a jump, or remove "in": "continue" to start at the line.'));
      const got = followFrames(ctx, s, base, k);
      if ('level' in got) problems.push(got);
      else {
        frames = got.frames;
        // "from": the use starts at its line, whatever "in" it had.
        if (got.start && got.start.track === undefined) base = placed(base, got.start.frame);
        else if (got.start?.track !== undefined) starts.set(got.start.track, got.start.frame);
      }
      frames ??= 1;
    }
    segments.push({ ...s, base, ...(frames !== undefined ? { frames } : {}) });
    before = 'material' in base && frames !== undefined ? { material: base.material, in: base.in ?? 0, frames, speed: base.speed ?? 1 } : undefined;
    // What this segment plays and where each stops, for a base or a window of the next that plays on.
    const next = new Map<string, number>();
    const stop = (material: string, first: number, shown: number, speed: number): void => { const fps = rate(material); if (fps !== undefined && shown > 0) next.set(material, first + Math.round((shown * fps * speed) / ctx.fps)); };
    const length = frames ?? 0;
    for (const w of windows) stop(w.material, starts.get(w.id) ?? w.in ?? 0, Math.min(length, w.during.to ?? length) - Math.max(0, w.during.from ?? 0), w.speed ?? 1);
    // Counted from the window's own start, as runsOn counts it: no rounding carried from segment to segment.
    for (const t of running) {
      const first = segments.findIndex((x) => x.id === t.during.segment);
      stop(t.material, t.in ?? 0, segments.slice(first).reduce((n, x) => n + (x.frames ?? 0), 0) - Math.max(0, t.during.from ?? 0), t.speed ?? 1);
    }
    if (before) stop(before.material, before.in, before.frames, before.speed);
    stopped = next;
  });
  if (ctx.unmeasured.size) problems.push(warning('segments', 'Lengths follow the speech of ' + [...ctx.unmeasured].join(', ') + ' by the slots its lines were asked for: what the clip really says was not measured, so a length may cut a word or leave air.', 'Run popost video speech-check <project>: the lengths then follow the words heard.'));
  // With the lengths known, what is placed on a line of speech is placed on frames (timeline/lines.ts).
  const tracks = starts.size || project.tracks.some((t) => t.type === 'video' && t.continues)
    ? project.tracks.map((t): Track => {
      if (t.type !== 'video' || !(starts.has(t.id) || t.continues)) return t;
      const { continues: _c, ...rest } = t;
      return starts.has(t.id) ? { ...rest, in: starts.get(t.id) as number } : rest;
    })
    : project.tracks;
  const lines = placeLines({ ...project, segments, tracks }, o);
  return { project: lines.project, problems: [...problems, ...lines.problems] };
};
