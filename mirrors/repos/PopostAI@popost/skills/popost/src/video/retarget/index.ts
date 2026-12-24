/**
 * Retarget: the structure of a measured reference, filled with new content. The plan is what a model writes, and it
 * holds no times at all: lists that line up with the reference by position. "captions[3]" is the new line of the
 * reference's fourth beat (src/describe/beats.ts: what is said or shown, in time order); "shots[1]" says what fills the
 * reference's second shot. The program takes every time, length, transition and position from the measurement.
 * Copying an index is something a weak model does reliably; computing a frame number is not.
 */
import type { Base, Boundary, Box, Focus, Material, Measure, Overlay, Problem, Project, Resample, Segment, Subject, Track, TransitionSpec } from '../types';
import { referenceBeats } from '../describe/beats';
import { paceOf } from '../speech/index';
import type { Transcript } from '../speech/types';
import type { TextCue, TextTrack } from '../text/types';
import { DUCK_DB } from '../timeline/mix';
import type { KindRange } from '../describe/speech-kind';
import { gapsOf } from '../sound/breaks';
import { captionStyle } from './caption-look';
import { highlightColour, markSpans, unmark } from './marks';
import { targetFps } from './fps';
import { footageAudioProblems, itemContinueProblems, itemSpan, itemTracks, shotItemProblems, viewValueProblems, type ShotItem } from './items';
import { narrationWarning, paceWarnings, type Pace } from './pace';
import { barNote, barPlaces, barProblems, barTracks, emptyWords, titlePlaces, wordProblems, wordTracks } from './titles';
import { continueProblems, holdNotes, saidBeats, sourceStarts, speechHolds, stretchMap, type ClipSpeech, type FootageClock } from './runs';
import { shotBlocks, type ShotSpan } from './blocks';
import { continuing, followNote, knotMap, speechLengths } from './speech-lengths';
import type { SaidClip } from '../timeline/follow';

/**
 * What fills one shot of the reference; items: clips and pictures drawn over it (retarget/items.ts); words: a line
 * for each place the reference laid words on in this shot, by position, drawn in its place (retarget/titles.ts).
 */
export type ShotFill = ShotBase & { items?: ShotItem[]; words?: string[] };
export type { ShotItem };

export type ShotBase =
  /**
   * fit: 'cover' (default) fills the canvas and crops; 'contain' shows the whole picture, with "ground" (a colour,
   * default black) around it: a 16:9 recording on a 9:16 canvas. in: the first frame shown, counted in the clip's own
   * frames (a generated clip is often 24 fps), never the canvas's; "continue": the shot before shows the same clip, and
   * this one plays it on from where that one stopped (runs.ts).
   */
  | ({ footage: string; in?: number | 'continue'; speed?: number; audio?: false | number; fit?: 'cover' | 'contain'; ground?: string; resample?: Resample } & ShotView)
  /** zoom: how much the picture grows per second (0.04 = 4% a second, a slow push in; negative pulls out). Not a scale. */
  | ({ picture: string; zoom?: number; fit?: 'cover' | 'contain'; ground?: string } & ShotView)
  | { color: string }
  /**
   * A card of text on a plain or gradient ground: a title card, an end card. The title is set large, the lines
   * below it smaller, and they enter one after another.
   */
  | { card: { title: string; lines?: string[]; background?: string | [string, string]; color?: string } }
  /** Keep the reference's own footage for this shot (needs the reference video in the project as assets/reference.mp4). */
  | { keep: true }
  /**
   * A scene: an HTML file in the project (scenes/hook.html) that draws the whole shot, written for this video (the rules
   * a scene keeps are in references/video-scenes.md). slots: new words or pictures for its data-slot places.
   */
  | { scene: string; slots?: Record<string, string> };

/**
 * What a footage or picture fill may also say of how it is shown: focus, the part of the picture a crop keeps
 * (types.ts Focus); overlay, a scene drawn over it that follows its picture (types.ts Overlay, video-scenes.md);
 * subject, what this use of it is about and where that is in the picture (types.ts Subject).
 */
export interface ShotView { focus?: Focus; overlay?: Overlay; subject?: Subject }

export interface RetargetPlan {
  /**
   * New lines, one per beat of the reference, in order. A beat the reference showed gets its line drawn as a caption;
   * a beat it only said gets its line spoken (with a voice) and not drawn. An empty string leaves a beat empty. Words
   * wrapped in asterisks, *like this*, are drawn in the highlight colour (marks.ts).
   */
  captions?: string[];
  /** One entry per shot of the reference, in order. */
  shots: ShotFill[];
  /**
   * true: every shot is a segment of its own, also the shots that play one clip on ("in": "continue"). Default: a clip
   * that plays on over shots in a row is ONE segment, a single block of the timeline: the cuts between those shots are
   * the reference's, and the clip has its own. A continued shot that carries items or words stays a segment.
   */
  keepCuts?: boolean;
  /**
   * An audio file for the whole video (music, a recording), relative to the project directory: from the start, at its
   * own level, cut at the video's end with a fade-out when it is longer, not repeated when it is shorter. With a
   * spoken voice (--speak) it lies under the voice, UNDER_VOICE_DB lower.
   */
  sound?: string;
  /**
   * The sound of a clip running on under the shots cut from it, instead of being cut and re-timed with each shot:
   * footage is the clip, shots the first and the last shot it lies under (from 1), in the source frame it starts at
   * (default: the "in" of the first of those shots when that shot shows the clip, else 0), audio its gain in dB.
   */
  beds?: SoundBed[];
  /** Words that are spoken differently from how they are written: a brand name, an abbreviation. */
  say?: { text: string; as: string }[];
  /**
   * What the voice reads, apart from the captions that draw it: whole sentences with their own punctuation, the same
   * words as the caption lines the voice says (in their spoken form), in order. The captions then only break the
   * text for the picture; the voice reads on over their breaks and pauses where a sentence says so (takes.ts).
   */
  narration?: string[];
  /** The voice to speak the captions with (what the configured speaker understands), and its speed (1 is normal). */
  voice?: string;
  speed?: number;
  /**
   * With a voice: light up the word being spoken (true: a warm yellow; or a colour of your own, and optionally the
   * colour of the words already spoken). Needs the words of the voice, which "--speak" writes.
   */
  captionSpoken?: true | { color?: string; pastColor?: string };
  /**
   * With a voice: 'words' shows each word of a caption when it is spoken; 'whole' shows every line whole at once.
   * Default: as the reference's lines came on screen when that was measured (text.json captionLook.reveal: built
   * word by word or character by character gives 'words'), else whole.
   */
  captionReveal?: 'words' | 'whole';
  /**
   * Which lines are drawn as captions. 'reference' (default): the lines of the beats the reference showed as captions,
   * in its band. 'all': every line, also of a beat the reference only said and of a reference whose captions were not
   * read: each lies where it is said (in the clip that says it, or in the voice-over), in the reference's band when it
   * had one, else in a band near the bottom.
   */
  captionShow?: 'reference' | 'all';
  /**
   * Caption colour and the colour of its outline. Defaults: as the reference's captions looked when that was measured
   * (text.json captionLook: on a plate, outlined, plain), else white on a dark outline.
   */
  captionColor?: string;
  captionOutline?: string;
  /** The words of the reference's bar (sections laid on through the video; retarget/titles.ts), from the left. */
  bar?: string[];
  note?: string;
}

export interface SoundBed { footage: string; shots: [number, number]; in?: number; audio?: number }

