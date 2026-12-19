/**
 * Checks of tracks: spans, boxes, entrance and exit lengths, text, look, material references; caption tracks in
 * check-caption.ts.
 */
import type { AudioTrack, Problem, VideoTrack, VisualTrack } from '../types';
import type { SpanFrames } from '../timeline/spans';
import { checkBox, error, materialRef, motionLength, warning, type CheckContext } from './check-common';
import { checkSpan } from './check-span';
import { checkPlay, silentBedProblems } from './check-footage';
import { checkLook, checkTextStyle } from './check-look';
import { checkCaption } from './check-caption';
import { checkMoves } from './check-moves';

export { MIN_TEXT_SIZE } from './check-look';

const checkMotion = (ctx: CheckContext, t: VisualTrack, at: string, frames: SpanFrames | undefined): Problem[] => {
  const out: Problem[] = [];
  for (const phase of ['enter', 'exit'] as const)
    if (t[phase]?.preset === 'type' && t.type !== 'text')
      out.push(error(at + '.' + phase + '.preset', '"type" reveals characters, so it only works on text items; "' + t.id + '" is ' + (t.type === 'image' ? 'an ' : 'a ') + t.type + ' item.', 'Use "fade", "pop", "scale-in", "slide", "wipe" or "blur".', ['none', 'fade', 'pop', 'scale-in', 'slide', 'wipe', 'blur']));
  const enter = motionLength(t.enter, ctx.fps);
  const exit = motionLength(t.exit, ctx.fps);
  const len = frames ? frames.end - frames.start : 0;
  if (frames && len > 0 && enter + exit > len)
    out.push(error(at + (t.enter ? '.enter' : '.exit'), 'The entrance (' + enter + ' frames) and exit (' + exit + ' frames) of "' + t.id + '" together are longer than the item, which is on screen for ' + len + ' frames.', 'Set shorter "frames" on enter or exit (together at most ' + len + '), or lengthen the span.'));
  return out;
};

const checkVideo = (ctx: CheckContext, t: VideoTrack, at: string, frames: SpanFrames | undefined): Problem[] => {
  const ref = materialRef(ctx, t.material, at + '.material', 'video', 'video item "' + t.id + '"');
  return ref.length > 0 ? ref : checkPlay(ctx, t, t.material, at, 'Video item "' + t.id + '"', frames);
};

const checkVisual = (ctx: CheckContext, t: VisualTrack, i: number): Problem[] => {
  const at = 'tracks[' + i + ']';
  const span = checkSpan(ctx, t.during, at + '.during', 'Item "' + t.id + '"');
  const frames = span.problems.some((p) => p.level === 'error') ? undefined : span.frames;
  return [
    ...span.problems,
    ...checkBox(t.box, t.id, at),
    ...checkMotion(ctx, t, at, frames),
    ...(t.type === 'text' ? checkTextStyle(ctx, t.style, t.text, at + '.style', 'Text "' + t.id + '"') : []),
    ...(t.type === 'text' && typeof t.style === 'object' && t.style.spoken
      ? [warning(at + '.style.spoken', '"spoken" has no effect on text item "' + t.id + '": only a caption track that follows the words has a word being spoken.', 'Remove "spoken", or make it a caption track with "words": true.')]
      : []),
    ...checkLook(t, at),
    ...(t.type === 'image' || t.type === 'video' ? checkMoves(ctx, t, at, frames) : []),
    ...(t.type === 'image' ? materialRef(ctx, t.material, at + '.material', 'image', 'image item "' + t.id + '"') : []),
    ...(t.type === 'video' ? checkVideo(ctx, t, at, frames) : []),
    ...(t.sound !== undefined ? materialRef(ctx, t.sound, at + '.sound', 'audio', 'the sound of "' + t.id + '"') : []),
  ];
};

