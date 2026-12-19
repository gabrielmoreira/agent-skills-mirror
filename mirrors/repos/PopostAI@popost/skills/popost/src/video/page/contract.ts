/** The object the page exposes as window.__popostVideo (see README.md in this directory). Types only. */
import type { Box, Resolved } from '../types';

/** What layout() reports for one text item, measured in its own box before rotation and motion. */
export interface LayoutFact {
  id: string;
  /** The text's lines fit inside the item's box, in width and in height. */
  fits: boolean;
  lines: number;
  /** Where the glyphs are drawn, half the stroke included, as fractions of the canvas. */
  ink: Box;
  /** The laid-out lines: the widest line by the height of all lines, as fractions of the canvas. */
  block: Box;
}

/** A side of a box. */
export type Side = 'left' | 'right' | 'top' | 'bottom';

/**
 * A marked place (data-slot) whose text is not drawn whole: its glyphs leave the box by px CSS pixels at most, on
 * side. ancestor: the element around it that cuts the text off (tag, then id or classes), when its own box holds it.
 */
export interface SceneSpill { slot: string; text: string; side: Side; px: number; ancestor?: string }

/**
 * An element of a scene with text of its own, at the frame applied. Visible: a viewer can see it, which needs the
 * product of the opacities up to the scene's root at least 0.5, no visibility hidden, a box (no display none) at
 * least partly inside the canvas and inside every box around it that hides its overflow, and a scale of at least a
 * third (page/texts.ts).
 */
export interface SceneText {
  /** The element's place among the elements of the scene's body, in document order: the same element in every frame. */
  index: number;
  /** Its whole text, spaces collapsed, at most 80 characters. */
  text: string;
  visible: boolean;
}

/** One scene base, read by scenes() after a frame was applied. */
export interface SceneFact {
  /** The index of the segment whose base it is. */
  segment: number;
  /** It is the overlay of the segment's picture or video base (base.overlay). */
  overlay?: true;
  /** The scene's file as the segment names it. */
  src: string;
  /** The size its content needs, in CSS pixels; larger than the canvas means something sticks out. */
  width: number;
  height: number;
  /** Marked places whose glyphs leave their own element's box. */
  overflowing: SceneSpill[];
  /** Marked places whose glyphs fit their own element but are cut off by an element around it that hides its overflow. */
  clipped: SceneSpill[];
  /** Elements the scene has in all; none means an empty page. */
  elements: number;
  /** Every element with text of its own, and whether it can be seen at this frame. */
  texts: SceneText[];
  /** The sound cues the scene declares (SceneCue), in seconds of the scene, sorted; [] when it declares none. */
  cues: SceneCue[];
  /** When its CSS and Web Animations start, in seconds of the scene's clock (their delays), sorted; absent when it has none. */
  starts?: number[];
  /** What it asked popost-times.js for that its shot did not have ("line 4", "beat 9", 'word "price"'); absent when nothing. */
  missed?: string[];
}

/**
 * Where a sound belongs in a scene, declared by the scene itself so that a sound can be placed exactly on an
 * animation event without looking at the picture. A scene declares its cues in one of two ways, or both:
 * - at run time: window.__popostScene.cues = [{ at, cue, gain }, ...] (the Skill's motion helper fills it: every
 *   effect adds its own);
 * - as data: <script type="application/json" id="popost-cues">[{ "at": 0.4, "cue": "whoosh", "gain": 0.6 }]</script>.
 * at: seconds from the start of the scene's segment. cue: what kind of sound (CUE_NAMES). gain: 0..1, 1 the loudest
 * hit of the shot. effect: what declared it (the effect's name), when known.
 */
export interface SceneCue { at: number; cue: string; gain: number; effect?: string }

/** The cue names the motion helper and the ported examples use. A scene may use another name; it is kept as written. */
export const CUE_NAMES = ['whoosh', 'swish', 'pop', 'click', 'tick', 'type', 'impact', 'riser', 'shimmer', 'glitch', 'ding', 'rumble', 'draw', 'sparkle'] as const;

