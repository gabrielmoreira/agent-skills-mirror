/**
 * Checks of a window's moves (types.ts WindowMove): each ends after it starts, they run one after another inside the
 * item's time on screen, a segment they count from exists, and every box a move ends in shows something: on the
 * canvas, and not collapsed to nothing. A box under way lies between two boxes at rest, so those are all there is to
 * hold.
 */
import type { Box, ImageTrack, Problem, VideoTrack, WindowMove } from '../types';
import type { SpanFrames } from '../timeline/spans';
import { error, warning, type CheckContext } from './check-common';

/** A window narrower or lower than this share of the canvas shows nothing one can make out. */
export const MIN_WINDOW = 0.02;
const EPS = 1e-6;

const boxText = (b: Box): string => '[' + b.join(', ') + ']';

/** A box at rest: wholly off the canvas or collapsed is an error, partly off it a warning. */
const restProblems = (box: Box, id: string, at: string, i: number): Problem[] => {
  const [x, y, w, h] = box;
  if (x >= 1 - EPS || y >= 1 - EPS || x + w <= EPS || y + h <= EPS)
    return [error(at + '.box', 'Move ' + i + ' of "' + id + '" ends at ' + boxText(box) + ', wholly outside the canvas: the window leaves the picture and nothing of it is seen.',
      'Keep the box on the canvas: x, y >= 0, x + width <= 1 and y + height <= 1. To take the item off screen, end its span ("during") or give it an "exit".')];
  if (w < MIN_WINDOW || h < MIN_WINDOW)
    return [error(at + '.box', 'Move ' + i + ' of "' + id + '" ends in a box of ' + boxText(box) + ', ' + (w < MIN_WINDOW ? 'narrower' : 'lower') + ' than ' + MIN_WINDOW * 100 + '% of the canvas: the window collapses to nothing.',
      'Give the box a width and a height of at least ' + MIN_WINDOW + '. To make the item disappear, end its span ("during") or give it an "exit" such as { "preset": "scale-in" }.')];
  if (x < -EPS || y < -EPS || x + w > 1 + EPS || y + h > 1 + EPS)
    return [warning(at + '.box', 'Move ' + i + ' of "' + id + '" ends at ' + boxText(box) + ', which reaches outside the canvas; the part outside is cut off.', 'Keep x, y >= 0, x + width <= 1 and y + height <= 1.')];
  return [];
};

/** The first frame a move counts from: its segment's, else the item's; undefined when its segment does not exist. */
const originOf = (ctx: CheckContext, m: WindowMove, frames: SpanFrames): number | undefined => {
  if (m.segment === undefined) return frames.start;
  const k = ctx.tl.index.get(m.segment);
  return k === undefined ? undefined : ctx.tl.starts[k];
};

/** Problems of the moves of a picture or video item at tracks[i] (at); frames: its span, when it has a valid one. */
export const checkMoves = (ctx: CheckContext, t: ImageTrack | VideoTrack, at: string, frames: SpanFrames | undefined): Problem[] => {
  const out: Problem[] = [];
  let before: { to: number; i: number } | undefined;
  (t.moves ?? []).forEach((m, i) => {
    const here = at + '.moves[' + i + ']';
    out.push(...restProblems(m.box, t.id, here, i));
    if (m.to <= m.from) {
      out.push(error(here + '.to', 'Move ' + i + ' of "' + t.id + '" ends (to ' + m.to + ') where or before it starts (from ' + m.from + ').', 'Make "to" larger than "from": the frames the window travels on. A move of one frame jumps.'));
      return;
    }
    if (m.segment === undefined && m.from < 0)
      out.push(error(here + '.from', 'Move ' + i + ' of "' + t.id + '" starts at frame ' + m.from + ', before the item: its frames count from the item\'s first frame.', 'Start it at 0 or later, or count from a segment\'s start with "segment": "<segment id>" (there "from" may be negative).'));
    if (!frames) return;
    const origin = originOf(ctx, m, frames);
    if (origin === undefined) {
      out.push(error(here + '.segment', 'Move ' + i + ' of "' + t.id + '" counts its frames from segment "' + m.segment + '", which does not exist.', 'Use the id of a segment the item is on screen in, or remove "segment" to count from the item\'s first frame.', ctx.project.segments.map((s) => s.id)));
      return;
    }
    const from = origin + m.from, to = origin + m.to;
    if (from >= frames.end || to < frames.start)
      out.push(error(here + '.from', 'Move ' + i + ' of "' + t.id + '" runs on frames ' + from + '..' + to + ' of the video, and the item is on screen on ' + frames.start + '..' + (frames.end - 1) + ': the move is never seen.',
        'Put the move inside the item\'s time on screen' + (m.segment === undefined ? ' (its frames count from the item\'s first frame, ' + frames.start + ')' : '') + ', or lengthen the item\'s span ("during": "to" or "through").'));
    else if (before && from < before.to)
      out.push(error(here + '.from', 'Move ' + i + ' of "' + t.id + '" starts on frame ' + from + ' of the video, before move ' + before.i + ' ends (' + before.to + '); moves run one after another.', 'Start move ' + i + ' where move ' + before.i + ' ends or later, or end that one earlier.'));
    before = { to, i };
  });
  return out;
};