const audioSpan = (ctx: CheckContext, t: AudioTrack, at: string): Problem[] => {
  if (!t.during) return [];
  if (t.during.phrase !== undefined)
    return [error(at + '.during.phrase', 'Audio "' + t.id + '" is placed by a phrase, but an audio track is placed by frames: phrases are found in the words of audio tracks.', 'Use "segment" and "from", or leave "during" out to play from the start of the video.')];
  return checkSpan(ctx, t.during, at + '.during', 'Audio "' + t.id + '"').problems;
};

/**
 * An effect (role "sfx") is placed by the frame its file starts on: "at" lies inside the video, and "at", "lead" and
 * "cue" belong to effects only; an effect is never a bed.
 */
const effectProblems = (ctx: CheckContext, t: AudioTrack, at: string): Problem[] => {
  const out: Problem[] = [];
  if (t.role !== 'sfx') {
    for (const key of ['at', 'lead', 'cue'] as const) if (t[key] !== undefined)
      out.push(error(at + '.' + key, '"' + key + '" belongs to an effect (an audio track with "role": "sfx"); "' + t.id + '" is ' + (t.role ? 'of role "' + t.role + '"' : 'without a role') + '.', 'Add "role": "sfx" when it is a one-shot effect, or remove "' + key + '".'));
    return out;
  }
  if (t.bed) out.push(error(at + '.bed', 'An effect is not a bed: a bed plays the sound of a clip under the shots cut from it.', 'Remove "bed", or remove "role": "sfx".'));
  if (t.at !== undefined && t.at >= ctx.tl.total)
    out.push(error(at + '.at', 'The effect "' + t.id + '" starts on frame ' + t.at + ', and the video has ' + ctx.tl.total + ' frames (0 to ' + (ctx.tl.total - 1) + ').', 'Put "at" on the frame of the event it marks, inside the video.'));
  if (t.at === undefined && !t.during) out.push(warning(at + '.at', 'The effect "' + t.id + '" has neither "at" nor "during": it plays from the first frame.', 'Write "at": the frame of the event it marks.'));
  return out;
};

/** The gaps of an audio track (seconds of the video on which it is silent): each from before to, inside the video. */
const gapProblems = (ctx: CheckContext, t: AudioTrack, at: string): Problem[] => {
  const seconds = ctx.tl.total / ctx.fps;
  return (t.gaps ?? []).flatMap(([from, to], k): Problem[] => {
    if (!(to > from)) return [error(at + '.gaps[' + k + ']', 'A gap of "' + t.id + '" is [from, to] in seconds of the video, from before to; it is [' + from + ', ' + to + '].', 'Write the second where the sound stops first, then the second where it comes back, e.g. [39.32, 40.02].')];
    if (from >= seconds) return [error(at + '.gaps[' + k + ']', 'A gap of "' + t.id + '" starts at ' + from + ' s, and the video is ' + seconds.toFixed(2) + ' s long.', 'Put the gap inside the video, or remove it.')];
    return [];
  });
};

const checkAudio = (ctx: CheckContext, t: AudioTrack, i: number): Problem[] => {
  const at = 'tracks[' + i + ']';
  const span = audioSpan(ctx, t, at);
  // A bed plays the sound of a clip: its material is the video material the shots are cut from.
  return [...span, ...effectProblems(ctx, t, at), ...gapProblems(ctx, t, at), ...materialRef(ctx, t.material, at + '.material', t.bed ? 'video' : 'audio', (t.bed ? 'bed "' : 'audio track "') + t.id + '"'),
    ...(t.bed ? silentBedProblems(ctx, t.material, at + '.material', t.id) : [])];
};

export const checkTracks = (ctx: CheckContext): Problem[] =>
  ctx.project.tracks.flatMap((t, i) => {
    if (t.type === 'audio') return checkAudio(ctx, t, i);
    if (t.type === 'caption') return checkCaption(ctx, t, i);
    return checkVisual(ctx, t, i);
  });
