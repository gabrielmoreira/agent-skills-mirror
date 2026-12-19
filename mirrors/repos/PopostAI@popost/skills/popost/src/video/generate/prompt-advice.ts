/**
 * What the words of a request (or of the reading of a reference shot) say about how the shot should be built, as
 * warnings: nothing here refuses a list. Two things a video model is the wrong tool for, both seen to fail:
 *
 * - A layer move. When an object moves the way an editor moves a layer (a rigid slide, scale or turn over a picture
 *   that stays still), the reference shows something that does not happen in the physical world, and a model asked
 *   for it answers with physics: the lamp's arm swings, the vase is carried. Such a shot is composited: a picture of
 *   the background without the object, the object as a cut-out picture of its own, moved by the scene on the measured
 *   path, light and shadow as drawn layers.
 * - Graphics inside a clip. A window, a caption, a mark or a logo asked for inside generated footage is baked into
 *   its pixels: it cannot be moved, timed or corrected, and a clip that is shown in a window then has a window in a
 *   window. Footage is asked for as a clean full frame; the window, the captions and the marks are the project's.
 *
 * Words are matched in English and Chinese, the languages prompts and readings are written in here; a clause that
 * says something is absent ("no captions", "不要字幕") is not counted. Pure.
 */
import { warning } from '../project/check-common';
import type { Problem } from '../types';

const DRAGGED = /\bdrag\w*|\breposition\w*|拖动|拖拽|拖曳|拖着|拖到|拖移/i;
const EDITOR = /\b(image|photo|picture|design|graphics?)[- ]edit(or|ing)\b|\bedit(or|ing)[- ](canvas|app|tool|software)\b|\b(as|like) (a|an editor'?s?) layer\b|\blayers?\b|\bselection (box|frame|handles?)\b|\bbounding box\b|\btransform handles?\b|图层|编辑器|修图|选框|选中框|控制点/i;

/** true: the words describe an object moved the way an editor moves a layer. */
export const readsAsLayerMove = (text: string): boolean => DRAGGED.test(text) && EDITOR.test(text);

/** Clauses that say something is not there: from the word to the end of its clause. */
const ABSENT = /\b(no|without|never|not|don't|do not|free of)\b[^.;:。；：]*|(不要|没有|不含|不出现|不带|别加|无)[^。；.;，,：:]*/gi;
const DRAWN_IN = /\bpicture[- ]in[- ]picture\b|\bpip\b|\binset (window|frame|video|picture)\b|\bsplit[- ]screen\b|\b(small|round|circular) (window|bubble|avatar|inset)\b|\bsubtitles?\b|\bcaptions?\b|\bwatermarks?\b|\blower[- ]third\b|\blogo overlay\b|\bon[- ]screen (text|graphics?|titles?)\b|画中画|小窗|分屏|字幕|水印|花字|贴纸|角标/i;

/** The first thing a prompt asks to have drawn into the picture, or undefined. */
export const drawnInAsked = (prompt: string): string | undefined => DRAWN_IN.exec(prompt.replace(ABSENT, ' '))?.[0];

const LAYER_FIX =
  'Build it from layers instead (video-motion.md, "A layer move is composited"): a picture of the background without the object, the object as a cut-out picture of its own, moved by the scene on the path measured in the reference (popost video measure curve), with its light and shadow as drawn layers that move with it. Keep the generated clip only when the motion is one that happens in front of a camera.';
const CLEAN_FIX =
  'Ask for a clean full frame: what the camera sees and nothing drawn on it. The window is a video item\'s box or an overlay\'s opening, the captions a text track, the marks and logos pictures or a scene of the project (video-performers.md, "A clean clip").';

interface Asked { file?: unknown; prompt?: unknown }

/** The warnings the prompts of a list of requests earn. */
export const promptAdvice = (requests: unknown): Problem[] => {
  if (!Array.isArray(requests)) return [];
  return requests.flatMap((r: Asked | null, i): Problem[] => {
    if (!r || typeof r !== 'object' || typeof r.prompt !== 'string' || typeof r.file !== 'string' || !/\.(mp4|mov|webm)$/i.test(r.file)) return [];
    const drawn = drawnInAsked(r.prompt);
    return [
      ...(readsAsLayerMove(r.prompt) ? [warning('[' + i + '].prompt', 'The prompt of ' + r.file + ' asks a video model to move an object the way an editor moves a layer. That motion does not happen in the physical world, and a model answers with physics (an arm that swings, a hand that carries) instead of a rigid slide.', LAYER_FIX)] : []),
      ...(drawn ? [warning('[' + i + '].prompt', 'The prompt of ' + r.file + ' asks for "' + drawn + '" inside the clip. What a model draws into footage is baked into its pixels: it cannot be moved, timed or corrected, and it is there again in every window the clip is shown in.', CLEAN_FIX)] : []),
    ];
  });
};

/** A layer of a reference shot as its reading wrote it (template elements): the fields with words. */
interface ReadLayer { kind?: unknown; content?: unknown; moves?: unknown; look?: unknown }
export interface ReadShot { layout?: unknown; job?: unknown; design?: readonly ReadLayer[]; content?: readonly ReadLayer[] }

const words = (v: unknown): string => (typeof v === 'string' ? v : '');

/** true: the reading of a reference shot describes an object moved the way an editor moves a layer. */
export const shotReadsAsLayerMove = (shot: ReadShot | undefined): boolean =>
  !!shot && readsAsLayerMove([words(shot.layout), words(shot.job), ...[...(shot.design ?? []), ...(shot.content ?? [])].flatMap((l) => [words(l.content), words(l.moves)])].join(' . '));

/**
 * A reference shot read as a layer move that the fill builds from a generated clip. shots: the reading of each
 * template shot; generated(k): the fill shows a generated clip in shot k (its file has a materials receipt).
 */
export const layerMoveFillProblems = (shots: readonly (ReadShot | undefined)[], footage: readonly (string | undefined)[], generated: (file: string) => boolean): Problem[] =>
  shots.flatMap((shot, k): Problem[] => {
    const file = footage[k];
    if (!file || !generated(file) || !shotReadsAsLayerMove(shot)) return [];
    return [warning('shots[' + k + '].footage', 'The reading of reference shot ' + (k + 1) + ' describes an object moved like a layer in an editor, and the fill shows the generated clip ' + file + ' there. A video model does not make that motion: look at the clip beside the reference before building on it.', LAYER_FIX)];
  });
