/**
 * Where a project's sound effects go, by rule (popost video sfx place). Every effect has a cause on screen: a cue a
 * scene declares (its motion helper, its JSON), a transition of the timeline that no scene cue already marks, or a
 * caption that appears letter by letter or pops in, when the reading says the reference sounds such things. Effects
 * stay few: below the density's level a cue is left silent, near a stronger effect it gives way, and on a spoken line
 * only an impact sounds. A sound is never ahead of its picture: the moment in its file that meets the event ("sync")
 * lands one frame after the event. The sound of a cue name is chosen from the catalogue the same way every time for a
 * project, and a repeated cue rotates through a few takes so that it is not heard as one sample over and over.
 * Pure: the command (commands/sfx.ts) reads the project and writes the result.
 */
import { sha256 } from '../../core/util';
import type { Resolved } from '../types';
import { findSounds, type SfxCatalogue, type SfxSound } from './catalogue';

export type Density = 'low' | 'normal' | 'high';
export const DENSITIES: readonly Density[] = ['low', 'normal', 'high'];

/**
 * The weakest cue (gain 0..1) that still sounds, the gap kept between effects (seconds), how far gains are scaled, and
 * how many effects may start within WINDOW_SECONDS.
 * The scenes' cues lie near 0.3 (ticks, typing), 0.45 (swish, draw, shimmer), 0.5 (whoosh, click) and 0.6-0.7 (pop,
 * glitch, impact): low keeps each shot's main move and the transitions, normal adds the lighter moves, high every tick.
 */
export const DENSITY: Readonly<Record<Density, { least: number; gap: number; scale: number; most: number }>> = {
  low: { least: 0.5, gap: 0.8, scale: 0.7, most: 5 },
  normal: { least: 0.4, gap: 0.4, scale: 0.85, most: 8 },
  high: { least: 0, gap: 0.2, scale: 1, most: 10 },
};
/** "most" effects at most start within this many seconds (the sound check warns past ten: sfx/levels.ts). */
export const WINDOW_SECONDS = 10;
/** Light arrives before sound: an effect meets its picture this many frames after it, never before. */
export const LAG_FRAMES = 1;
/** A repeated cue rotates through at most this many takes. */
export const TAKES = 3;
/** The gain of a transition's or a caption's sound (0..1), where nothing declares one. */
const TRANSITION_GAIN = 0.6;
const CAPTION_GAIN = 0.45;
/** A cue at least this strong takes its sound from the louder half of its takes. */
const STRONG = 0.7;
/** A scene cue marks the transition it falls in (the scene sounds the move) only from this weight on: a tick or typing does not stand for a move across the frame. */
const MARKS = 0.4;

/** What a transition sounds like by its kind; a soft change (fade, dissolve, blur) has no cause for a sound. */
const TRANSITION_CUE: Readonly<Record<string, string | undefined>> = { slide: 'whoosh', wipe: 'whoosh', whip: 'whoosh', zoom: 'whoosh', spin: 'whoosh', glitch: 'glitch', flash: 'impact', shake: 'impact' };

/** An event that may get a sound: its frame, its cue name, its weight, and where it comes from. */
export interface Candidate { frame: number; cue: string; gain: number; from: 'scene' | 'transition' | 'caption'; what: string; /** How long the event lasts, when known (a transition, a typed line). */ seconds?: number }
export interface Placed extends Candidate { at: number; sound: string; db: number; seconds: number }
export interface Skipped extends Candidate { why: 'quiet' | 'soft' | 'gap' | 'busy' | 'speech' | 'no-sound' | 'marked' | 'late'; note?: string }

/** The cues of the scenes, as popost video scene cues lists them. */
export interface SceneCueIn { frame: number; cue: string; gain: number; segment: string; effect?: string }

/**
 * The candidates of a resolved project: the scenes' cues; each transition no scene cue already marks (within its
 * frames, with a cue of a move that sounds at the density: least is its weakest gain); the captions whose entrance types
 * or pops, when sounded names that cue ('type', 'pop').
 */
