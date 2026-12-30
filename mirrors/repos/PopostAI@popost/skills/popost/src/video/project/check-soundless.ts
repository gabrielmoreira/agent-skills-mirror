/**
 * A finished video that plays no sound but effects, although the reference it was made from has lines or music.
 * Every other sound check looks at a sound that is there (its level, its end, what overlaps it), so a film whose clips
 * were all made silent and that has no track passed every one of them. Placed effects do not count as its sound: they
 * go into every re-make (popost video sfx place), also into one that lost all its dialogue. It is an error before a
 * render and a warning while the project is still being built, where the sound is often the last thing to go in. A
 * video that is silent on purpose says so in its music plan (silentEnd), with the user's words or the reading's.
 */
import { readMusicPlan } from '../music/provenance';
import type { Runtime } from '../../runtime';
import { readFacts, sourceSounds } from '../template/facts';
import type { Problem, Project, Resolved } from '../types';
import { error, warning } from './check-common';

/**
 * Whether the project was made from a reference with a sound to hear: what template fill wrote into the project's
 * record, else (a project filled before the record said so) what the template it names says. The measurement kept
 * beside it (reference.measure.json) holds the structure only and always says that there is no sound.
 */
const referenceSounds = async (rt: Runtime, dir: string): Promise<boolean> => {
  const facts = await readFacts(rt, dir);
  if (facts?.sound !== undefined) return facts.sound;
  const from = facts?.template?.dir;
  if (typeof from !== 'string') return false;
  const template = await rt.fs.readText(rt.path.join(rt.path.resolve(dir, from), 'template.json')).then((t) => JSON.parse(t) as Parameters<typeof sourceSounds>[0] | null, () => null);
  return template !== null && sourceSounds(template) === true;
};

/** The footage the timeline shows, by its files, for the message. */
const footageOf = (r: Pick<Resolved, 'footage'>): string[] => [...new Set(Object.values(r.footage ?? {}).map((f) => f.src))].sort();

/**
 * dir: the project directory; shown: as the user typed it, for the commands. final: the project is about to be
 * rendered. project: its tracks, to tell the effects (an audio track with "role": "sfx") from the sound that counts.
 */
export const soundlessFilmProblems = async (rt: Runtime, dir: string, r: Pick<Resolved, 'audio' | 'footage'>, o: { shown: string; final: boolean; project?: Pick<Project, 'tracks'> }): Promise<Problem[]> => {
  const effects = new Set((o.project?.tracks ?? []).flatMap((t) => (t.type === 'audio' && t.role === 'sfx' ? [t.id] : [])));
  const heard = r.audio.filter((a) => !effects.has(a.id)).length, placed = r.audio.length - heard;
  if (heard || !(await referenceSounds(rt, dir)) || (await readMusicPlan(rt, dir))?.silentEnd) return [];
  const files = footageOf(r);
  const clips = files.length ? ' None of its clips is heard (' + files.slice(0, 6).join(', ') + (files.length > 6 ? ' and ' + (files.length - 6) + ' more' : '') + '): each was made without a sound, or is muted in the fill.' : '';
  return [(o.final ? error : warning)('(root)', 'The video plays no sound at all' + (placed ? ' but its ' + placed + ' effect' + (placed === 1 ? '' : 's') : '') + ', and its reference has lines or music.' + clips,
    'Give it the sound the reference has: people who speak are heard from their own clips (order those clips with "speech", never "sound": "silent"), a narrator is the fill\'s "voice", and the reference\'s own music goes in with popost video replication sound when nobody speaks over it. A clip that is muted in the fill is heard again without its "audio": false. '
    + 'Only when the user asked for a video without sound, record their words: popost video music plan --project ' + o.shown + ' --silent-end "<their words>".')];
};