/** What is wrong with the beds of a fill: each a clip and a range of shots, the ranges apart. */
export const bedProblems = (beds: unknown, shots: number): Problem[] => {
  if (beds === undefined) return [];
  const example = 'Write "beds": [{ "footage": "assets/film.mp4", "shots": [1, 4] }].';
  if (!Array.isArray(beds)) return [{ level: 'error', at: 'beds', message: '"beds" is a list: the clips whose sound runs on under a range of shots.', fix: example }];
  const taken: number[] = [];
  return beds.flatMap((b: Partial<SoundBed> | null, i): Problem[] => {
    const at = 'beds[' + i + ']';
    const r = b?.shots;
    if (!b || typeof b !== 'object' || typeof b.footage !== 'string' || !b.footage.trim() || !Array.isArray(r) || r.length !== 2 || !r.every((n) => Number.isInteger(n)) || r[0] < 1 || r[1] < r[0] || r[1] > shots)
      return [{ level: 'error', at, message: 'A bed names a clip and the first and last shot its sound lies under, counted from 1 (the video has ' + shots + ' shots).', fix: example }];
    const out: Problem[] = [];
    if (b.in !== undefined && !(Number.isInteger(b.in) && b.in >= 0)) out.push({ level: 'error', at: at + '.in', message: '"in" is the source frame the sound starts at, a whole number from 0.', fix: 'Write "in": 0, or remove it.' });
    out.push(...footageAudioProblems(b.audio as unknown, at + '.audio'));
    for (let k = r[0]; k <= r[1]; k++) {
      if (taken.includes(k)) { out.push({ level: 'error', at: at + '.shots', message: 'Shot ' + k + ' lies under two beds.', fix: 'Give every shot one bed at most.' }); break; }
      taken.push(k);
    }
    return out;
  });
};

export interface RetargetInput {
  measure: Measure;
  /** An explicit output rate; a filled template keeps its already chosen canvas rate. */
  fps?: number;
  text?: TextTrack;
  /** The reference's speech: roles follow it, and speech that no caption covers gets beats of its own. */
  transcript?: Transcript;
  /**
   * The beats when they are known already (a template keeps them), in source frames; shown: false for a beat that was
   * only said. Without them they come from text and transcript. The caption band is set from text's captions either way.
   */
  beats?: { start: number; end: number; shown?: boolean; speech?: 'on-camera' }[];
  /** The confirmed kinds of the reference's speech (describe/speech-kind.ts), for beats read from text and transcript here. */
  kinds?: readonly KindRange[];
  /**
   * The beats whose lines the person of a clip says (dialogue beats a clip's speech covers): the voice never speaks
   * them, their time is the reference's, and a note says so. Their captions are drawn as the beat's "shown" says.
   */
  dialogue?: readonly number[];
  /**
   * How far the beats a clip says were really said from their asked slots, in seconds (template/speech-rules.ts,
   * heardShifts: the clips' measured speech): the caption of such a beat follows what was said.
   */
  heard?: Readonly<Record<number, { start: number; end: number }>>;
  /** How fast the reference's speaker spoke (default: from the transcript), for the warning about lines too long to say. */
  pace?: Pace;
  plan: RetargetPlan;
  /**
   * Speech timing. frames[i] is how long the new caption line i is spoken (0 for an empty line). When given, time is
   * re-flowed: each caption beat takes the length of its spoken line, the pauses between beats stay as the reference
   * has them, and every shot boundary moves with the beat it falls in. Without it, the reference's own timing is kept.
   */
  spoken?: {
    frames: number[];
    /**
     * true: a beat never gets shorter than it is in the reference; a line that is said faster leaves air after it.
     * The video is then as long as its reference unless a line runs over, and every cut stays on the reference's
     * rhythm. false (default): a beat takes the length of its spoken line, shorter or longer.
     */
    hold?: boolean;
    /**
     * next[i]: line i+1 follows line i in the same take of the voice (takes.ts), this many frames after line i starts.
     * Beat i then lasts exactly that long and the next beat begins where its line does: the pause between them is
     * the speaker's, not the reference's, and the picture follows the voice.
     */
    next?: readonly (number | undefined)[];
  };
  /** The words file of the plan's sound, relative to the project: the sound material names it and captions may follow it. */
  wordsFile?: string;
  /**
   * The plan's own sound file when a voice took its place as the plan's sound (--speak): music. It lies under the
   * voice for the whole video, lowered while a line is spoken (timeline/mix.ts), and fades out like any sound of a plan.
   */
  music?: string;
  /** A reviewed source-clock music and effects stem carries its original dynamics and pauses: one gain, no ducking. The fill then sets that gain from the speech (replication/bed-level.ts). */
  continuousReferenceMusic?: boolean;
  /**
   * Where the reference's music stops for a moment (sound/breaks.ts; seconds of the reference), as the music plan
   * records them: the music track gets a gap on each, moved with the shots when time is re-flowed.
   */
  musicBreaks?: readonly { from: number; to: number }[];
  /**
   * The frame rate and length of each footage file the plan names, by its path in the plan: "in": "continue" and the
   * speech of clips are counted on them. The caller reads them (retarget/clips.ts); retarget reads no files.
   */
  footage?: Readonly<Record<string, FootageClock>>;
  /**
   * What each clip made with speech says, by its path (retarget/clips.ts): the shots that play and sound it last until
   * its last word ends, lengthened when they are shorter (runs.ts), and the captions of the beats it says are laid
   * where it says them.
   */
  clipSpeech?: Readonly<Record<string, ClipSpeech>>;
  /**
   * The lines each clip with a speech receipt says, by its path (project/said.ts, as the build reads them): the shots
   * that sound a clip take their length from them ("follow", speech-lengths.ts).
   */
  said?: Readonly<Record<string, SaidClip>>;
  /** Paths (as written in the plan) of AI-generated clips whose spans separate narration must never overlap. */
  nativeClips?: readonly string[];
}

/** How far music lies under a spoken line, in dB (timeline/mix.ts, DUCK_DB); in the pauses and without speech it plays at its own level. */
export const UNDER_VOICE_DB = -DUCK_DB;
/** Seconds over which a plan's sound fades out when it is longer than the video (AudioTrack.fadeOut). */
export const SOUND_FADE_SECONDS = 1;
/**
 * Where the spoken lines start in the re-flowed video, for laying the voice clips on a track. slots: each beat's length
 * in the reference (project frames); reference: the reference's length.
 */
export interface RetargetTiming { starts: number[]; total: number; map: (frame: number) => number; slots: number[]; reference: number }
/** lengths: each segment's frames when some follow speech (video.json then writes "follow" in place of them). */
export interface RetargetOutput extends RetargetResult { timing?: RetargetTiming; lengths?: number[] }
export interface RetargetResult { project?: Project; problems: Problem[]; notes: string[] }

const even = (n: number): number => Math.max(2, Math.round(n / 2) * 2);
const two = (n: number): string => String(n).padStart(2, '0');
const median = (xs: number[]): number => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? 0;
const r4 = (v: number): number => Math.round(v * 1e4) / 1e4;

const transitionSpec = (b: Boundary, toFrames: (n: number) => number, room: number): TransitionSpec | undefined => {
  if (b.kind === 'cut') return undefined;
  const frames = Math.min(Math.max(2, toFrames(b.end - b.start - 1)), room);
  if (frames < 2) return undefined;
  return { transition: b.kind, frames, ...(b.direction ? { direction: b.direction } : {}), ...(b.mode ? { mode: b.mode } : {}), ...(b.via ? { via: b.via } : {}) };
};

export const FILL_KINDS = ['footage', 'picture', 'color', 'card', 'keep', 'scene'] as const;

