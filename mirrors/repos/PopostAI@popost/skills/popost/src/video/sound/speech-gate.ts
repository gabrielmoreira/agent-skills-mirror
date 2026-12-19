/**
 * The final video waits for measured speech. A speaking AI clip (a clip with a speech receipt that has its script,
 * generate/speech.ts) says its lines near, not in, the slots they were asked for; until speech-check has measured the
 * clip as it is now (sound/speech-check.ts, keptMeasurement), the captions, the mix and the checks of the cuts follow
 * the asked slots, and a cut can take words away unseen. So `popost video render` refuses a project that plays such a
 * clip unmeasured, naming the clips and the command that measures them; `--draft` renders it anyway as a draft that is
 * never delivered (render/record.ts keeps the mark; readback and compare say it is not deliverable). When nothing can
 * measure speech here, it is a warning instead, and the render, the readback and the delivery notes say the captions
 * and the cuts follow the asked slots. "Can measure" means it really can: a transcriber of the user's own, the local
 * one, or popost.ai's with a balance that covers hearing these clips. A connected account whose balance does not
 * (afford.ts) is treated as no account is: a check the user cannot pay for must not hold a finished video back.
 */
import type { Runtime } from '../../runtime';
import { parseProject } from '../project/schema';
import { balanceFor, hearingWays, shortFor, shortText, type Short } from '../afford';
import { transcriptionPrice } from '../speech/hosted';
import { NO_TRANSCRIBER, TRANSCRIBER_HINT, transcriberKind } from '../speech/index';
import type { Problem, Project } from '../types';
import { keptMeasurement } from './speech-check';

/** What the timing of the clips' speech rests on: measured for every speaking clip played, or the asked slots of some. */
export type SpeechTiming = 'measured' | 'asked-slots';

export interface SpeechGate {
  /** The speaking clips the project plays (project paths), and those of them without a measurement of the clip as it is now. */
  playing: string[];
  unmeasured: string[];
  timing: SpeechTiming;
  /** Something can measure them here: the user's own transcriber, the local one, or popost.ai's with a balance that covers it. */
  canMeasure: boolean;
  /** popost.ai would measure them, and the balance does not cover it. */
  short?: Short;
  /** The problem to report: an error when the clips can be measured, a warning when nothing here can; none when all are measured. */
  problem?: Problem;
}

/** The materials a project plays with their sound: video in a segment or a video item that is not silenced, and a bed of one. */
const heardMaterials = (p: Project): Set<string> => {
  const quiet = (spec: { audio?: false | number; soundMode?: string }): boolean => spec.audio === false || spec.soundMode === 'silent';
  const ids = [
    ...p.segments.flatMap((s) => ('material' in s.base && !quiet(s.base) ? [s.base.material] : [])),
    ...p.tracks.flatMap((t) => (t.type === 'video' && !quiet(t) ? [t.material] : t.type === 'audio' ? [t.material] : [])),
  ];
  return new Set(ids.filter((id) => p.materials.some((m) => m.id === id && m.kind === 'video')));
};

/** A clip asked to say a script: its speech receipt has the script's text (as speech-check finds them). */
const speaking = async (rt: Runtime, clip: string): Promise<boolean> =>
  rt.fs.readText(clip + '.speech.json').then((t) => typeof (JSON.parse(t) as { text?: unknown } | null)?.text === 'string', () => false);

/** The project as video.json has it, or undefined when it cannot be read (the build reports that). */
const projectIn = async (rt: Runtime, dir: string): Promise<Project | undefined> =>
  rt.fs.readText(rt.path.join(dir, 'video.json')).then((t) => parseProject(JSON.parse(t)).project, () => undefined);

/**
 * What popost.ai's price of hearing `files` leaves the balance short by; undefined when it covers it, and when the
 * price or the balance cannot be read (the gate then stays as strict as it was).
 */
const shortOf = async (rt: Runtime, dir: string, files: readonly string[]): Promise<Short | undefined> => {
  try {
    let credits = 0;
    for (const f of files) credits += (await transcriptionPrice(rt, rt.path.resolve(dir, f), 'the speech of ' + f)).reduce((n, i) => n + i.credits, 0);
    return shortFor(credits, await balanceFor(rt, credits));
  } catch {
    return undefined;
  }
};

/**
 * The speaking clips a project plays and whether each is measured; dir: the project directory (absolute), shown: as the
 * user typed it, for the commands the problem names.
 */
export const speechGate = async (rt: Runtime, dir: string, shown = dir): Promise<SpeechGate> => {
  const project = await projectIn(rt, dir);
  const files = project ? [...heardMaterials(project)].flatMap((id) => project.materials.find((m) => m.id === id)?.file ?? []) : [];
  const playing: string[] = [];
  for (const f of [...new Set(files)].sort()) if (await speaking(rt, rt.path.resolve(dir, f))) playing.push(f);
  const unmeasured: string[] = [];
  for (const f of playing) if (!(await keptMeasurement(rt, dir, f).catch(() => undefined))) unmeasured.push(f);
  const kind = await transcriberKind(rt);
  const timing: SpeechTiming = unmeasured.length ? 'asked-slots' : 'measured';
  if (!unmeasured.length) return { playing, unmeasured, timing, canMeasure: kind !== undefined };
  const short = kind === 'hosted' ? await shortOf(rt, dir, unmeasured) : undefined;
  const canMeasure = kind !== undefined && !short;
  const which = unmeasured.length + ' speaking clip' + (unmeasured.length === 1 ? '' : 's') + ' of the video ' + (unmeasured.length === 1 ? 'has' : 'have') + ' no measured speech (' + unmeasured.join(', ') + ')';
  const problem: Problem = canMeasure
    ? { level: 'error', at: 'materials', message: which + ': the captions, the mix and the cuts would follow the slots the lines were asked for, not what is said, and a cut may take words away unheard.', fix: 'Measure them first: popost video speech-check ' + shown + ' (popost.ai\'s transcription is priced first, exit code 3; then the same command with --confirm --max-credits N; a transcriber of your own or the local one costs nothing). It tries a dropped connection again by itself; if it still fails, run it again: it hears only the clips left. Then fill or check again: the captions and the cuts follow the measured times. Never skip it; a render to look at before then is popost video render ' + shown + ' --out <file> --draft, which is never delivered.' }
    : short
      ? { level: 'warning', at: 'materials', message: which + ', and the balance of the popost.ai account does not cover measuring them (' + shortText(short) + '): the captions and the cuts follow the slots the lines were asked for.', fix: 'Say so in the delivery notes. To measure them: ' + hearingWays(rt, { script: 'Then run popost video speech-check ' + shown + '.' }) }
      : { level: 'warning', at: 'materials', message: which + ', and nothing here can measure them (' + NO_TRANSCRIBER + '): the captions and the cuts follow the slots the lines were asked for.', fix: 'Say so in the delivery notes. To measure them, ' + TRANSCRIBER_HINT + ', then run popost video speech-check ' + shown + '.' };
  return { playing, unmeasured, timing, canMeasure, ...(short ? { short } : {}), problem };
};