export const candidatesOf = (r: Resolved, cues: readonly SceneCueIn[], sounded: ReadonlySet<string>, least = 0): { candidates: Candidate[]; skipped: Skipped[] } => {
  const marks = Math.max(MARKS, least);
  const candidates: Candidate[] = cues.map((c) => ({ frame: c.frame, cue: c.cue, gain: c.gain, from: 'scene', what: c.segment + (c.effect ? ' ' + c.effect : '') }));
  const skipped: Skipped[] = [];
  for (const s of r.segments) {
    const t = s.transition;
    if (!t) continue;
    const mid = t.a + Math.floor(t.frames / 2), cue = TRANSITION_CUE[t.kind];
    const c: Candidate = { frame: mid, cue: cue ?? t.kind, gain: TRANSITION_GAIN, from: 'transition', what: t.kind + ' into ' + s.id, seconds: t.frames / r.canvas.fps };
    if (!cue) skipped.push({ ...c, why: 'soft' });
    else if (cues.some((x) => x.gain >= marks && x.frame >= t.a - 2 && x.frame <= t.a + t.frames + 2)) skipped.push({ ...c, why: 'marked', note: 'a scene cue already marks it' });
    else candidates.push(c);
  }
  for (const it of r.items) {
    if (!it.cue) continue;
    const typed = it.reveal === 'words' || it.enter.preset === 'type', popped = it.enter.preset === 'pop';
    const cue = typed ? 'type' : popped ? 'pop' : undefined;
    const seconds = (typed && it.reveal === 'words' ? it.end - it.start : it.enter.frames) / r.canvas.fps;
    if (cue && sounded.has(cue)) candidates.push({ frame: it.start, cue, gain: CAPTION_GAIN, from: 'caption', what: it.cue.track + '#' + it.cue.index, ...(seconds > 0 ? { seconds } : {}) });
  }
  return { candidates: candidates.sort((a, b) => a.frame - b.frame), skipped };
};

const seeded = (seed: string, key: string): number => parseInt(sha256(seed + '|' + key).slice(0, 8), 16);
const poolKey = (cue: string, gain: number): string => cue + (gain >= STRONG ? '+' : '-');

/**
 * The takes of a cue name for a project: the catalogue's sounds of that cue that fit the length of the event (when it
 * is known and two or more do), else the softer half for a light cue and the louder half for a strong one (when that
 * leaves two or more to rotate); up to TAKES of them from a place the project's seed picks.
 */
export const takesOf = (cat: SfxCatalogue, cue: string, gain: number, seed: string, seconds?: number, preferred: readonly SfxSound[] = []): SfxSound[] => {
  // Sounds of the same kind preferred to the catalogue's (taken from the reference) go first, rotated in time order.
  const mine = preferred.filter((s) => s.cues.includes(cue));
  if (mine.length) return mine.slice(0, TAKES);
  const all = findSounds(cat, { cue }).sort((a, b) => a.loudness.lufs - b.loudness.lufs || a.id.localeCompare(b.id));
  if (all.length <= 1) return all;
  const fitting = seconds === undefined ? [] : all.filter((s) => s.fitsSeconds !== undefined && seconds >= s.fitsSeconds[0] && seconds <= s.fitsSeconds[1]);
  const half = Math.ceil(all.length / 2), byWeight = gain >= STRONG ? all.slice(all.length - half) : all.slice(0, half);
  const pool = fitting.length >= 2 ? fitting : byWeight.length >= 2 ? byWeight : all;
  const start = seeded(seed, poolKey(cue, gain) + (fitting.length >= 2 ? '~' + seconds?.toFixed(1) : '')) % pool.length;
  return Array.from({ length: Math.min(TAKES, pool.length) }, (_v, i) => pool[(start + i) % pool.length] as SfxSound);
};

/** Whether one more effect at frame would make more than most start within a window of frames. */
const crowded = (frames: readonly number[], frame: number, window: number, most: number): boolean => {
  const all = [...frames, frame];
  return all.some((s) => s <= frame && frame < s + window && all.filter((f) => f >= s && f < s + window).length > most);
};