/** The items of a card: the title at about 40% of the height, the lines stacked below it, entering 5 frames apart. */
const cardItems = (id: string, card: Extract<ShotFill, { card: unknown }>['card'], frames: number): Track[] => {
  const color = card.color ?? '#ffffff';
  const lines = (card.lines ?? []).filter((l) => l.trim());
  const start = Math.min(6, Math.max(0, frames - 12));
  const enter = { preset: 'slide' as const, frames: Math.min(10, Math.max(2, Math.floor(frames / 4))), direction: 'up' as const, distance: 0.06, ease: 'out' as const };
  const title: Track = { id: id + '-title', type: 'text', text: card.title, box: [0.08, lines.length ? 0.3 : 0.4, 0.84, 0.2], style: { size: 0.085, weight: 800, color, align: 'center' }, during: { segment: id, from: start }, enter };
  const rest = lines.map((text, i): Track => ({
    id: id + '-line' + (i + 1), type: 'text', text, box: [0.1, r4(0.52 + i * 0.09), 0.8, 0.085], style: { size: 0.04, weight: 500, color, align: 'center', opacity: 0.86 },
    during: { segment: id, from: Math.min(frames - 2, start + 5 * (i + 1)) }, enter,
  }));
  return [title, ...rest];
};

/** The largest zoom rate a fill may ask for: at 0.3 a picture is a third larger after one second. */
export const MAX_ZOOM_RATE = 0.3;

/** Reject malformed caption overrides before a fill writes a project or requests speech. */
export const captionOptionProblems = (plan: RetargetPlan): Problem[] => [
  ...(['captionColor', 'captionOutline'] as const).flatMap((key) => plan[key] === undefined || (typeof plan[key] === 'string' && plan[key].trim()) ? [] : [{ level: 'error' as const, at: key, message: key + ' is a CSS colour string.', fix: 'Write "' + key + '": "#111111", or remove it.' }]),
  ...(plan.captionShow === undefined || plan.captionShow === 'reference' || plan.captionShow === 'all' ? [] : [{ level: 'error' as const, at: 'captionShow', message: 'captionShow is "reference" (the lines the reference showed as captions) or "all" (every line, where it is said); it is ' + JSON.stringify(plan.captionShow) + '.', allowed: ['reference', 'all'], fix: 'Write "captionShow": "all", or remove it.' }]),
  ...(plan.captionReveal === undefined || plan.captionReveal === 'words' || plan.captionReveal === 'whole' ? [] : [{ level: 'error' as const, at: 'captionReveal', message: 'captionReveal is "words" (each word shows when it is spoken) or "whole" (every line whole at once); it is ' + JSON.stringify(plan.captionReveal) + '.', allowed: ['words', 'whole'], fix: 'Write "captionReveal": "words" or "whole", or remove it to follow the source.' }]),
];

/** Problems of the values of a footage or picture fill that every caller checks the same way: zoom, fit, ground. */
export const fillValueProblems = (s: Record<string, unknown>, at: string): Problem[] => {
  const out: Problem[] = [];
  out.push(...footageAudioProblems(s.audio, at + '.audio'));
  if (s.audio !== undefined && !('footage' in s)) out.push({ level: 'error', at: at + '.audio', message: 'Source audio belongs to a footage fill.', fix: 'Put audio on the video item, or remove it.' });
  if (s.zoom !== undefined && !(typeof s.zoom === 'number' && Math.abs(s.zoom) <= MAX_ZOOM_RATE))
    out.push({ level: 'error', at: at + '.zoom', message: '"zoom" is how much the picture grows per second (0.04 = 4% a second), not a scale; it is ' + JSON.stringify(s.zoom) + ', and the most is ' + MAX_ZOOM_RATE + '.', fix: 'Write "zoom": 0.04 for a slow push in, -0.04 to pull out, or remove it for a still picture.' });
  if (s.fit !== undefined && s.fit !== 'cover' && s.fit !== 'contain')
    out.push({ level: 'error', at: at + '.fit', message: '"fit" is "cover" (fill the canvas, crop what does not fit) or "contain" (show the whole picture on a ground); it is ' + JSON.stringify(s.fit) + '.', allowed: ['cover', 'contain'], fix: 'Write "fit": "contain", or remove it.' });
  if (s.ground !== undefined && (typeof s.ground !== 'string' || !s.ground.trim()))
    out.push({ level: 'error', at: at + '.ground', message: '"ground" is the colour around a picture that is shown whole, such as "#101014".', fix: 'Write "ground": "#101014".' });
  out.push(...viewValueProblems(s, at, 'footage' in s));
  if (s.overlay !== undefined) out.push(...overlayProblems(s.overlay, at + '.overlay', 'footage' in s || 'picture' in s));
  return out;
};

/** [x, y, width, height] in fractions of the canvas or a picture, inside it. */
export const isFractionBox = (v: unknown): v is Box =>
  Array.isArray(v) && v.length === 4 && v.every((x) => typeof x === 'number' && Number.isFinite(x)) && v[0] >= 0 && v[1] >= 0 && v[2] > 0 && v[3] > 0 && v[0] + v[2] <= 1 + 1e-6 && v[1] + v[3] <= 1 + 1e-6;

/** An overlay of a fill: { "scene": "scenes/x.html", "slots"?: { ... }, "offset"?: seconds, "opening"?: box }, on a footage or picture shot. */
const overlayProblems = (o: unknown, at: string, allowed: boolean): Problem[] => {
  const example = 'Write "overlay": { "scene": "scenes/marks.html" } on a "footage" or "picture" shot.';
  if (!allowed) return [{ level: 'error', at, message: 'An overlay is drawn over footage or a picture; this shot has neither.', fix: 'Remove "overlay", or draw everything in the shot\'s scene.' }];
  const rec = typeof o === 'object' && o !== null && !Array.isArray(o) ? (o as Record<string, unknown>) : undefined;
  if (!rec || typeof rec.scene !== 'string' || !rec.scene.trim()) return [{ level: 'error', at, message: 'An overlay is { "scene": "<an HTML file of the project>" } with optional "slots" and "offset".', fix: example }];
  const out: Problem[] = [];
  if (rec.slots !== undefined && !(typeof rec.slots === 'object' && rec.slots !== null && !Array.isArray(rec.slots) && Object.values(rec.slots).every((v) => typeof v === 'string')))
    out.push({ level: 'error', at: at + '.slots', message: '"slots" gives the overlay\'s data-slot places new content: an object from a slot name to a text (or a picture path).', fix: 'Write "slots": { "title": "new words" }, or remove it.' });
  if (rec.offset !== undefined && !(typeof rec.offset === 'number' && rec.offset >= 0)) out.push({ level: 'error', at: at + '.offset', message: '"offset" is seconds (0 or more) added to the overlay\'s clock.', fix: 'Write "offset": 1.2, or remove it.' });
  if (rec.opening !== undefined && !isFractionBox(rec.opening)) out.push({ level: 'error', at: at + '.opening', message: '"opening" is where the overlay leaves the footage visible, [x, y, width, height] in fractions of the canvas, inside it; it is ' + JSON.stringify(rec.opening) + '.', fix: 'Write "opening": [0.02, 0.08, 0.36, 0.75] for an opening on the left, or remove it (check measures the opening anyway).' });
  return out;
};

