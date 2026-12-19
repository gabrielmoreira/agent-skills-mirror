/**
 * The voice's times for a scene: the lines and the words spoken while its segment is on screen, in seconds of the
 * scene's own clock (the time its render(seconds) and its timelines are given). The page puts them in the address of
 * the scene's frame (scenes/x.html#popost-times=<JSON>), so a scene's script can read them as it runs, before its first
 * frame: assets/video/times.js gives them as popostTimes.line(2) or popostTimes.word('price'). When the narration is
 * spoken again the times change, and what a scene brings on at a line moves with it. A video without a voice gives the
 * times of its caption lines; a segment in which nothing is said gets nothing. In a project timed by speech the lines
 * clips say come too, by their beats (popostTimes.beat(9)). A scene written for another length ("planned") gets them
 * on its own clock, as it runs.
 */
import type { Resolved, ResolvedSegment } from '../types';

export interface SceneTimes {
  /** The scene's clock at the end of its segment: the length of the shot when the scene starts with it. */
  seconds: number;
  /** Every line that starts in the segment, in order: the voice's lines, or the caption lines without a voice. */
  lines: { at: number; end: number }[];
  /** Every spoken word (a speaker's token) that starts in the segment, in order. */
  words: { text: string; at: number; end: number }[];
  /** In a project timed by speech: every line a clip says that starts in the segment, by its beat. */
  beats?: { beat: number; at: number; end: number }[];
}

/** What precedes the JSON in the address of a scene's frame. */
export const TIMES_KEY = 'popost-times=';

/** A line that starts this little before its segment (a cut rounded to a frame) still belongs to it. */
const EARLY_SECONDS = 0.2;

/** The span of every caption line, in frames: the first start and the last end of the items of each cue. */
const captionSpans = (r: Resolved): [number, number][] => {
  const spans = new Map<string, [number, number]>();
  for (const item of r.items) {
    if (!item.cue) continue;
    const key = item.cue.track + '#' + item.cue.index, had = spans.get(key);
    spans.set(key, had ? [Math.min(had[0], item.start), Math.max(had[1], item.end)] : [item.start, item.end]);
  }
  return [...spans.values()];
};

/** Seconds a scene base or an overlay adds to its segment's time (its "offset"). */
export const sceneOffset = (seg: ResolvedSegment): number =>
  seg.base.kind === 'scene' ? seg.base.offset ?? 0 : seg.base.kind === 'color' ? 0 : seg.base.overlay?.offset ?? 0;

/** How fast a scene's clock runs against the video's ("planned"); undefined: as fast. */
export const sceneRate = (seg: ResolvedSegment): number | undefined =>
  seg.base.kind === 'scene' ? seg.base.rate : seg.base.kind === 'color' ? undefined : seg.base.overlay?.rate;

/** The scene's clock at frame n of the video: seconds from its segment's start, at its rate, plus its offset. */
export const sceneSeconds = (seg: ResolvedSegment, n: number, fps: number): number => {
  const rate = sceneRate(seg);
  return rate === undefined ? (n - seg.start) / fps + sceneOffset(seg) : ((n - seg.start) / fps) * rate + sceneOffset(seg);
};

export const sceneTimes = (r: Resolved, seg: ResolvedSegment): SceneTimes | undefined => {
  const fps = r.canvas.fps, offset = sceneOffset(seg);
  const seconds = (frame: number): number => Math.round(Math.max(offset, sceneSeconds(seg, frame, fps)) * 1000) / 1000;
  const early = Math.round(EARLY_SECONDS * fps);
  const inside = (frame: number): boolean => frame >= seg.start - early && frame < seg.end;
  const voice = r.speech?.voice ?? [];
  const lines = (voice.length ? voice : captionSpans(r)).filter(([s]) => inside(s)).sort((a, b) => a[0] - b[0]);
  const words = (r.words ?? []).flatMap((w) => w.tokens).filter((t) => inside(t.start)).sort((a, b) => a.start - b.start);
  const beats = (r.said ?? []).filter((l) => l.beat !== undefined && inside(l.start)).sort((a, b) => a.start - b.start);
  if (!lines.length && !words.length && !beats.length) return undefined;
  return {
    seconds: seconds(seg.end),
    lines: lines.map(([s, e]) => ({ at: seconds(s), end: seconds(e) })),
    words: words.map((t) => ({ text: t.text, at: seconds(t.start), end: seconds(t.end) })),
    ...(beats.length ? { beats: beats.map((l) => ({ beat: l.beat as number, at: seconds(l.start), end: seconds(l.end) })) } : {}),
  };
};

/** The address of a scene's frame: its file, and its times when there are any. */
export const sceneAddress = (r: Resolved, seg: ResolvedSegment, src: string): string => {
  const times = sceneTimes(r, seg);
  return times ? src + '#' + TIMES_KEY + encodeURIComponent(JSON.stringify(times)) : src;
};

/** The scene's file without the times: how reports and messages name it. */
export const sceneFileOf = (address: string): string => address.split('#' + TIMES_KEY)[0] ?? address;