const overlaps = (a: number, b: number, spans: readonly (readonly [number, number])[]): boolean => spans.some(([s, e]) => Math.min(e, b) > Math.max(s, a));
const startOf = (frame: number, s: SfxSound, fps: number): number => Math.max(0, frame + LAG_FRAMES - Math.round(s.sync * fps));
const spanOf = (at: number, s: SfxSound, fps: number): number => at + Math.max(1, Math.round(s.seconds * fps));

export interface PlanInput {
  fps: number;
  total: number;
  candidates: readonly Candidate[];
  /** Frames on which someone speaks (the voice-over's lines, the lines people say in clips). */
  speech: readonly (readonly [number, number])[];
  catalogue: SfxCatalogue;
  /** Keeps the choice of sounds the same for a project from one run to the next. */
  seed: string;
  density: Density;
  /** Sounds used before the catalogue's for their cue (--prefer reference). */
  preferred?: readonly SfxSound[];
}

/** The effects to place and the candidates left silent, each with why. */
export const planEffects = (o: PlanInput): { placed: Placed[]; skipped: Skipped[] } => {
  const d = DENSITY[o.density], gap = Math.round(d.gap * o.fps), window = WINDOW_SECONDS * o.fps;
  const skipped: Skipped[] = [], kept: Candidate[] = [];
  // The strongest first: a weaker event near a stronger one gives way to it.
  for (const c of [...o.candidates].sort((a, b) => b.gain - a.gain || a.frame - b.frame)) {
    if (c.gain < d.least) { skipped.push({ ...c, why: 'quiet' }); continue; }
    const takes = takesOf(o.catalogue, c.cue, c.gain, o.seed, c.seconds, o.preferred), first = takes[0];
    if (!first) { skipped.push({ ...c, why: 'no-sound', note: 'no sound of the catalogue serves "' + c.cue + '"' }); continue; }
    const near = kept.find((k) => Math.abs(k.frame - c.frame) < gap);
    if (near) { skipped.push({ ...c, why: 'gap', note: 'within ' + (Math.abs(near.frame - c.frame) / o.fps).toFixed(2) + ' s of the ' + near.cue + ' at ' + (near.frame / o.fps).toFixed(2) + ' s' }); continue; }
    const at = startOf(c.frame, first, o.fps);
    if (at >= o.total) { skipped.push({ ...c, why: 'late' }); continue; }
    // Any of its takes may play here: the longest decides whether it reaches a spoken line.
    const longest = takes.reduce((a, b) => (b.seconds > a.seconds ? b : a), first);
    if (c.cue !== 'impact' && overlaps(at, spanOf(at, longest, o.fps), o.speech)) { skipped.push({ ...c, why: 'speech' }); continue; }
    // The stretch of WINDOW_SECONDS around it that is fullest already: a weaker event gives way where the effects crowd.
    if (crowded(kept.map((k) => k.frame), c.frame, window, d.most)) { skipped.push({ ...c, why: 'busy', note: 'already ' + d.most + ' effects within ' + WINDOW_SECONDS + ' s' }); continue; }
    kept.push(c);
  }
  // In time order, each repeat of a cue takes the next take; the gain from the cue's weight and the density.
  const uses = new Map<string, number>();
  const placed = kept.sort((a, b) => a.frame - b.frame).map((p): Placed => {
    // Sounds preferred for a cue rotate by the cue alone; the catalogue's by the cue and the weight (its pools differ).
    const key = o.preferred?.some((s) => s.cues.includes(p.cue)) ? p.cue : poolKey(p.cue, p.gain), n = uses.get(key) ?? 0;
    uses.set(key, n + 1);
    const takes = takesOf(o.catalogue, p.cue, p.gain, o.seed, p.seconds, o.preferred), s = takes[n % takes.length] as SfxSound;
    const at = startOf(p.frame, s, o.fps), onSpeech = overlaps(at, spanOf(at, s, o.fps), o.speech);
    const db = Math.round((20 * Math.log10(Math.max(0.05, p.gain * d.scale)) + (onSpeech ? s.underVoiceDb : 0)) * 10) / 10;
    return { ...p, at, sound: s.id, db, seconds: s.seconds };
  });
  return { placed, skipped: skipped.sort((a, b) => a.frame - b.frame) };
};