const checkPlan = (plan: RetargetPlan, shots: number, beats: { shown: boolean }[], places: number[]): Problem[] => {
  const out: Problem[] = [...captionOptionProblems(plan), ...(Array.isArray(plan.shots) ? [...bedProblems(plan.beds, shots), ...continueProblems(plan.shots), ...itemContinueProblems(plan.shots)] : [])];
  if (!Array.isArray(plan.shots)) return [{ level: 'error', at: 'shots', message: 'The plan needs "shots": one entry per shot of the reference (' + shots + ').', fix: 'Add "shots": [ ... ] with ' + shots + ' entries.' }];
  if (plan.shots.length !== shots) {
    out.push({ level: 'error', at: 'shots', message: 'The plan has ' + plan.shots.length + ' shots; the reference has ' + shots + '. They are matched by position.', fix: plan.shots.length < shots ? 'Add ' + (shots - plan.shots.length) + ' more entries (see timeline.md for what each shot is).' : 'Remove the last ' + (plan.shots.length - shots) + ' entries.' });
  }
  plan.shots.forEach((s, k) => {
    const kinds = FILL_KINDS.filter((key) => key in s);
    if (kinds.length !== 1) out.push({ level: 'error', at: 'shots[' + k + ']', message: 'A shot is filled by exactly one of ' + FILL_KINDS.join(', ') + '; this one has ' + (kinds.length ? kinds.join(' and ') : 'none') + '.', allowed: [...FILL_KINDS], fix: 'For example { "footage": "assets/clip.mp4", "in": 0 }.' });
    if ('card' in s && !s.card?.title?.trim()) out.push({ level: 'error', at: 'shots[' + k + '].card.title', message: 'A card needs a title.', fix: 'Add "title": "..." (a few words).' });
    if ('scene' in s && (typeof s.scene !== 'string' || !s.scene.trim())) out.push({ level: 'error', at: 'shots[' + k + '].scene', message: 'A scene is the path of an HTML file in the project, such as "scenes/shot-01.html".', fix: 'Write "scene": "scenes/shot-01.html".' });
    const at = 'shots[' + k + ']', shot = s as Record<string, unknown>;
    out.push(...fillValueProblems(shot, at), ...shotItemProblems(shot, at), ...wordProblems(shot, at, places[k] ?? 0));
  });
  return plan.captions ? [...out, ...countProblem(plan.captions.length, beats)] : out;
};

/** The count of a plan's lines against the beats. As many lines as shown beats, when some beats are spoken only, is a plan written for the captions alone. */
const countProblem = (lines: number, beats: { shown: boolean }[]): Problem[] => {
  const n = beats.length, shown = beats.filter((b) => b.shown).length;
  if (lines === n) return [];
  const has = 'The plan has ' + lines + ' caption lines; the reference has ' + n + (shown === n ? ' caption beats.' : ' beats (' + shown + ' shown, ' + (n - shown) + ' spoken only; timeline.md numbers them).') + ' They are matched by position.';
  if (lines > 0 && lines === shown && shown < n)
    return [{ level: 'error', at: 'captions', message: has + ' A line is needed for the spoken-only beats too.', fix: 'Write one line per beat, in the order of timeline.md: captions[i] is beat i. A spoken-only line is spoken (--speak) and not drawn.' }];
  if (lines > n) return [{ level: 'error', at: 'captions', message: has, fix: 'Remove ' + (lines - n) + ' lines, or join short lines.' }];
  return [{ level: 'warning', at: 'captions', message: has + ' The last ' + (n - lines) + ' beats stay without a caption.', fix: 'Add lines, or leave it if the ending should be silent.' }];
};

/** The caption band of the reference: where the lines sit and how large they are. */
const captionLayout = (cues: TextCue[]): { box: Box; size: number } => {
  const size = median(cues.map((c) => c.size));
  const centre = median(cues.map((c) => c.box[1] + c.box[3] / 2));
  // Room for two lines around the measured centre, 84% of the width. Near an edge the box gets lower rather than
  // moving, so that a single line still sits where the reference's lines sit.
  const half = Math.max(size * 0.6, Math.min(size * 1.4, centre - 0.01, 0.99 - centre));
  return { box: [0.08, r4(centre - half), 0.84, r4(2 * half)], size: r4(size * 0.92) };
};

/** The band of captions drawn for a reference that showed none ("captionShow": "all"): near the bottom, clear of the edge. */
const defaultLayout = (width: number, height: number): { box: Box; size: number } => {
  const wide = width > height, size = wide ? 0.052 : 0.034, centre = wide ? 0.87 : 0.8, half = size * 1.4;
  return { box: [0.08, r4(centre - half), 0.84, r4(2 * half)], size };
};

/** A caption line as it is to be spoken: every "say" entry applied. */
export const spokenForm = (line: string, say: RetargetPlan['say']): string =>
  (say ?? []).reduce((s, x) => s.split(x.text).join(x.as), line);

/** Frames of air after a spoken line before its caption may give way to the next. */
export const LINE_TAIL = 4;

/**
 * The re-flow: a piecewise linear map from the reference's time to the new time. Its knots are the start and the
 * end of every caption beat; before the first beat and after the last, time passes as in the reference. With hold,
 * a beat is at least as long as it was.
 */
export const reflow = (beats: { start: number; end: number }[], spoken: number[], total: number, hold = false, next: readonly (number | undefined)[] = []): { map: (frame: number) => number; starts: number[]; ends: number[]; total: number } => {
  const knots: [number, number][] = [[0, 0]];
  const starts: number[] = [], ends: number[] = [];
  let shift = 0;
  beats.forEach((b, i) => {
    const was = b.end - b.start;
    const tied = beats[i + 1] ? next[i] : undefined;
    const length = tied !== undefined ? Math.max(1, tied) : spoken[i] ? Math.max(hold ? was : 0, (spoken[i] as number) + LINE_TAIL) : was;
    const start = b.start + shift;
    starts.push(start);
    ends.push(start + length);
    knots.push([b.start, start], [b.end, start + length]);
    shift += length - (b.end - b.start);
    // The next beat may begin before this one's new end only if the reference let them touch: keep at least no overlap.
    const after = beats[i + 1];
    // A line that follows in the same take starts where the voice says it: the reference's pause gives way.
    if (after && tied !== undefined) shift = start + length - after.start;
    else if (after && after.start + shift < start + length) shift = start + length - after.start;
  });
  knots.push([total, total + shift]);
  const map = (frame: number): number => {
    for (let k = 1; k < knots.length; k++) {
      const [x0, y0] = knots[k - 1] as [number, number], [x1, y1] = knots[k] as [number, number];
      if (frame <= x1 || k === knots.length - 1) return x1 === x0 ? y1 : Math.round(y0 + ((frame - x0) * (y1 - y0)) / (x1 - x0));
    }
    return frame;
  };
  return { map, starts, ends, total: total + shift };
};

/**
 * The reference's measurement on the re-flowed clock: every boundary, shot and event moved by the same map as the
 * project was. A re-flowed remake is scored against this, not against the reference's own clock, or every cut that
 * moved with its spoken line would count as wrong. Rhythm and the picture signature are tied to the old clock and
 * are left empty.
 */
export const reflowMeasure = (m: Measure, map: (frame: number) => number, total: number, requestedFps?: number): Measure => {
  const fps = targetFps(m.source.fps, requestedFps);
  const ratio = fps / m.source.fps;
  const at = (frame: number): number => map(Math.round(frame * ratio));
  return {
    version: 1,
    source: { ...m.source, fps, frames: total, duration: total / fps },
    boundaries: m.boundaries.map((b) => {
      const frame = at(b.frame);
      // A transition keeps its own length; only where it sits moves.
      return { ...b, frame, start: frame - Math.round((b.frame - b.start) * ratio), end: frame + Math.round((b.end - b.frame) * ratio) };
    }),
    shots: m.shots.map((s) => ({
      ...s, start: at(s.start), end: at(s.end),
      events: s.events.map((e) => { const start = at(e.start); return { ...e, start, end: start + Math.max(1, Math.round((e.end - e.start) * ratio)) }; }),
    })),
    rhythm: { step: m.rhythm.step, change: [] },
    signature: { ...m.signature, count: 0, data: '' },
  };
};

