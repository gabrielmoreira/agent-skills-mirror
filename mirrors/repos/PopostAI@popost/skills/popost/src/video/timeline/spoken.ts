/**
 * Every word heard in the video, on the timeline: the tokens of the audio tracks whose material names a words file
 * (timeline/words.ts), and the words measured in the clips that are heard (popost video speech-check wrote them into
 * <clip>.speech.json; compile/words.ts reads them by material id): the footage of a segment, a video track, a bed.
 * A word at t seconds of a clip shown from source frame `in` at `speed` is on frame start + (t - in / clipFps) / speed
 * * fps. Check holds the captions against it (project/check-caption.ts). Pure and DOM-free.
 */
import type { FootageInfo, Project, WordsInfo } from '../types';
import { spanFrames, type Timeline } from './spans';
import { isWordsFile, type PlacedToken, type TrackWords } from './words';
import { tokenize } from '../align/index';

interface Use { material: string; start: number; end: number; in: number; speed: number }

/** Where the project plays a video material with its sound: bases, video tracks and beds that are not muted. */
const clipUses = (project: Project, tl: Timeline): Use[] => {
  const out: Use[] = [];
  project.segments.forEach((s, k) => {
    const base = s.base as { material?: string; in?: number; speed?: number; audio?: unknown } | undefined;
    if (!base || typeof base.material !== 'string' || base.audio === false) return;
    const start = tl.starts[k] ?? 0;
    out.push({ material: base.material, start, end: start + (tl.lengths[k] ?? 0), in: base.in ?? 0, speed: base.speed && base.speed > 0 ? base.speed : 1 });
  });
  for (const t of project.tracks) {
    if (t.type === 'video' && t.audio !== false) {
      const span = t.during ? spanFrames(tl, t.during) : undefined;
      if (span) out.push({ material: t.material, start: span.start, end: span.end, in: t.in ?? 0, speed: t.speed && t.speed > 0 ? t.speed : 1 });
    }
    if (t.type === 'audio' && t.bed) {
      const span = t.during ? spanFrames(tl, t.during) : undefined;
      if (span) out.push({ material: t.material, start: span.start, end: span.end, in: t.in ?? 0, speed: 1 });
    }
  }
  return out;
};

/** The words heard in the video, in time order. A word heard twice at one place (a base under its own bed) is kept once. */
export const spokenTokens = (project: Project, tl: Timeline, tracks: readonly TrackWords[], table: Readonly<Record<string, WordsInfo>>, footage: Readonly<Record<string, FootageInfo>>): PlacedToken[] => {
  const fps = project.canvas.fps;
  const kinds = new Map(project.materials.map((m) => [m.id, m.kind] as const));
  const out: PlacedToken[] = tracks.flatMap((w) => w.tokens ?? []);
  for (const use of clipUses(project, tl)) {
    const file = table[use.material], facts = footage[use.material];
    if (kinds.get(use.material) !== 'video' || !isWordsFile(file) || !facts || 'error' in facts || !(facts.fps > 0)) continue;
    const from = use.in / facts.fps;
    for (const t of file.tokens) {
      const start = use.start + Math.round(((t.start / file.fps - from) / use.speed) * fps);
      const end = Math.max(start + 1, use.start + Math.round(((t.end / file.fps - from) / use.speed) * fps));
      if (end <= use.start || start >= use.end) continue;
      out.push({ text: t.text, key: tokenize(t.text)[0] ?? '', start: Math.max(use.start, start), end: Math.min(use.end, end), confidence: t.confidence });
    }
  }
  const seen = new Set<string>();
  return out.sort((a, b) => a.start - b.start || a.end - b.end).filter((t) => { const k = t.start + ':' + t.key; if (seen.has(k)) return false; seen.add(k); return true; });
};
