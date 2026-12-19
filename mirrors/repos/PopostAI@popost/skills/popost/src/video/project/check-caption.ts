/**
 * Checks of caption tracks: every cue's span and text, its length against the track's entrance and exit, the spans
 * of its text, and the cues' order (in time, not overlapping: one box shows one caption at a time). A track that
 * follows the words: the sound it follows, and each cue's text against the words spoken during it. Every track: its
 * cues against where their words are heard in the whole video (the voice and the speaking clips).
 */
import type { CaptionCue, CaptionTrack, Problem } from '../types';
import type { SpanFrames } from '../timeline/spans';
import type { PlacedToken, TrackWords } from '../timeline/words';
import { tokenize } from '../align/index';
import { cueWords } from '../timeline/cue-words';
import { checkBox, error, motionLength, warning, type CheckContext } from './check-common';
import { checkSpan } from './check-span';
import { checkSpans, checkTextStyle } from './check-look';
import { captionWords } from './check-words';

interface Placed { n: number; cue: CaptionCue; frames: SpanFrames }

/** Below this share of its words heard during it, a cue's word times are mostly guesses. */
const MATCHED = 0.5;

const matchProblems = (ctx: CaptionCtx, cue: CaptionCue, n: number, frames: SpanFrames): Problem[] => {
  const tokens = ctx.words?.tokens;
  if (!tokens || frames.end <= frames.start) return [];
  const at = ctx.at + '.cues[' + n + ']';
  const range = 'frames ' + frames.start + '..' + (frames.end - 1);
  const m = cueWords(cue.text, frames.start, frames.end, tokens);
  const anchor = 'anchor the cue on its own words with "during": { "phrase": "' + cue.text.trim() + '" }';
  if (!m.heard)
    return [warning(at + '.during', 'No words of audio track "' + (ctx.words?.track ?? '') + '" are spoken during cue ' + n + ' (' + range + '), so its tokens share its frames evenly.', 'Place the cue where its words are spoken: ' + anchor + '.')];
  if (m.matchedShare < MATCHED)
    return [warning(at + '.text', 'Cue ' + n + ' ("' + cue.text + '") matches only ' + Math.round(m.matchedShare * 100) + '% of the words spoken during it (' + range + ': "' + m.heard + '"), so the times of its other tokens are guesses.',
      'Check that the cue covers where its words are spoken: ' + anchor + ', or correct "from" and "to". A misheard name alone is fine.')];
  return [];
};

const cueProblems = (ctx: CaptionCtx, cue: CaptionCue, n: number): { problems: Problem[]; placed?: Placed } => {
  const at = ctx.at + '.cues[' + n + ']';
  const what = 'Cue ' + n + ' of caption track "' + ctx.t.id + '"';
  const span = checkSpan(ctx.check, cue.during, at + '.during', what);
  const out = [...span.problems];
  if (cue.text.trim() === '') out.push(error(at + '.text', what + ' has no text.', 'Write the words of the caption, or remove the cue.'));
  const spans = cue.spans ?? (typeof ctx.t.style === 'object' ? ctx.t.style.spans : undefined);
  out.push(...checkSpans(spans, cue.text, cue.spans ? at + '.spans' : ctx.at + '.style.spans', what));
  const ok = !span.problems.some((p) => p.level === 'error');
  const frames = ok ? span.frames : undefined;
  const len = frames ? frames.end - frames.start : 0;
  if (frames && len > 0 && len < ctx.motion)
    out.push(error(at + '.during', what + ' is on screen for ' + len + ' frames, shorter than the track\'s entrance and exit together (' + ctx.motion + ' frames).',
      'Make the cue at least ' + ctx.motion + ' frames long, or set shorter "frames" on the track\'s enter or exit.'));
  if (frames && cue.text.trim() !== '') out.push(...matchProblems(ctx, cue, n, frames));
  return { problems: out, ...(frames && len > 0 ? { placed: { n, cue, frames } } : {}) };
};

interface CaptionCtx { check: CheckContext; t: CaptionTrack; at: string; motion: number; words?: TrackWords }

/** "to" that would end a cue at absolute frame end, counted from the start of the cue's own segment. */
const toFor = (ctx: CheckContext, cue: CaptionCue, end: number): number => end - (ctx.tl.starts[ctx.tl.index.get(cue.during.segment ?? '') ?? 0] ?? 0);