/** The beats of the input (given, or read from its text and speech), the caption cues that set the band, and the text with its roles. */
const beatsOf = (input: RetargetInput): { beats: { start: number; end: number; shown: boolean }[]; captions: TextCue[]; text?: TextTrack } => {
  if (input.beats) {
    const captions = (input.text?.cues ?? []).filter((c) => c.role === 'caption').sort((a, b) => a.start - b.start);
    return { beats: input.beats.map((b) => ({ start: b.start, end: b.end, shown: b.shown !== false })), captions, ...(input.text ? { text: input.text } : {}) };
  }
  const m = input.measure;
  const r = referenceBeats({ ...(input.text ? { text: input.text } : {}), ...(input.transcript ? { transcript: input.transcript } : {}), total: m.source.frames, boundaries: m.boundaries.map((b) => b.frame), ...(input.kinds ? { kinds: input.kinds } : {}) });
  return { beats: r.beats, captions: r.captions, ...(r.text ? { text: r.text } : {}) };
};

export const retarget = (input: RetargetInput): RetargetOutput => {
  const { measure: m } = input;
  // Words a line marks *like this* are drawn in the highlight colour (marks.ts); all else reads the line without its marks.
  const marked = (input.plan.captions ?? []).map(unmark);
  const plan: RetargetPlan = input.plan.captions ? { ...input.plan, captions: marked.map((l) => l.text) } : input.plan;
  const read = beatsOf(input);
  const captionCues = read.captions;
  // Where the reference laid words over its shots (its titles), in its own frames from each shot's start.
  const places = titlePlaces(m, read.text ?? input.text).map((xs) => xs.map((x) => x.place));
  const bar = barPlaces(m, read.text ?? input.text);
  const problems = [...checkPlan(plan, m.shots.length, read.beats, places.map((p) => p.length)), ...barProblems(plan.bar, bar?.places.length ?? 0)];
  if (problems.some((p) => p.level === 'error')) return { problems, notes: [] };
  const notes: string[] = [];
  const fps = targetFps(m.source.fps, input.fps);
  const ratio = fps / m.source.fps;
  const toFrames = (n: number): number => Math.round(n * ratio);
  const refTotal = toFrames(m.source.frames);
  const beats = read.beats.map((b) => ({ start: toFrames(b.start), end: Math.min(toFrames(b.end), refTotal), shown: b.shown }));
  const slots = beats.map((b) => b.end - b.start);
  if (!input.spoken) problems.push(...paceWarnings(plan.captions ?? [], slots, fps, input.pace ?? paceOf(input.transcript)), ...narrationWarning(plan.captions ?? [], slots, fps, input.pace ?? paceOf(input.transcript)));
  const refShotStarts = m.shots.map((s) => toFrames(s.start));
  const nativeFiles = new Set<string>([...(input.nativeClips ?? []), ...Object.keys(input.clipSpeech ?? {})]);
  const cleared = input.spoken && nativeFiles.size
    ? clearNativeCuts(beats, input.spoken.frames, refShotStarts, refTotal, plan.shots, nativeFiles)
    : { beats, shotStarts: refShotStarts };
  const flow = input.spoken ? reflow(cleared.beats, input.spoken.frames, refTotal, input.spoken.hold === true, input.spoken.next) : undefined;
  const voiced = (frame: number): number => (flow ? flow.map(frame) : frame);
  const voicedShotStarts = cleared.shotStarts.reduce<number[]>((acc, f, k) => {
    const v = voiced(f);
    return [...acc, k === 0 ? v : Math.max(v, (acc[k - 1] ?? 0) + 1)];
  }, []);
  // A clip made with speech is heard whole: the shots that play it last until its last word ends (runs.ts), on top of the voice's re-flow.
  const held = holdSpeech(input, voicedShotStarts, flow ? flow.total : refTotal, fps);
  problems.push(...held.problems);
  if (held.problems.some((p) => p.level === 'error')) return { problems, notes: [] };
  const baseStretch = held.stretch.map;
  const preStarts = voicedShotStarts.map(baseStretch);
  const preTotal = held.stretch.total;
  const preBeatStarts = flow ? flow.starts.map(baseStretch) : beats.map((b) => baseStretch(b.start));
  const itemsCleared = flow && input.spoken && nativeFiles.size
    ? clearNativeItems(plan.shots, preStarts, preTotal, preBeatStarts, input.spoken.frames, nativeFiles, fps, input.footage, input.clipSpeech)
    : { map: (f: number) => f, total: preTotal, spans: new Map<number, Map<number, [number, number]>>() };
  const total0 = itemsCleared.total;
  const starts0 = preStarts.map(itemsCleared.map);
  const lengths0 = m.shots.map((_s, k) => Math.max(1, (starts0[k + 1] ?? total0) - (starts0[k] ?? 0)));
  // The source frame of every footage shot: "continue" from where the shot before stopped, on the final lengths.
  const placed0 = sourceStarts(plan.shots, lengths0, fps, input.footage);
  if (placed0.problems.length) return { problems: [...problems, ...placed0.problems], notes: [] };
  // A clip block: a clip that plays on over shots in a row is one segment (blocks.ts): blockOf[k] is the shot its block starts with.
  const blockOf = shotBlocks(plan.shots, plan.keepCuts === true);
  // Shots that sound a clip's speech take their length from it, the reference's being the estimate it was asked for
  // (speech-lengths.ts); not under a voice-over, whose lines lie on frames of the whole video.
  const sl = input.spoken ? undefined : speechLengths({ shots: plan.shots, blockOf, lengths: lengths0, ins: placed0.ins, fps, beats, refStarts: refShotStarts, refTotal, ...(input.footage ? { footage: input.footage } : {}), ...(input.said ? { said: input.said } : {}), ...(plan.beds ? { beds: plan.beds } : {}) });
  problems.push(...(sl?.problems ?? []));
  const following = sl !== undefined && sl.follow.size > 0;
  const lengths = following ? sl.lengths : lengths0;
  const starts = following ? lengths.reduce<number[]>((acc, n, k) => [...acc, (acc[k] ?? 0) + n], [0]).slice(0, lengths.length) : starts0;
  const total = following ? lengths.reduce((n, x) => n + x, 0) : total0;
  const moved = following ? knotMap([...starts0, total0], [...starts, total]) : (f: number) => f;
  const stretch = (frame: number): number => moved(itemsCleared.map(baseStretch(frame)));
  const at = (frame: number): number => stretch(voiced(frame));
  const retimed = Boolean(flow || held.holds.length || total !== preTotal || (following && lengths.some((n, k) => n !== lengths0[k])));
  const placed = following ? sourceStarts(plan.shots, lengths, fps, input.footage) : placed0;
  const ins = placed.ins;
  const said = saidBeats({ shots: plan.shots, starts, lengths, ins, fps, itemSpans: itemsCleared.spans, ...(input.footage ? { footage: input.footage } : {}), ...(input.clipSpeech ? { speech: input.clipSpeech } : {}), ...(plan.beds ? { beds: plan.beds } : {}) });
  const materials: Material[] = [];
  const use = (file: string, kind: Material['kind']): string => {
    const found = materials.find((x) => x.file === file);
    if (found) return found.id;
    const id = kind + '-' + (materials.filter((x) => x.kind === kind).length + 1);
    materials.push({ id, kind, file });
    return id;
  };
  const baseOf = (fill: ShotFill, k: number, subject?: Subject): Base => {
    const view = 'footage' in fill || 'picture' in fill ? { fit: fill.fit ?? ('cover' as const), ...(fill.ground ? { ground: fill.ground } : {}) } : { fit: 'cover' as const };
    const shown = 'footage' in fill || 'picture' in fill ? { ...(fill.focus ? { focus: fill.focus } : {}), ...(fill.overlay ? { overlay: fill.overlay } : {}), ...(subject ? { subject } : {}) } : {};
    if ('footage' in fill) return { material: use(fill.footage, 'video'), ...view, ...shown, ...(ins[k] ? { in: ins[k] } : {}), ...(fill.speed && fill.speed !== 1 ? { speed: fill.speed } : {}), ...(fill.audio !== undefined ? { audio: fill.audio } : {}), ...(fill.resample ? { resample: fill.resample } : {}) };
    if ('picture' in fill) return { material: use(fill.picture, 'image'), ...view, ...shown, ...(fill.zoom ? { camera: { zoom: fill.zoom } } : {}) };
    if ('color' in fill) return { color: fill.color };
    if ('scene' in fill) return { scene: fill.scene, ...(fill.slots ? { slots: fill.slots } : {}) };
    if ('card' in fill) {
      const bg = fill.card.background ?? ['#141a2e', '#0b0d17'];
      return { color: typeof bg === 'string' ? bg : { type: 'linear', angle: 160, stops: [{ at: 0, color: bg[0] }, { at: 1, color: bg[1] }] } };
    }
    return { material: use('assets/reference.mp4', 'video'), fit: 'cover', in: m.shots[k]?.start ?? 0 };
  };
  const shotAt = (k: number): ShotSpan => {
    const b = blockOf[k] ?? k, from = (starts[k] ?? 0) - (starts[b] ?? 0);
    return { id: 'shot-' + two(b + 1), key: 'shot-' + two(k + 1), ...(blockOf.filter((x) => x === b).length > 1 ? { from, to: from + (lengths[k] ?? 1) } : {}) };
  };
  const joined = blockOf.filter((b, k) => b !== k).length;
  if (joined) notes.push(joined + ' shot(s) play the clip of the shot before on and are one segment with it (' + [...new Set(blockOf.filter((b, k) => b !== k))].map((b) => '"shot-' + two(b + 1) + '"').join(', ') + '): a single block of the timeline, cut where the clip itself cuts. "keepCuts": true makes every shot a segment.');
  const segments: Segment[] = m.shots.flatMap((_shot, k): Segment[] => {
    if (blockOf[k] !== k) return [];
    const fill = plan.shots[k] as ShotFill;
    const frames = lengths.reduce((n, x, j) => (blockOf[j] === k ? n + x : n), 0);
    // A subject is in the clip's own time: the block's base takes the first one its shots give.
    const subject = plan.shots.flatMap((f, j) => (blockOf[j] === k && ('footage' in f || 'picture' in f) && f.subject ? [f.subject] : []))[0];
    const follow = sl?.follow.get(k);
    const segment: Segment = { id: 'shot-' + two(k + 1), ...(follow ? { follow } : { frames: frames || 1 }), base: continuing(baseOf(fill, k, subject), sl?.continues.has(k) === true) };
    const into = k > 0 ? m.boundaries[k - 1] : undefined;
    // Footage that is kept carries its own transition; new content gets the measured one.
    const keptBoth = 'keep' in fill && k > 0 && 'keep' in (plan.shots[k - 1] as ShotFill);
    if (into && !keptBoth) {
      const spec = transitionSpec(into, toFrames, Math.min(lengths[k - 1] ?? 1, lengths[k] ?? 1));
      if (spec) segment.in = spec;
    }
    return [segment];
  });
  const tracks: Track[] = plan.shots.flatMap((fill, k) => [
    ...('card' in fill ? cardItems('shot-' + two(k + 1), fill.card, lengths[k] ?? 1) : []),
    ...(fill.items?.length ? itemTracks('shot-' + two(k + 1), fill.items, use, lengths[k] ?? 1, itemsCleared.spans.get(k), sl?.playsOn.get(k)) : []),
    ...(fill.words?.length ? wordTracks('shot-' + two(k + 1), fill.words, places[k] ?? [], (f) => at(toFrames((m.shots[k]?.start ?? 0) + f)) - (starts[k] ?? 0), lengths[k] ?? 1) : []),
  ]);
  if (bar && plan.bar?.length) tracks.push(...barTracks(bar, plan.bar, m.shots.map((_s, k) => shotAt(k)), total));
  for (const n of [emptyWords(plan.shots as unknown as Record<string, unknown>[], places), barNote(bar, plan.bar)]) if (n) notes.push(n);
  const lines = plan.captions ?? [];
  const showAll = plan.captionShow === 'all';
  const drawn = (i: number): boolean => showAll || beats[i]?.shown === true;
  if ((captionCues.length || showAll) && lines.some((l, i) => l.trim() && drawn(i))) {
    const layout = captionCues.length ? captionLayout(captionCues) : defaultLayout(m.source.width, m.source.height);
    const first = segments[0]?.id ?? 'shot-01';
    // A beat one of the clips whose lengths follow speech says; a span in the segment a frame of the video lies in.
    const saysBeat = (i: number): boolean => [...(sl?.files ?? [])].some((f) => [...(input.said?.[f]?.lines ?? []), ...(input.said?.[f]?.asked ?? [])].some((l) => l?.beat === i));
    const inSegment = (from: number, to: number): { segment: string; from: number; to: number } => {
      const k = blockOf.reduce((b, head, j) => (head === j && (starts[j] ?? 0) <= from ? j : b), 0);
      return { segment: 'shot-' + two(k + 1), from: from - (starts[k] ?? 0), to: to - (starts[k] ?? 0) };
    };
    // As the reference's lines looked (its plate, outline or plain letters); without that measured, an outline and a
    // soft shadow keep a line legible on light and dark footage alike.
    const look = captionStyle(read.text?.captionLook, plan, layout.size);
    const lit = highlightColour(read.text?.captionLook, look.color);
    // Only a beat the reference showed is drawn; a beat it only said keeps the picture as it was.
    const cues = beats.flatMap((b, i) => {
      const text = (lines[i] ?? '').trim();
      if (!text || !drawn(i)) return [];
      // The next line may start where this one ends; a cue never runs into the next one. A line a clip of the plan
      // says lies where the clip says it in its shots (runs.ts, saidBeats); else it follows the time it was measured
      // at (input.heard), by the same offset from its slot.
      const clip = said.get(i), shift = clip ? undefined : input.heard?.[i];
      const asked = stretch(flow ? (flow.starts[i] ?? 0) : b.start);
      const from = clip ? clip.from : shift ? Math.max(0, asked + Math.round(shift.start * fps)) : asked;
      const end = clip ? clip.to : stretch(flow ? (flow.ends[i] ?? 0) : b.end) + (shift ? Math.round(shift.end * fps) : 0);
      const after = beats[i + 1];
      const next = said.get(i + 1)?.from ?? (flow ? stretch(flow.starts[i + 1] ?? flow.total) : (shift || clip) && after ? stretch(after.start) : total);
      const to = Math.min(end, next, total);
      const marks = marked[i]?.marks ?? [];
      // With lengths that follow speech, a line a following clip says is placed by its beat when the project is built,
      // and any other line in the segment it starts in, so that it stays in place when a length before it moves.
      const during = following && clip && saysBeat(i) ? { beat: i } : following ? inSegment(from, to) : { segment: first, from, to };
      return to > from ? [{ text, during, ...(marks.length ? { spans: markSpans(marks, lit) } : {}) }] : [];
    });
    // Captions can follow the spoken word only when the sound's words are known.
    const follows = Boolean(input.wordsFile && plan.sound);
    // As the reference's lines came on screen: built up there, built up here, unless the fill says otherwise.
    const measured = read.text?.captionLook?.reveal;
    const built = plan.captionReveal === 'words' || (plan.captionReveal === undefined && measured !== undefined && measured.kind !== 'whole' && measured.confidence >= 0.6);
    tracks.push({
      id: 'captions', type: 'caption', box: layout.box,
      style: {
        ...look,
        ...(follows && plan.captionSpoken ? { spoken: { color: (plan.captionSpoken === true ? undefined : plan.captionSpoken.color) ?? '#ffd84a', ...(plan.captionSpoken !== true && plan.captionSpoken.pastColor ? { past: { color: plan.captionSpoken.pastColor } } : {}) } } : {}),
      },
      ...(follows && (plan.captionSpoken || built) ? { words: true as const } : {}),
      ...(follows && built ? { reveal: 'words' as const } : {}),
      cues,
    });
    notes.push(cues.length + ' caption lines placed ' + (showAll ? 'where each is said ("captionShow": "all"; band at ' : 'on the reference\'s caption beats (band at ') + Math.round((layout.box[1] + layout.box[3] / 2) * 100) + '% of the height).');
  }
  (plan.beds ?? []).forEach((bed, i) => {
    const [a, b] = bed.shots;
    const first = plan.shots[a - 1];
    const from = bed.in ?? (first && 'footage' in first && first.footage === bed.footage ? (ins[a - 1] ?? 0) : 0);
    const frames = lengths.slice(a - 1, b).reduce((n, x) => n + x, 0);
    const place = shotAt(a - 1), off = place.from ?? 0;
    tracks.push({ id: 'bed-' + (i + 1), type: 'audio', material: use(bed.footage, 'video'), bed: true, ...(from ? { in: from } : {}), ...(bed.audio !== undefined ? { gain: bed.audio } : {}), during: { segment: place.id, from: off, to: off + frames } });
  });
  // The music stops where the reference's does: gaps on the music track, on the re-flowed clock when time was re-flowed.
  const gaps = gapsOf(input.musicBreaks ?? [], { fps, ...(retimed ? { map: at } : {}), total: total / fps });
  const musicMix = input.continuousReferenceMusic ? { gain: -6 } : gaps.length ? { gaps } : {};
  const musicHere = Boolean((plan.sound && !input.wordsFile) || (input.music && input.music !== plan.sound));
  if (gaps.length && musicHere) notes.push('The music stops where the reference\'s does (the music plan\'s breaks): "gaps" ' + gaps.map(([a, b]) => a.toFixed(2) + '-' + b.toFixed(2) + ' s').join(', ') + (retimed ? ', moved with the re-flowed shots.' : ', at the reference\'s times.'));
  if (plan.sound) {
    const id = use(plan.sound, 'audio');
    const material = materials.find((x) => x.id === id);
    if (material && input.wordsFile) material.words = input.wordsFile;
    // The voice the engine mixed is as long as the video; a file of the plan's own may be longer and then ends softly.
    // The layers of the mix (timeline/mix.ts): the voice with the frames its lines are spoken on, or the plan's sound as music.
    const spokenLines = flow && input.spoken ? input.spoken.frames.flatMap((n, i): [number, number][] => (n > 0 ? [[stretch(flow.starts[i] ?? 0), Math.min(total, stretch(flow.starts[i] ?? 0) + n)]] : [])) : [];
    tracks.push(input.wordsFile ? { id: 'sound', type: 'audio', material: id, role: 'voice', lines: spokenLines } : { id: 'sound', type: 'audio', material: id, role: 'music', fadeOut: SOUND_FADE_SECONDS, ...musicMix });
  }
  if (input.music && input.music !== plan.sound) {
    tracks.push({ id: 'music', type: 'audio', material: use(input.music, 'audio'), role: 'music', fadeOut: SOUND_FADE_SECONDS, ...musicMix });
    notes.push(input.continuousReferenceMusic ? 'The reference music and effects play continuously at one gain; they do not give way to single lines.' : 'The fill\'s sound (' + input.music + ') lies under the voice: ' + -UNDER_VOICE_DB + ' dB lower while a line is spoken, at its own level in the pauses.');
  }
  const dialogue = (input.dialogue ?? []).filter((i) => (lines[i] ?? '').trim());
  if (dialogue.length) notes.push(dialogue.length + ' line(s) are said by the person of a clip (' + dialogue.map((i) => 'captions[' + i + ']').join(', ') + '): the voice-over does not read them, and their clips are heard at full level.');
  if ((plan.captionSpoken || plan.captionReveal === 'words') && !input.wordsFile) notes.push('captionSpoken and captionReveal need a voice with words; they were left out. Use --speak.');
  const kept = plan.shots.filter((s) => 'keep' in s).length;
  if (kept) notes.push(kept + ' shot(s) keep the reference\'s own footage; copy the reference to assets/reference.mp4 in the project.');
  const unshown = showAll ? [] : lines.flatMap((l, i) => (l.trim() && beats[i] && !beats[i]?.shown && !(input.dialogue ?? []).includes(i) ? [i] : []));
  if (unshown.length) notes.push(unshown.length + ' line(s) belong to beats the reference only said (' + unshown.map((i) => 'captions[' + i + ']').join(', ') + '): ' + (input.spoken ? 'they are spoken and not drawn.' : 'without a voice (--speak) they are neither shown nor heard.') + ' To draw every line where it is said, write "captionShow": "all" in the fill; never add a caption track to video.json by hand.');
  const marks = [...new Set((read.text?.cues ?? []).filter((c) => c.role === 'watermark').map((c) => c.text))];
  if (marks.length) notes.push('The reference\'s watermark (' + marks.slice(0, 3).join(', ') + ') is not re-created.');
  const project: Project = {
    version: 1, canvas: { width: even(m.source.width), height: even(m.source.height), fps }, materials, segments, tracks,
    note: plan.note ?? 'retargeted from a measured reference: its shots, transitions and caption beats, with new content',
  };
  if (Math.abs(m.source.fps - fps) > 1) notes.push('The reference runs at ' + Number(m.source.fps.toFixed(2)) + ' frames a second; the project is made at ' + fps + ', keeping every cut, caption and word where it is in time.');
  if (flow) notes.push('Time was re-flowed to the spoken lines: ' + refTotal + ' frames in the reference, ' + total + ' now.');
  const followsRun = (first: number, last: number): boolean => blockOf.slice(first, last + 1).some((b) => sl?.follow.has(b));
  notes.push(...holdNotes(held.holds.filter((h) => !followsRun(h.run.first, h.run.last)), fps));
  if (following) notes.push(followNote(sl, blockOf, refShotStarts.map((f, k) => (refShotStarts[k + 1] ?? refTotal) - f), lengths, fps));
  const timing = { starts: flow ? flow.starts.map(stretch) : beats.map((b) => at(b.start)), total, map: at, slots, reference: refTotal };
  // The lengths of segments that follow speech, as the build settles them: for what reads the project before a build.
  const segmentLengths = following ? [...new Set(blockOf)].map((b) => lengths.reduce((n, v, j) => (blockOf[j] === b ? n + v : n), 0)) : undefined;
  return { project, problems, notes, ...(retimed ? { timing } : {}), ...(segmentLengths ? { lengths: segmentLengths } : {}) };
};

