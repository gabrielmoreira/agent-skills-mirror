/**
 * What the check of a speaking clip's cuts (check-sound.ts, nativeSpeechSplices) says beyond where a cut lies. A play
 * that ends inside a line the clip was heard saying gets the length its segment (or window) must have to hold the
 * words, and the way to let that length follow the clip ("follow", timeline/follow.ts). Clips whose speech times are not
 * known count as speech from their first frame to their last, so every cut of them would be one: instead of a warning on
 * each, one warning names them and says what to run.
 */
import type { Problem, Project, Resolved } from '../types';
import { warning } from './check-common';

const s2 = (frames: number, fps: number): string => (frames / fps).toFixed(2) + ' s';

/** How much longer a play must last: to finish the words it cuts, and to hold all the clip says after them (frames). */
export interface Holding { more: number; all?: { more: number; until: number } }

/**
 * The sentence for a play ("<id>.audio") that must last longer to hold its words: its segment's length and how to let
 * it follow, or its window's. '' when the play is not a segment's footage or a window.
 */
export const holdingLength = (r: Resolved, project: Project, id: string, h: Holding): string => {
  const name = id.replace(/\.audio$/, ''), fps = r.canvas.fps;
  const k = r.segments.findIndex((s) => s.id === name);
  const t = k >= 0 ? undefined : project.tracks.find((x) => x.id === name && x.type === 'video');
  const item = k >= 0 ? undefined : r.items.find((it) => it.id === name);
  const has = k >= 0 ? (r.segments[k]?.end ?? 0) - (r.segments[k]?.start ?? 0) : item ? item.end - item.start : undefined;
  if (has === undefined || (k < 0 && (!t || t.type !== 'video'))) return '';
  const need = has + h.more;
  const rest = h.all ? ', and ' + (has + h.all.more) + ' frames (' + s2(has + h.all.more, fps) + ') to hold all the clip says after them, to ' + h.all.until.toFixed(2) + ' s of it' : '';
  if (k >= 0)
    return ' Segment "' + name + '" must last at least ' + need + ' frames (' + s2(need, fps) + ') to finish those words' + rest + '; it has ' + has + '.' +
      (project.segments[k]?.follow ? '' : ' To let its length follow the clip, write "follow": {} in place of "frames".');
  const seg = t?.type === 'video' ? t.during.segment : undefined, whole = t?.type === 'video' && t.during.to === undefined && t.during.phrase === undefined && seg !== undefined;
  return ' The window "' + name + '" must play at least ' + need + ' frames (' + s2(need, fps) + ') to finish those words' + rest + '; it plays ' + has + '.' +
    (whole && !project.segments.find((x) => x.id === seg)?.follow ? ' To let segment "' + seg + '" last as long as the clip speaks, write "follow": { "clip": "' + name + '" } on it in place of "frames".' : '');
};

/** One warning for the plays of clips whose speech times are not known, in place of a warning at each. */
export const unknownSpeechOnce = (problems: readonly Problem[], files: readonly string[]): Problem[] =>
  problems.length ? [warning('segments', problems.length + ' cut' + (problems.length === 1 ? '' : 's') + ' of ' + files.map((f) => '"' + f + '"').join(', ') + ' may cut speech (' + [...new Set(problems.map((p) => p.at.replace(/^(segments|tracks)\./, '')))].join(', ') + '): when ' + (files.length === 1 ? 'that clip speaks is' : 'those clips speak is') + ' not known, so each counts as speech from its first frame to its last, and nothing tells a trimmed silence from a cut word.',
    'Run popost video speech-check <project> (priced first): the check then follows the words heard and names only the cuts that fall inside them, each as an error with the length it needs.')] : [];