const orderProblems = (ctx: CaptionCtx, placed: readonly Placed[]): Problem[] =>
  placed.flatMap((p, j) => {
    const prev = placed[j - 1];
    if (!prev) return [];
    const at = ctx.at + '.cues[' + p.n + '].during';
    const range = (x: Placed): string => 'frames ' + x.frames.start + '..' + (x.frames.end - 1);
    if (p.frames.start < prev.frames.start)
      return [error(at, 'Cue ' + p.n + ' (' + range(p) + ') starts before cue ' + prev.n + ' (' + range(prev) + ') of "' + ctx.t.id + '"; cues must be in time order.',
        'Move cue ' + p.n + ' before cue ' + prev.n + ' in the list, or correct its ' + (p.cue.during.phrase === undefined ? '"from"' : '"phrase" or "occurrence"') + '.')];
    if (p.frames.start < prev.frames.end)
      return [error(at, 'Cue ' + p.n + ' (' + range(p) + ') overlaps cue ' + prev.n + ' (' + range(prev) + ') of "' + ctx.t.id + '"; one box shows one caption at a time.',
        prev.cue.during.phrase === undefined
          ? 'End cue ' + prev.n + ' earlier ("to": ' + toFor(ctx.check, prev.cue, p.frames.start) + ' in segment "' + prev.cue.during.segment + '"), or start cue ' + p.n + ' later.'
          : 'Shorten the "hold" of cue ' + prev.n + ' or the "lead" of cue ' + p.n + ' by ' + (prev.frames.end - p.frames.start) + ' frames together.')];
    return [];
  });

/** A caption is off its words when they are heard more than this far from where it is shown (seconds). */
const DRIFT_SECONDS = 0.5;
/** This many cues in a row off their words is a caption track laid on the wrong clock, not a misheard word. */
const DRIFT_RUN = 3;

interface Drift { n: number; cue: CaptionCue; frames: SpanFrames; heard: { start: number; end: number } }

/** How many units of a, in order, are in b (the longest common subsequence). */
const inOrder = (a: readonly string[], b: readonly string[]): number => {
  let prev = new Array<number>(b.length + 1).fill(0);
  for (const x of a) {
    const row = [0];
    b.forEach((y, j) => row.push(x === y ? (prev[j] ?? 0) + 1 : Math.max(prev[j + 1] ?? 0, row[j] ?? 0)));
    prev = row;
  }
  return prev[b.length] ?? 0;
};

/**
 * Where the words of a text are heard: the window of as many tokens that says it (one unit in four may differ: a
 * recogniser mishears a word now and then; a text of two or three units must be said whole), nearest to frame `near`.
 * Undefined when no window does.
 */
const heardAt = (tokens: readonly PlacedToken[], units: readonly string[], near: number): { start: number; end: number } | undefined => {
  const need = units.length - Math.floor(units.length / 4);
  let best: { start: number; end: number } | undefined;
  for (let k = 0; k + units.length <= tokens.length; k++) {
    const first = tokens[k] as PlacedToken, last = tokens[k + units.length - 1] as PlacedToken;
    if (best && Math.abs(first.start - near) >= Math.abs(best.start - near)) continue;
    if (inOrder(units, tokens.slice(k, k + units.length).map((t) => t.key)) >= need) best = { start: first.start, end: last.end };
  }
  return best;
};

/**
 * The cues that are shown away from where their words are heard, against every word heard in the video (the voice's
 * words file and the words measured in the speaking clips): a cue whose words are not heard while it is shown, and are
 * heard elsewhere. A cue whose words are heard nowhere (a title, a translation) is not held to anything.
 */
