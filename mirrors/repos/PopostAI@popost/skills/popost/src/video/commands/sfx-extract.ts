/**
 * `popost video sfx extract` and `keep`: effect sounds taken from the reference as alternatives to the catalogue,
 * for the user's own re-make (sfx/extract.ts), and the ones the user wants again kept in their library on this machine
 * (sfx/library.ts). Local and free; nothing is uploaded.
 */
import { printJson } from '../../core/util';
import type { Runtime } from '../../runtime';
import { readingFor } from '../music/plan';
import { decodeMono } from '../sound/pcm';
import { ANALYSIS_RATE, beatsOf, type Onset } from '../sound/measure';
import { isSoundFile, TEMPO_SURE } from '../sound/reading';
import type { Transcript } from '../speech/types';
import { cutEffectSounds, findEffectSounds, readCandidates, REFERENCE_NOTE } from '../sfx/extract';
import { keepSound, sfxLibraryDir } from '../sfx/library';
import { command, userPath, VideoCommandError } from './shared';

interface Heard { onsets?: Onset[]; speech?: [number, number][]; effects?: { at: number; what: string; kind: string }[]; beats?: number[]; from?: string }

/** What describe wrote of the reference's sound and speech (dir: its output), or the reading the project was filled from. */
const heardOf = async (rt: Runtime, project: string, given: string | undefined): Promise<Heard> => {
  if (given === undefined) {
    const reading = await readingFor(rt, project);
    return reading ? { effects: reading.facts.effects, from: reading.from } : {};
  }
  const sound = await rt.fs.readText(rt.path.join(given, 'sound.json')).then((t) => JSON.parse(t) as unknown, () => undefined);
  const transcript = await rt.fs.readText(rt.path.join(given, 'transcript.json')).then((t) => JSON.parse(t) as Transcript, () => undefined);
  if (!isSoundFile(sound) && !transcript) throw new VideoCommandError('No reading of the sound or the speech is in ' + given + ': give what popost video describe wrote for the reference (sound.json, transcript.json).');
  const m = isSoundFile(sound) ? sound.measured : undefined, f = isSoundFile(sound) ? sound.facts : undefined;
  // The beat counts only where a listener heard music: a grid measured alone can be wrong, and would drop real effects.
  const sure = m?.tempo && m.tempo.confidence >= TEMPO_SURE && f?.music === 'yes' ? m.tempo : undefined;
  return {
    ...(m?.onsets.length ? { onsets: m.onsets } : {}), ...(f?.effects.length ? { effects: f.effects } : {}),
    ...(sure && m ? { beats: beatsOf(sure, m.seconds) } : {}),
    ...(transcript ? { speech: transcript.words.map((w): [number, number] => [w.start / transcript.fps, w.end / transcript.fps]) } : {}),
    from: given,
  };
};

export const extract = command(
  'cut effect sounds out of the reference as alternatives to the catalogue, for the user\'s own re-make: onsets that stand out from the bed around them, never on a spoken word, not on the music\'s beat unless a listener named an effect there; scored by contrast and length, with a kind where the sound analysis names one. Each goes to <project>/assets/sfx/reference/ with a receipt; nothing is uploaded, and cloud save refuses a project that plays one. Local and free',
  {
    positionals: [{ name: 'project-dir', help: 'the directory of the re-make (video.json)' }],
    options: [
      { flag: '--reference', required: true, metavar: 'FILE', help: 'the reference video (or its sound)' },
      { flag: '--reading', metavar: 'DIR', help: 'what popost video describe wrote for it: its onsets, the effects a listener named, the beat, and the words of the transcript, which are never cut (default: the reading of the template the project was filled from, without words)' },
      { flag: '--max', kind: 'int', default: 12, help: 'at most this many candidates, the best first' },
    ],
  },
  async (args, rt) => {
    const dir = userPath(rt, args.req('project-dir')), reference = userPath(rt, args.req('reference'));
    if (!(await rt.fs.stat(reference))?.isFile) throw new VideoCommandError('There is no file at ' + reference + '.');
    const given = args.string('reading');
    const heard = await heardOf(rt, dir, given === undefined ? undefined : userPath(rt, given));
    const pcm = await decodeMono(rt, reference, ANALYSIS_RATE);
    if (!pcm.length) throw new VideoCommandError(args.req('reference') + ' has no sound: there is nothing to take effects from.');
    const seconds = pcm.length / ANALYSIS_RATE;
    const { found, passed } = findEffectSounds({ pcm, rate: ANALYSIS_RATE, ...heard, max: args.number('max') ?? 12 });
    const cut = await cutEffectSounds(rt, dir, reference, found, seconds);
    const why = passed.reduce<Record<string, number>>((n, p) => ({ ...n, [p.why]: (n[p.why] ?? 0) + 1 }), {});
    printJson(rt, {
      ok: true, candidates: cut.length, seconds: Math.round(seconds * 10) / 10, passedBy: why, ...(heard.from ? { reading: heard.from } : {}),
      words: heard.speech ? 'the transcript\'s words were left out' : 'no transcript was given: listen to every candidate, one may hold a word (--reading <what describe wrote> leaves them out)',
      sounds: cut.map((c) => ({ id: c.id, file: c.file, at: c.at, seconds: Math.round((c.end - c.start) * 1000) / 1000, score: c.score, contrastDb: c.contrastDb, ...(c.cue ? { cue: c.cue } : {}), ...(c.what ? { what: c.what } : {}) })),
      note: REFERENCE_NOTE,
      next: 'Listen to them. popost video sfx place <project> --prefer reference uses a candidate of the same kind before the catalogue; popost video sfx keep <id> --project <project> keeps one for later re-makes.',
    });
  },
);

export const keep = command(
  'keep a sound cut from a reference in the user\'s own library on this machine (with its receipt), to reuse it in later re-makes: listed by popost video sfx list under "mine", brought into a project by popost video sfx get mine-<name> <project>',
  {
    positionals: [{ name: 'candidate', help: 'a candidate\'s id (ref-03) with --project, or the path of its file' }],
    options: [
      { flag: '--project', metavar: 'DIR', help: 'the project the candidate was extracted into (with an id)' },
      { flag: '--name', metavar: 'NAME', help: 'its name in the library (default: its kind and id)' },
      { flag: '--cue', metavar: 'NAME', help: 'the cue name it serves (whoosh, pop, click, type, impact, ...), when extract did not name one' },
    ],
  },
  async (args, rt) => {
    const given = args.req('candidate'), project = args.string('project');
    let file = userPath(rt, given);
    if (/^ref-\d+$/.test(given)) {
      if (!project) throw new VideoCommandError('An id (' + given + ') needs --project <the project it was extracted into>; or give the path of its file.');
      const c = (await readCandidates(rt, userPath(rt, project))).find((x) => x.id === given);
      if (!c) throw new VideoCommandError('The project has no candidate ' + given + ' (popost video sfx extract lists them).');
      file = rt.path.join(userPath(rt, project), c.file);
    }
    const name = args.string('name'), cue = args.string('cue');
    const kept = await keepSound(rt, file, { ...(name ? { name } : {}), ...(cue ? { cue } : {}) }).catch((e: unknown) => { throw new VideoCommandError(e instanceof Error ? e.message : String(e)); });
    printJson(rt, { ok: true, id: kept.id, file: rt.path.join(sfxLibraryDir(rt), kept.file), ...(kept.cue ? { cue: kept.cue } : {}), note: REFERENCE_NOTE, next: 'popost video sfx get ' + kept.id + ' <project> brings it into a re-make' });
  },
);
