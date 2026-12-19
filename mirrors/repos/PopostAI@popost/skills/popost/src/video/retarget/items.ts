/**
 * Items over a shot's base, in the fill (fill.json, a retarget plan): a clip or a picture drawn in a box of the canvas
 * over the shot, such as a screen recording in the frame a scene draws ("Footage inside a scene", video-scenes.md).
 * They live in the fill, not in video.json, because template fill writes video.json again each time: an item added
 * there by hand is lost at the next fill. Each item becomes a track of the project during its shot's segment, so it
 * moves and stretches with the shot when time is re-flowed to speech.
 */
import { RESAMPLES } from '../types';
import type { Box, Focus, MotionSpec, Problem, Resample, Subject, Track, WindowMove } from '../types';
import { slowProblems } from '../project/check-footage';
import { MotionSchema, SubjectSchema, WindowMoveSchema } from '../project/schema';

interface ItemTiming {
  /** Visible interval as fractions of this shot, so a spoken fill can change its length. */
  span?: [number, number];
  enter?: MotionSpec;
  exit?: MotionSpec;
}

/**
 * fit: 'cover' fills the box and crops (default), 'contain' shows it whole. focus: which part of the picture the box
 * keeps (types.ts Focus). radius: a fraction of the box's smaller side. in: the clip's first frame. resample: how a
 * clip of another frame rate than the canvas's gets its frames (types.ts FootageSpec). moves: the window changes place,
 * size and outline while it is on screen (types.ts WindowMove), its frames counted from the item's first frame.
 * "in": "continue": the window plays the clip on from where the shot before stopped it, as its footage or in an item of
 * its own (one take over a run of shots). show: false: the clip is heard and not drawn (a shot that shows something
 * else while the take's voice runs on).
 */
export type ShotItem = ItemTiming & (
  | { video: string; box: Box; fit?: 'cover' | 'contain'; focus?: Focus; radius?: number; mask?: 'ellipse'; in?: number | 'continue'; speed?: number; audio?: false | number; resample?: Resample; subject?: Subject; moves?: WindowMove[]; show?: false }
  | { image: string; box: Box; fit?: 'cover' | 'contain'; focus?: Focus; radius?: number; mask?: 'ellipse'; subject?: Subject; moves?: WindowMove[] });

const EXAMPLE = '{ "video": "assets/app.mp4", "box": [0.6, 0.1, 0.2531, 0.8], "fit": "cover", "radius": 0.07, "in": 0 }';
const KEYS = ['video', 'image', 'box', 'fit', 'focus', 'radius', 'mask', 'in', 'speed', 'audio', 'resample', 'span', 'enter', 'exit', 'subject', 'moves', 'show'];
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const err = (at: string, message: string, fix: string): Problem => ({ level: 'error', at, message, fix });

export const footageAudioProblems = (value: unknown, at: string): Problem[] =>
  value === undefined || value === false || (typeof value === 'number' && Number.isFinite(value) && value >= -60 && value <= 24) ? [] : [err(at, 'Source audio is false (muted) or a gain from -60 to 24 dB.', 'Write "audio": 0 for the original level, a lower gain, false to mute, or remove it (the clip then sounds only in a video with no voice and no "sound").')];

const SUBJECT_EXAMPLE = 'Write "subject": { "what": "the host, head and shoulders", "box": [0.52, 0.1, 0.3, 0.7] } (fractions of the picture), or "keys": [{ "at": 0, "box": [...] }, { "at": 4.5, "box": [...] }] (seconds of the clip) when it moves.';

/** A subject of a fill's clip or picture as video.json takes it (types.ts Subject). */
export const subjectProblems = (v: unknown, at: string): Problem[] => {
  const got = SubjectSchema.safeParse(v);
  if (got.success) return Object.keys(v as object).filter((k) => !['what', 'person', 'box', 'keys'].includes(k)).map((k) => ({ level: 'warning' as const, at: at + '.' + k, message: 'A subject has no key "' + k + '"; it is ignored.', allowed: ['what', 'person', 'box', 'keys'], fix: 'Remove it.' }));
  return [err(at, '"subject" says what this use of the clip or picture is about and where it is: { "what": a few words, "box": [x, y, width, height] in fractions of the picture, or "keys": [{ "at": seconds of the clip, "box": [...] }] in time order, "person"?: true }; ' + (got.error.issues[0]?.message ?? 'it is not one') + '.', SUBJECT_EXAMPLE)];
};