const driftsOf = (ctx: CaptionCtx, placed: readonly Placed[]): { drifts: Drift[]; inPlace: Set<number> } => {
  const tokens = ctx.check.spoken ?? [], slack = Math.round(DRIFT_SECONDS * ctx.check.fps);
  const drifts: Drift[] = [], inPlace = new Set<number>();
  if (!tokens.length) return { drifts, inPlace };
  for (const p of placed) {
    const units = tokenize(p.cue.text);
    if (units.length < 2) continue;
    const heard = heardAt(tokens, units, p.frames.start);
    if (!heard) continue;
    // On its words: it starts with them, or is on screen for at least half of the time they are heard.
    const shared = Math.min(heard.end, p.frames.end) - Math.max(heard.start, p.frames.start);
    if (Math.abs(heard.start - p.frames.start) <= slack || shared * 2 >= heard.end - heard.start) inPlace.add(p.n);
    else drifts.push({ n: p.n, cue: p.cue, frames: p.frames, heard });
  }
  return { drifts, inPlace };
};

/**
 * Captions shown away from their words. One cue alone is a warning (a line said twice, a misheard sentence). Three in
 * a row, with no cue between them that sits on its words, is an error: the track was laid on another clock than the
 * sound (frames scaled by hand over a video whose shots were lengthened), and the render would show it out of step.
 */
const driftProblems = (ctx: CaptionCtx, placed: readonly Placed[]): Problem[] => {
  const { drifts, inPlace } = driftsOf(ctx, placed);
  if (!drifts.length) return [];
  const s = (frame: number): string => (frame / ctx.check.fps).toFixed(2);
  const says = (d: Drift): string => 'Cue ' + d.n + ' ("' + d.cue.text + '") of "' + ctx.t.id + '" is shown at ' + s(d.frames.start) + '-' + s(d.frames.end) + ' s, and its words are heard at ' + s(d.heard.start) + '-' + s(d.heard.end) + ' s (' + (d.heard.start >= d.frames.start ? '+' : '-') + s(Math.abs(d.heard.start - d.frames.start)) + ' s)';
  const runs: Drift[][] = [];
  drifts.forEach((d, j) => {
    const prev = drifts[j - 1], run = runs[runs.length - 1];
    const broken = !prev || placed.some((p) => p.n > prev.n && p.n < d.n && inPlace.has(p.n));
    if (run && !broken) run.push(d); else runs.push([d]);
  });
  return runs.flatMap((run): Problem[] => {
    const first = run[0] as Drift, last = run[run.length - 1] as Drift;
    const to = toFor(ctx.check, first.cue, first.heard.end), from = to - (first.heard.end - first.heard.start);
    if (run.length >= DRIFT_RUN)
      return [error(ctx.at + '.cues[' + first.n + '].during', says(first) + '. ' + run.length + ' cues in a row (' + first.n + ' to ' + last.n + ') are off the words they show: the captions are on another clock than the sound.',
        'Lay every cue where its words are heard (cue ' + first.n + ': "from": ' + from + ', "to": ' + to + ' in segment "' + (first.cue.during.segment ?? '') + '"). A fill draws them there itself: popost video template fill with "captionShow": "all" in the fill places every line where it is said, in the clips and in the voice-over. Never scale caption frames by hand.')];
    return run.map((d) => warning(ctx.at + '.cues[' + d.n + '].during', says(d) + '.', 'Check the cue against the sound at that time; move it where its words are heard, or leave it if the line is meant to stand there.'));
  });
};

/** A 'type' entrance whose characters follow the words (reveal) takes none of the cue's frames. */
const enterLength = (t: CaptionTrack, fps: number): number => (t.reveal === 'words' && t.enter?.preset === 'type' ? 0 : motionLength(t.enter, fps));

export const checkCaption = (check: CheckContext, t: CaptionTrack, i: number): Problem[] => {
  const at = 'tracks[' + i + ']';
  const source = captionWords(check, t, at);
  const ctx: CaptionCtx = { check, t, at, motion: enterLength(t, check.fps) + motionLength(t.exit, check.fps), ...(source.words ? { words: source.words } : {}) };
  const cues = t.cues.map((cue, n) => cueProblems(ctx, cue, n));
  return [
    ...checkBox(t.box, t.id, at),
    ...checkTextStyle(check, t.style, undefined, at + '.style', 'Caption track "' + t.id + '"'),
    ...source.problems,
    ...cues.flatMap((c) => c.problems),
    ...orderProblems(ctx, cues.flatMap((c) => (c.placed ? [c.placed] : []))),
    ...driftProblems(ctx, cues.flatMap((c) => (c.placed ? [c.placed] : []))),
  ];
};