/**
 * A file of a scene that did not load, as prepare() reports it: the scene's page itself, or one of its pictures.
 * The renderer turns it into a Problem at the scene's segment (render/session.ts).
 */
export interface SceneFailure {
  /** The index of the segment whose base the scene is. */
  segment: number;
  /** The scene's file as the segment names it. */
  scene: string;
  /** The scene is the overlay of the segment's picture or video base (base.overlay), not its base. */
  overlay?: true;
  /**
   * The picture that did not load: its src as the scene (or the segment's slot) wrote it, the address the browser
   * resolved it to (against the scene file), and the slot when the segment's "slots" gave the path. Absent when the
   * scene's page itself did not load.
   */
  picture?: { src: string; url: string; slot?: string };
}

export interface PopostVideoPage {
  /** Total frames, frame rate and canvas size in CSS pixels (before the page's scale). */
  frames: number;
  fps: number;
  width: number;
  height: number;
  /** The viewport is width*scale x height*scale pixels; the stage is scaled to fit it. */
  scale: number;
  /**
   * Resolves when every image is decoded, every declared font (font materials) and every text font is loaded and the
   * pictures of the current frame are ready; rejects naming the image or font that failed, or the video material
   * whose frames were not extracted. When scenes did not load (their page or a picture in them), the Error it rejects
   * with has `failures`: every SceneFailure, of every scene, not only the first.
   */
  prepare(): Promise<void>;
  /**
   * Interactive preview prepares only the scenes visible at this frame, and of the images only those of the segments
   * shown and their neighbours; the other images are decoded afterwards, when the browser is idle.
   */
  preparePreview?(frame: number): Promise<void>;
  /** Sets the whole picture to frame n (clamped to 0..frames-1). A pure function of n. */
  applyFrame(n: number): void;
  /** Preview transport only: update composition geometry without requesting extracted video-frame pictures. */
  previewFrame?(n: number): void;
  /**
   * Resolves when every picture the last applyFrame call referenced (video frames) is loaded and decoded, ready to
   * paint; rejects naming a picture that could not be loaded. Await it after applyFrame and before reading the picture.
   */
  settle(): Promise<void>;
  /**
   * After prepare(): for every text item, whether its text fits its box, its lines and the size of its ink. Reads the
   * layout and leaves the picture as it was.
   */
  layout(): LayoutFact[];
  /**
   * Whether the picture differs from the one at the previous call of changed(). It compares the stage's markup:
   * every inline style, text and picture address, which is all a frame sets, so equal markup is an equal picture
   * (after settle()). The first call answers true. The renderer uses it to skip a screenshot.
   */
  changed(): boolean;
  /**
   * The picture of the last applyFrame as data: the stage's markup (every inline style, text and picture address; an
   * HTML element hidden by display: none left out with what is in it) and
   * the scenes on screen with the time each was put at. Equal states of the same files are the same picture, since a
   * scene is a function of its time: a render keeps the pictures it drew by their states across runs.
   */
  /** With n: compute composition state without drawing the scenes; scene files and time are keyed separately. */
  state(n?: number): { markup: string; scenes: { segment: number; seconds: number }[] };
  /**
   * Every scene base as it is drawn now (after applyFrame and settle): the room its content needs and the marked places
   * whose text is not drawn whole, and its texts. Only a scene whose segment is on screen is laid out. segment: only
   * the scene of that segment (its index), which is all a check of one shot needs.
   */
  scenes(segment?: number): SceneFact[];
}

/** What compilePage embeds in the page as JSON. */
export interface PageData {
  /** Interactive preview only; the shell supplies native video decoding. */
  nativeFootage?: boolean;
  resolved: Resolved;
  scale: number;
}

declare global {
  interface Window {
    __popostVideo?: PopostVideoPage;
  }
}