/** The runs of clips made with speech that must be lengthened to hold it (runs.ts), and the map that does it. */
const holdSpeech = (input: RetargetInput, starts: number[], total: number, fps: number) => {
  const lengths = starts.map((s, k) => Math.max(1, (starts[k + 1] ?? total) - s));
  const r = speechHolds({ shots: input.plan.shots, starts, lengths, fps, tail: LINE_TAIL, ...(input.footage ? { footage: input.footage } : {}), ...(input.clipSpeech ? { speech: input.clipSpeech } : {}), ...(input.plan.beds ? { beds: input.plan.beds } : {}) });
  return { ...r, stretch: stretchMap(r.holds, total) };
};

const shotHasNativeEdge = (shot: ShotFill | undefined, native: ReadonlySet<string>, edge: 'start' | 'end'): boolean => {
  if (!shot) return false;
  if ('footage' in shot && native.has(shot.footage)) return true;
  return (shot.items ?? []).some((item) => 'video' in item && native.has(item.video) && (edge === 'start' ? !item.span || item.span[0] === 0 : !item.span || item.span[1] === 1));
};

/**
 * Keeps spoken narration beats from straddling an AI-clip shot boundary in reference time:
 * - A narration beat starting slightly before a preceding AI shot ends moves its start to that cut (so it starts after the AI clip).
 * - A narration beat starting before a following AI shot and crossing into it pushes that AI shot's cut to the beat's end (so the narration finishes before the AI clip begins).
 */