/**
 * focus and resample of a fill's clip or picture, the values video.json takes: focus [x, y] from 0 to 1 (the point of
 * the picture the crop is centred on), resample "nearest" or "interpolate", for a clip only.
 */
export const viewValueProblems = (v: Record<string, unknown>, at: string, clip: boolean): Problem[] => [
  ...(v.focus !== undefined && !(Array.isArray(v.focus) && v.focus.length === 2 && v.focus.every((x) => typeof x === 'number' && x >= 0 && x <= 1))
    ? [err(at + '.focus', '"focus" is [x, y], the point of the picture (fractions of its width and height, 0 to 1) the crop is centred on; it is ' + JSON.stringify(v.focus) + '.', 'Write "focus": [0.65, 0.4] to centre the box on a subject at 65% of the width and 40% of the height, or remove it to keep the middle.')] : []),
  ...(v.subject !== undefined ? subjectProblems(v.subject, at + '.subject') : []),
  ...(v.resample !== undefined && !clip ? [err(at + '.resample', '"resample" is for a clip, not a picture.', 'Remove it.')] : []),
  ...(v.resample !== undefined && clip && !(RESAMPLES as readonly unknown[]).includes(v.resample)
    ? [err(at + '.resample', '"resample" is "nearest" (each frame shows the source frame nearest its time) or "interpolate" (in-between frames made by motion interpolation); it is ' + JSON.stringify(v.resample) + '.', 'Write "resample": "interpolate", or remove it.')] : []),
];

const MOVES_EXAMPLE = 'Write "moves": [{ "from": 0, "to": 12, "box": [0.85, 0.04, 0.14, 0.25], "mask": "ellipse" }]: on frames 0 to 12 of the item the window goes from its "box" to this one and becomes round; the picture is fitted to the box of every frame.';

/** The moves of a fill's item, as video.json takes them (types.ts WindowMove), counted from the item's first frame. */
const moveProblems = (v: unknown, at: string): Problem[] => {
  if (v === undefined) return [];
  if (!Array.isArray(v) || !v.length) return [err(at, '"moves" is a list of moves of the window: each { "from", "to" (frames of the item), "box" (where it is at "to"), "radius"?, "mask"?, "ease"? }.', MOVES_EXAMPLE)];
  return v.flatMap((m, i): Problem[] => {
    const got = WindowMoveSchema.strict().safeParse(m);
    if (!got.success) return [err(at + '[' + i + ']', 'This move of the window is not one: ' + got.error.issues.map((p) => (p.path.length ? p.path.join('.') + ': ' : '') + p.message).join('; ') + '.', MOVES_EXAMPLE)];
    if (got.data.segment !== undefined) return [err(at + '[' + i + '].segment', 'A move of a fill\'s item counts its frames from the item\'s first frame; an item of a fill stays in its shot.', 'Remove "segment".')];
    return [];
  });
};

