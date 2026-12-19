/**
 * Spans placed by a line a clip says ("beat", or "line" and "of"; types.ts Span), turned into spans placed by a segment
 * once the lengths are settled (timeline/follow.ts). A line is where the play of the clip that says it shows it: a
 * segment's footage or a window, through its "in" and speed as footage is mapped (types.ts header), from the first
 * frame it is heard to the last, minus lead and plus hold. "beat" finds the line in whichever clip says it, in the
 * first play that shows it; "line" with "of" is the n-th line of the clip that segment or window plays. A line that was
 * not heard is placed at the slot it was asked for, and one warning says so. A caption never runs into the next one.
 */
import type { CaptionCue, FootageInfo, Problem, Project, ResolvedSaid, Span, Track } from '../types';
import { error, warning } from '../project/check-common';
import { spanFrames, timelineOf, type Timeline } from './spans';
import type { SaidLine, SaidTable } from './follow';

/** One play of a clip on the timeline: what names it, its frames, its first source frame, speed and the clip's rate. */
interface Play { name: string; material: string; start: number; end: number; in: number; speed: number; fps: number }

export const isLineSpan = (s: Span | undefined): boolean => s !== undefined && s.phrase === undefined && (s.beat !== undefined || s.line !== undefined);

/** Whether any item, cue or sound of the project is placed by a line. */
export const hasLineSpans = (project: Project): boolean =>
  project.tracks.some((t) => (t.type === 'caption' ? t.cues.some((c) => isLineSpan(c.during)) : isLineSpan(t.during)));

const factsOf = (footage: Readonly<Record<string, FootageInfo>>, id: string): { fps: number } | undefined => {
  const f = footage[id];
  return f && !('error' in f) && f.fps > 0 ? f : undefined;
};

/** Every play of a clip: the footage of the segments and the windows placed in them, in the order of the timeline. */
const playsOf = (project: Project, tl: Timeline, footage: Readonly<Record<string, FootageInfo>>): Play[] => {
  const out: Play[] = [];
  project.segments.forEach((s, k) => {
    const f = 'material' in s.base ? factsOf(footage, s.base.material) : undefined;
    if (!f || !('material' in s.base)) return;
    const start = tl.starts[k] ?? 0;
    out.push({ name: s.id, material: s.base.material, start, end: start + (tl.lengths[k] ?? 0), in: s.base.in ?? 0, speed: s.base.speed ?? 1, fps: f.fps });
  });
  for (const t of project.tracks) {
    const f = t.type === 'video' ? factsOf(footage, t.material) : undefined;
    const span = t.type === 'video' && !isLineSpan(t.during) ? spanFrames(tl, t.during) : undefined;
    if (t.type === 'video' && f && span) out.push({ name: t.id, material: t.material, start: span.start, end: span.end, in: t.in ?? 0, speed: t.speed ?? 1, fps: f.fps });
  }
  return out.sort((a, b) => a.start - b.start);
};

interface Ctx { project: Project; tl: Timeline; plays: Play[]; said: SaidTable; fps: number; unheard: Set<string>; problems: Problem[] }

/** The frames on which a play shows a line, inside the play; undefined when it shows none of it. */
const shown = (ctx: { fps: number }, p: Play, line: SaidLine): [number, number] | undefined => {
  const at = (t: number): number => p.start + Math.round(((t - p.in / p.fps) / p.speed) * ctx.fps);
  const a = Math.max(p.start, at(line.at)), b = Math.min(p.end, at(line.to));
  return b > a ? [a, b] : undefined;
};

/** A line of a clip: heard, else the slot it was asked for (noted once). */
const lineAt = (ctx: Ctx, material: string, i: number, what: string): SaidLine | undefined => {
  const said = ctx.said[material];
  const line = said?.lines[i] ?? said?.asked[i] ?? undefined;
  if (line && !said?.lines[i]) ctx.unheard.add(what);
  return line;
};

/** The frames of a line span on the timeline (before lead and hold), or a problem. */
const lineFrames = (ctx: Ctx, span: Span, at: string, what: string): [number, number] | Problem => {
  if (span.line !== undefined) {
    const p = ctx.plays.find((x) => x.name === span.of);
    if (!p) return error(at + '.of', what + ' is placed on line ' + span.line + ' of "' + (span.of ?? '') + '", which is no segment with footage and no window of the project.', 'Write "of": the id of the segment or the video track whose clip says the line, or use "beat".', ctx.plays.map((x) => x.name));
    const said = ctx.said[p.material];
    if (!said || span.line > said.lines.length) return error(at + '.line', what + ' is placed on line ' + span.line + ' of the clip of "' + p.name + '", which ' + (said ? 'has ' + said.lines.length + ' line' + (said.lines.length === 1 ? '' : 's') : 'has no speech receipt') + '.', 'Write the number of a line of that clip (from 1, in the order of its speech receipt).');
    const line = lineAt(ctx, p.material, span.line - 1, 'line ' + span.line + ' of "' + p.name + '"');
    const frames = line ? shown(ctx, p, line) : undefined;
    return frames ?? error(at, what + ' is placed on line ' + span.line + ' of the clip of "' + p.name + '", which that play does not show.', 'Lengthen the segment until the line is heard (a length that follows speech does), or anchor it to a line it shows.');
  }
  const beat = span.beat as number;
  const saying = Object.entries(ctx.said).filter(([, s]) => [...s.lines, ...s.asked].some((l) => l?.beat === beat));
  for (const p of ctx.plays) {
    const i = (ctx.said[p.material]?.asked ?? []).findIndex((l, j) => (ctx.said[p.material]?.lines[j] ?? l)?.beat === beat);
    if (i < 0 || (span.of !== undefined && span.of !== p.name)) continue;
    const line = lineAt(ctx, p.material, i, 'beat ' + beat);
    const frames = line ? shown(ctx, p, line) : undefined;
    if (frames) return frames;
  }
  const files = saying.map(([id]) => ctx.project.materials.find((m) => m.id === id)?.file ?? id);
  return error(at + '.beat', what + ' is placed on beat ' + beat + (files.length ? ', which "' + files.join('", "') + '" says, and no segment or window shows that line' + (span.of ? ' in "' + span.of + '"' : '') + '.' : ', and no clip of the project says it (the speech receipts name its beats).'),
    files.length ? 'Lengthen the segment that plays it (a length that follows speech does), or place the item by "segment" and frames.' : 'Use the beat of a line a clip says, or place it by "segment" and frames.');
};

