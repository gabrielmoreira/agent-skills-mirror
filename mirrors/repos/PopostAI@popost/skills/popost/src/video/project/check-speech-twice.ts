/**
 * Speech of one clip that the video plays twice. A take that says several lines is used more than once (a full-frame
 * shot for one line, a window for the next), and each use must play its own lines: when two uses that sound the clip
 * cover the same stretch of its speech, those words are heard twice in the video, wherever on the timeline the two
 * uses lie. The cut checks (check-sound.ts, nativeSpeechSplices) see each use by itself and two uses back to back; this
 * one compares every pair. Pure: reads the resolved audio, like them.
 */
import type { Problem, Project, Resolved } from '../types';
import type { FootageTable } from '../timeline/resolve';
import { error } from './check-common';
import { speakingClipsOf, speechUses, speechWithin, type SpeakingClip, type SpeechUse } from './check-sound';

/**
 * Speech both uses play, under which nothing is reported (seconds of the clip): a use that starts at a line keeps a
 * short lead of air before it, and the one before keeps a tail after its last word; where two lines are said almost
 * without a pause those overlap by less than this.
 */
export const SAME_SPEECH_SECONDS = 0.15;

const nameOf = (u: SpeechUse): string => '"' + u.id.replace(/\.audio$/, '') + '"';
const range = (s: number, e: number): string => s.toFixed(2) + '-' + e.toFixed(2) + ' s';
const placeOf = (r: Resolved, id: string): string => {
  const name = id.replace(/\.audio$/, '');
  return (r.segments.some((s) => s.id === name) ? 'segments.' : 'tracks.') + name;
};

/** The speech two uses of a clip both play, or undefined: back-to-back uses are the jump check's, uses in step are one sound. */
const shared = (a: SpeechUse, b: SpeechUse, clip: SpeakingClip, fps: number): [number, number][] | undefined => {
  if (a.end === b.start || b.end === a.start) return undefined;
  // The same sound at the same time (a clip shown twice at once, in step) is not a second saying.
  const together = Math.min(a.end, b.end) > Math.max(a.start, b.start);
  if (together && Math.abs((a.sourceStart - a.start / fps) - (b.sourceStart - b.start / fps)) < 2 / clip.fps) return undefined;
  const both = speechWithin(clip.spans, Math.max(a.sourceStart, b.sourceStart), Math.min(a.sourceEnd, b.sourceEnd));
  return both.seconds > SAME_SPEECH_SECONDS ? both.said : undefined;
};

const twice = (r: Resolved, src: string, a: SpeechUse, b: SpeechUse, said: [number, number][], clip: SpeakingClip): Problem => {
  const fps = r.canvas.fps, at = (u: SpeechUse): string => (u.start / fps).toFixed(2) + ' s';
  return error(placeOf(r, b.id),
    nameOf(a) + ' and ' + nameOf(b) + ' both play the same speech of "' + src + '": ' + said.map(([s, e]) => range(s, e)).join(', ') + ' of the clip is heard at ' + at(a) + ' of the video in ' + nameOf(a) + ' (which plays ' + range(a.sourceStart, a.sourceEnd) + ' of it) and again at ' + at(b) + ' in ' + nameOf(b) + ' (which plays ' + range(b.sourceStart, b.sourceEnd) + '), so the video says those words twice.',
    'Let each use play its own lines: on the segment of each, "follow": { "from": <its first line>, "until": <its last line> } (with "clip": "<window id>" where a window speaks), and the use starts and ends at its lines whatever "in" it had (video-project.md). By hand: end ' + nameOf(a) + ' before ' + (said[0]?.[0] ?? 0).toFixed(2) + ' s of the clip, or start ' + nameOf(b) + ' at "in": ' + Math.ceil((said[said.length - 1]?.[1] ?? 0) * clip.fps) + ' (frames of the clip). A use that only shows the picture takes "audio": false.');
};

/** Two uses of a speaking clip whose source ranges overlap in its speech: an error that names both. */
export const speechPlayedTwice = (r: Resolved, project: Project, footage: FootageTable): Problem[] => {
  const clips = speakingClipsOf(project, footage);
  return [...speechUses(r, project, footage, clips)].flatMap(([src, uses]) => {
    const clip = clips.get(src) as SpeakingClip;
    // Without known times the whole clip counts as speech: nothing tells a second saying from a second look at a silence.
    if (clip.basis === 'whole') return [];
    const order = [...uses].sort((x, y) => x.start - y.start);
    return order.flatMap((a, i) => order.slice(i + 1).flatMap((b) => {
      const said = shared(a, b, clip, r.canvas.fps);
      return said ? [twice(r, src, a, b, said, clip)] : [];
    }));
  });
};