/** One item's shape: a file, a box inside the canvas, and values the engine takes. */
const itemProblems = (item: unknown, at: string): Problem[] => {
  if (!isObject(item)) return [err(at, 'An item is an object with "video" or "image" and a "box".', 'Write ' + EXAMPLE + '.')];
  const out: Problem[] = Object.keys(item).filter((k) => !KEYS.includes(k)).map((k) => ({ level: 'warning' as const, at: at + '.' + k, message: 'An item has no key "' + k + '"; it is ignored.', allowed: KEYS, fix: 'Remove it.' }));
  const files = (['video', 'image'] as const).filter((k) => k in item);
  if (files.length !== 1 || typeof item[files[0] ?? 'video'] !== 'string' || !String(item[files[0] ?? 'video']).trim())
    out.push(err(at, 'An item shows one file: "video" (a clip) or "image" (a picture), a path in the project.', 'Write "video": "assets/app.mp4" or "image": "assets/shot.webp".'));
  const box = item.box;
  const inside = Array.isArray(box) && box.length === 4 && box.every((v) => typeof v === 'number' && Number.isFinite(v))
    && box[2] > 0 && box[3] > 0 && box[0] >= -0.001 && box[1] >= -0.001 && box[0] + box[2] <= 1.001 && box[1] + box[3] <= 1.001;
  if (!inside) out.push(err(at + '.box', '"box" is [x, y, width, height] as fractions of the canvas, inside it; it is ' + JSON.stringify(box) + '.', 'Divide the opening in canvas pixels by the canvas size: a screen at [768, 72, 324, 576] px of 1280x720 is [0.6, 0.1, 0.2531, 0.8].'));
  if (item.fit !== undefined && item.fit !== 'cover' && item.fit !== 'contain') out.push(err(at + '.fit', '"fit" is "cover" (fill the box, crop) or "contain" (show it whole); it is ' + JSON.stringify(item.fit) + '.', 'Write "fit": "cover".'));
  if (item.radius !== undefined && !(typeof item.radius === 'number' && item.radius >= 0 && item.radius <= 0.5)) out.push(err(at + '.radius', '"radius" rounds the corners: a fraction of the box\'s smaller side, 0 to 0.5; it is ' + JSON.stringify(item.radius) + '.', 'Write "radius": 0.07.'));
  if (item.mask !== undefined && item.mask !== 'ellipse') out.push(err(at + '.mask', '"mask" can only be "ellipse".', 'Remove it, or write "mask": "ellipse".'));
  if ('image' in item && (item.in !== undefined || item.speed !== undefined)) out.push(err(at, '"in" and "speed" are for a clip, not a picture.', 'Remove them.'));
  if ('image' in item && item.audio !== undefined) out.push(err(at + '.audio', 'A picture has no source audio.', 'Remove audio.'));
  out.push(...footageAudioProblems(item.audio, at + '.audio'), ...viewValueProblems(item, at, 'video' in item));
  if (item.in !== undefined && item.in !== 'continue' && !(Number.isInteger(item.in) && (item.in as number) >= 0)) out.push(err(at + '.in', '"in" is the clip\'s first frame, a whole number from 0, or "continue" to play on the clip the shot before plays; it is ' + JSON.stringify(item.in) + '.', 'Write "in": 0.'));
  if (item.show !== undefined && !(item.show === false && 'video' in item)) out.push(err(at + '.show', '"show": false is for a clip that is heard and not drawn (a take whose voice runs on under a shot that shows something else); it is ' + JSON.stringify(item.show) + ('video' in item ? '' : ' on a picture') + '.', 'Remove "show".'));
  if (item.in === 'continue' && item.span !== undefined) out.push(err(at + '.span', 'An item that plays its clip on ("in": "continue") is there for the whole shot: the take runs through it.', 'Remove "span", or give the item a frame to start at.'));
  if (item.speed !== undefined && !(typeof item.speed === 'number' && item.speed >= 0.25 && item.speed <= 4)) out.push(err(at + '.speed', '"speed" is 0.25 to 4; it is ' + JSON.stringify(item.speed) + '.', 'Write "speed": 1, or remove it.'));
  else if ('video' in item) out.push(...slowProblems(item as { speed?: number }, at, 'The clip of this item'));
  if (item.span !== undefined && !(Array.isArray(item.span) && item.span.length === 2 && item.span.every((v) => typeof v === 'number' && Number.isFinite(v)) && item.span[0] >= 0 && item.span[0] < item.span[1] && item.span[1] <= 1))
    out.push(err(at + '.span', '"span" is [start, end] as fractions of this shot, with 0 <= start < end <= 1.', 'Write "span": [0.15, 1] to enter fifteen percent into the shot and stay to its end.'));
  out.push(...moveProblems(item.moves, at + '.moves'));
  for (const key of ['enter', 'exit'] as const) if (item[key] !== undefined) {
    const got = MotionSchema.strict().safeParse(item[key]);
    if (!got.success) out.push(err(at + '.' + key, 'The item motion is invalid: ' + got.error.issues.map((p) => p.path.join('.') + ': ' + p.message).join('; '), 'Use a native motion, such as { "preset": "fade", "frames": 9 }.'));
  }
  return out;
};