const clearNativeCuts = <T extends { start: number; end: number }>(
  beats: readonly T[],
  spoken: readonly number[],
  refShotStarts: readonly number[],
  refTotal: number,
  shots: readonly ShotFill[],
  native: ReadonlySet<string>,
): { beats: T[]; shotStarts: number[] } => {
  const nextBeats = beats.map((b) => ({ ...b }));
  const shotStarts = [...refShotStarts];
  for (let k = 1; k < shots.length; k++) {
    const cut = refShotStarts[k] ?? 0;
    const shotEnd = refShotStarts[k + 1] ?? refTotal;
    const prevEndsNative = shotHasNativeEdge(shots[k - 1], native, 'end');
    const currStartsNative = shotHasNativeEdge(shots[k], native, 'start');
    if (prevEndsNative && !currStartsNative) {
      for (let i = 0; i < nextBeats.length; i++) {
        if (!spoken[i]) continue;
        const b = nextBeats[i] as T;
        if (b.start < cut && b.end > cut) {
          b.start = cut;
          b.end = Math.max(b.end, cut + 1);
        }
      }
    } else if (!prevEndsNative && currStartsNative) {
      for (let i = 0; i < nextBeats.length; i++) {
        if (!spoken[i]) continue;
        const b = nextBeats[i] as T;
        if (b.start < cut && b.end > cut) {
          shotStarts[k] = Math.max(shotStarts[k] ?? cut, Math.min(shotEnd - 1, b.end));
        }
      }
    }
  }
  return { beats: nextBeats, shotStarts };
};