/** A span on frames start .. end-1 of the video as a span of the segment it starts in. */
const segmentSpan = (ctx: Ctx, start: number, end: number): Span => {
  const k = Math.max(0, ctx.tl.starts.findLastIndex((s) => s <= Math.max(0, start)));
  const s0 = ctx.tl.starts[k] ?? 0;
  return { segment: ctx.project.segments[k]?.id ?? '', from: start - s0, to: end - s0 };
};

/** A line span placed: [start, end) of the video with its lead and hold, or the span as it was when it cannot be. */
const place = (ctx: Ctx, span: Span, at: string, what: string): [number, number] | undefined => {
  const got = lineFrames(ctx, span, at, what);
  if (!Array.isArray(got)) { ctx.problems.push(got); return undefined; }
  return [Math.max(0, got[0] - (span.lead ?? 0)), Math.min(ctx.tl.total, got[1] + (span.hold ?? 0))];
};

/** The cues of a caption track placed: a line cue ends where the next cue starts at the latest. */
const placeCues = (ctx: Ctx, cues: readonly CaptionCue[], at: string): CaptionCue[] => {
  const frames = cues.map((c, i) => (isLineSpan(c.during) ? place(ctx, c.during, at + '[' + i + '].during', 'Cue ' + i + ' ("' + c.text.slice(0, 24) + '")') : undefined));
  const startOf = (i: number): number | undefined => frames[i]?.[0] ?? (cues[i] && !isLineSpan(cues[i]?.during) ? spanFrames(ctx.tl, cues[i]?.during as Span)?.start : undefined);
  return cues.map((c, i) => {
    const f = frames[i];
    if (!f) return c;
    const next = startOf(i + 1);
    const end = next !== undefined && next > f[0] ? Math.min(f[1], next) : f[1];
    return { ...c, during: segmentSpan(ctx, f[0], Math.max(f[0] + 1, end)) };
  });
};

const placeTrack = (ctx: Ctx, t: Track, k: number): Track => {
  const at = 'tracks[' + k + ']';
  if (t.type === 'caption') return t.cues.some((c) => isLineSpan(c.during)) ? { ...t, cues: placeCues(ctx, t.cues, at + '.cues') } : t;
  if (!isLineSpan(t.during)) return t;
  const f = place(ctx, t.during as Span, at + '.during', '"' + t.id + '"');
  return f ? { ...t, during: segmentSpan(ctx, f[0], Math.max(f[0] + 1, f[1])) } as Track : t;
};

/** Every heard line of the clips where a play shows it, in timeline frames, in a project whose lengths are settled. */
export const heardLines = (project: Project, footage: Readonly<Record<string, FootageInfo>>, said: SaidTable): ResolvedSaid[] => {
  const tl = timelineOf(project), fps = project.canvas.fps;
  return playsOf(project, tl, footage).flatMap((p) => (said[p.material]?.lines ?? []).flatMap((line, j): ResolvedSaid[] => {
    const f = line ? shown({ fps }, p, line) : undefined;
    return f && line ? [{ play: p.name, line: j + 1, ...(line.beat !== undefined ? { beat: line.beat } : {}), start: f[0], end: f[1] }] : [];
  }));
};

/** Every line span of a project whose lengths are settled, as a span of a segment. footage: the clips' rates. */
export const placeLines = (project: Project, o: { footage: Readonly<Record<string, FootageInfo>>; said: SaidTable }): { project: Project; problems: Problem[] } => {
  if (!hasLineSpans(project)) return { project, problems: [] };
  const tl = timelineOf(project);
  const ctx: Ctx = { project, tl, plays: playsOf(project, tl, o.footage), said: o.said, fps: project.canvas.fps, unheard: new Set(), problems: [] };
  const tracks = project.tracks.map((t, k) => placeTrack(ctx, t, k));
  if (ctx.unheard.size) ctx.problems.push(warning('tracks', 'Placed at the slot its line was asked for, because the clip was not heard saying it: ' + [...ctx.unheard].join(', ') + '.', 'Listen to the clip; when the line is really missing, leave its caption out or say so in the delivery notes. popost video speech-check measures clips that were not heard yet.'));
  return { project: { ...project, tracks }, problems: ctx.problems };
};