/** The items of a shot of a fill: a list of items, each well formed. */
export const shotItemProblems = (shot: Record<string, unknown>, at: string): Problem[] => {
  if (shot.items === undefined) return [];
  if (!Array.isArray(shot.items)) return [err(at + '.items', '"items" is a list of clips and pictures to draw over the shot.', 'Write "items": [' + EXAMPLE + '].')];
  if ('keep' in shot && shot.items.length) return [err(at + '.items', 'A shot that keeps the reference\'s footage takes no items.', 'Make the shot a scene and put the items on it.')];
  return shot.items.flatMap((item, j) => itemProblems(item, at + '.items[' + j + ']'));
};

const videoOf = (v: unknown): string | undefined => (isObject(v) && typeof v.video === 'string' ? v.video : undefined);

/** The clips a shot of a fill plays: its footage and the clips of its items. */
export const clipsPlayed = (shot: unknown): string[] =>
  isObject(shot) ? [...(typeof shot.footage === 'string' ? [shot.footage] : []), ...(Array.isArray(shot.items) ? shot.items.flatMap((i) => videoOf(i) ?? []) : [])] : [];

/** An item with "in": "continue" whose clip the shot before does not play. */
export const itemContinueProblems = (shots: readonly unknown[]): Problem[] => shots.flatMap((shot, k): Problem[] => {
  const items = isObject(shot) && Array.isArray(shot.items) ? shot.items : [];
  return items.flatMap((item: unknown, j): Problem[] => {
    const file = videoOf(item);
    if (!isObject(item) || item.in !== 'continue' || file === undefined || (k > 0 && clipsPlayed(shots[k - 1]).includes(file))) return [];
    return [err('shots[' + k + '].items[' + j + '].in', 'The item plays "' + file + '" on ("in": "continue"), and ' + (k === 0 ? 'shot 1 has no shot before it' : 'shot ' + k + ' does not play that clip') + '.',
      'Play the same clip in shot ' + k + ' too (as its footage, or as an item; "show": false for a shot that only hears it), or leave "in" out: after a break the item starts at its own lines.')];
  });
});

/** The file each item shows, with its kind. */
export const itemFile = (item: ShotItem): { file: string; kind: 'video' | 'image' } => ('video' in item ? { file: item.video, kind: 'video' } : { file: item.image, kind: 'image' });

/** At least one frame, bounded by the shot; used by both the fill and the source-length check. */
export const itemSpan = (frames: number, span?: [number, number]): [number, number] => {
  const from = span ? Math.min(frames - 1, Math.round(span[0] * frames)) : 0;
  return [from, span ? Math.max(from + 1, Math.round(span[1] * frames)) : frames];
};

/** The tracks of a shot's items, during its segment: "<segment>-video-1", "<segment>-image-2", in the order given (later is nearer). */
export const itemTracks = (segment: string, items: readonly ShotItem[], use: (file: string, kind: 'video' | 'image') => string, frames = 1, spans?: ReadonlyMap<number, [number, number]>, playsOn?: ReadonlySet<number>): Track[] =>
  items.map((item, j): Track => {
    const { file, kind } = itemFile(item);
    const look = { box: item.box, fit: item.fit ?? 'cover', ...(item.focus ? { focus: item.focus } : {}), ...(item.radius ? { radius: item.radius } : {}), ...(item.mask ? { mask: item.mask } : {}), ...(item.subject ? { subject: item.subject } : {}), ...(item.moves?.length ? { moves: item.moves } : {}), ...('video' in item && item.show === false ? { opacity: 0 } : {}) };
    const id = segment + '-' + kind + '-' + (j + 1);
    const override = spans?.get(j);
    const [from, to] = override ?? itemSpan(frames, item.span);
    const timing = { during: { segment, ...(item.span || override ? { from, to } : {}) }, ...(item.enter ? { enter: item.enter } : {}), ...(item.exit ? { exit: item.exit } : {}) };
    if ('video' in item) return { id, type: 'video', material: use(file, 'video'), ...look, ...(item.in === 'continue' || playsOn?.has(j) ? { continues: true as const } : item.in !== undefined ? { in: item.in } : {}), ...(item.speed && item.speed !== 1 ? { speed: item.speed } : {}), ...(item.audio !== undefined ? { audio: item.audio } : {}), ...(item.resample ? { resample: item.resample } : {}), ...timing };
    return { id, type: 'image', material: use(file, 'image'), ...look, ...timing };
  });