/**
 * Keeps partial-shot AI video items (such as picture-in-picture clips) clear of narration lines in the same shot:
 * - Nudges a PiP item's entry past a preceding narration line that runs a few frames over it.
 * - Stretches the segment before a following narration line when the PiP clip's speech needs more room, and ends the
 *   PiP item before that narration line starts so voice-over and AI clip never overlap.
 */
const clearNativeItems = (
  shots: readonly ShotFill[],
  starts: readonly number[],
  total: number,
  beatStarts: readonly number[],
  spoken: readonly number[],
  native: ReadonlySet<string>,
  fps: number,
  footage?: Readonly<Record<string, FootageClock>>,
  clipSpeech?: Readonly<Record<string, ClipSpeech>>,
): { map: (frame: number) => number; total: number; spans: Map<number, Map<number, [number, number]>> } => {
  interface ItemHold { start: number; frames: number; need: number }
  const holds: ItemHold[] = [];
  const pending: { k: number; j: number; fromOffset: number; beforeBeat?: number; span?: [number, number] }[] = [];
  const lines = spoken.flatMap((n, i) => (n > 0 ? [{ i, start: beatStarts[i] ?? 0, end: (beatStarts[i] ?? 0) + n }] : []));
  for (let k = 0; k < shots.length; k++) {
    const shot = shots[k];
    if (!shot?.items?.length) continue;
    const segStart = starts[k] ?? 0;
    const segEnd = starts[k + 1] ?? total;
    const segLen = Math.max(1, segEnd - segStart);
    shot.items.forEach((item, j) => {
      if (!('video' in item) || !native.has(item.video) || !item.span) return;
      const [f0, f1] = itemSpan(segLen, item.span);
      let from = f0;
      const itemStart = segStart + f0;
      const itemEnd = segStart + f1;
      // Preceding narration line ending slightly inside this PiP item's start: delay entry past that line.
      for (const line of lines) {
        if (line.start >= segStart && line.start < itemStart && line.end > itemStart && line.end < itemEnd) {
          from = Math.max(from, line.end - segStart);
        }
      }
      // Following narration line starting inside this PiP item's span (when the item exits inside this shot).
      let beforeBeat: number | undefined;
      if (item.span[1] < 1) {
        const nextLine = lines.find((line) => line.start >= segStart + from && line.start < segEnd);
        if (nextLine) {
          beforeBeat = nextLine.i;
          const said = clipSpeech?.[item.video], clock = footage?.[item.video];
          let requiredEnd = segStart + from + 1;
          if (said?.spans.length && clock && item.audio !== false) {
            const clipIn = (typeof item.in === 'number' ? item.in : 0) / clock.fps;
            const lastWord = Math.max(...said.spans.map(([, e]) => e));
            if (lastWord > clipIn) {
              const speed = item.speed && item.speed > 0 ? item.speed : 1;
              const needFrames = Math.ceil(((lastWord - clipIn) / speed) * fps) + LINE_TAIL;
              requiredEnd = segStart + from + needFrames;
            }
          }
          const holdStart = segStart + from;
          if (requiredEnd > nextLine.start && nextLine.start > holdStart) {
            holds.push({ start: holdStart, frames: nextLine.start - holdStart, need: requiredEnd - holdStart });
          }
        }
      }
      if (from !== f0 || beforeBeat !== undefined) pending.push({ k, j, fromOffset: from, ...(beforeBeat !== undefined ? { beforeBeat } : {}), span: item.span });
    });
  }
  holds.sort((a, b) => a.start - b.start);
  const stretched = holds.length
    ? stretchMap(holds.map((h) => ({ run: { file: '', first: 0, last: 0 }, start: h.start, frames: h.frames, need: h.need, from: 0, speech: [0, 0] as [number, number], heard: true })), total)
    : { map: (f: number) => f, total };
  const spans = new Map<number, Map<number, [number, number]>>();
  for (const p of pending) {
    const segStart = stretched.map(starts[p.k] ?? 0);
    const segEnd = stretched.map(starts[p.k + 1] ?? total);
    const segLen = Math.max(1, segEnd - segStart);
    const [, defaultTo] = itemSpan(segLen, p.span);
    const from = Math.min(segLen - 1, p.fromOffset);
    let to = defaultTo;
    if (p.beforeBeat !== undefined) {
      const limit = stretched.map(beatStarts[p.beforeBeat] ?? 0) - segStart;
      to = Math.min(to, Math.max(from + 1, limit));
    }
    const perShot = spans.get(p.k) ?? new Map<number, [number, number]>();
    perShot.set(p.j, [from, Math.max(from + 1, Math.min(segLen, to))]);
    spans.set(p.k, perShot);
  }
  return { map: stretched.map, total: stretched.total, spans };
};
