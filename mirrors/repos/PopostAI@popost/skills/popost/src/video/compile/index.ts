/**
 * Project directory -> page: read video.json, parse, read the video materials (probe) and the words files, check,
 * resolve, extract the video frames the timeline shows (compile/footage.ts), compile. Errors among the problems mean
 * no page.
 */
import type { Runtime } from '../../runtime';
import type { FootageInfo, Problem, Project, Resolved } from '../types';
import { parseProject } from '../project/schema';
import { checkProject, readProjectFiles } from '../project/check';
import { resolve } from '../timeline/resolve';
import { compilePage } from './page';
import { extractFootage, probeFootage, releaseFootage, type FootageStats } from './footage';
import type { FootageHold } from '../cache/holds';
import { loadWords } from './words';
import { checkSpeechLocks } from '../generate/speech-lock';
import { speechPlayedTwice } from '../project/check-speech-twice';
import { settleOnDisk } from './settle';
import { heardLines } from '../timeline/lines';
import { nativeAudioRecords, referenceBedRecords, clipMusicRecords, musicBreakProblems, musicUndecided, effectsUndecided, musicEndingProblems, musicOverlap, nativeSpeechSplices, soundRecords, speakingClipsOf, speakingCuts, speechOverlap } from '../project/check-sound';
import { fetchEffects, withEffectFiles } from '../sfx/project';
import { effectLevels } from '../sfx/levels';
import { bedLevels } from '../replication/bed-level';

export { compilePage } from './page';
export { loadWords } from './words';

export interface BuiltPage {
  html?: string;
  /** The timeline the page plays, with the frame directory of every video material set. */
  resolved?: Resolved;
  /** The parsed project (absent when video.json could not be read or parsed). */
  project?: Project;
  problems: Problem[];
  /** What the build did with video frames (absent when the project shows no video). */
  footage?: FootageStats;
  /** What the build read from each video material's file (probe), by material id. */
  facts?: Record<string, FootageInfo>;
}

export interface BuildOptions {
  /** Interactive Studio decodes source video directly; exports still extract deterministic frame pictures. */
  nativeFootage?: boolean;
  /** Render scale: the page's size, and the size video frames are extracted at. Default 1. */
  scale?: number;
  /** An immutable JSON snapshot, supplied by Studio exports. Assets still resolve against projectDir. */
  source?: unknown;
  /** Fetch the effects of the catalogue the project names and does not have yet (render, preview, draft export). */
  fetchEffects?: boolean;
  /** The caller shows the page for longer than the build: the frame directories it shows are named in this hold (cache/holds.ts). */
  hold?: FootageHold;
  /** Only the checked timeline (resolved, project, facts): no video frames are extracted and no page is compiled. */
  timelineOnly?: boolean;
}

/** Said once by the command when the frames a timeline shows are larger than the cache's cap: nothing is wrong, and nothing is to do. */
const overCapProblem = (o: { neededBytes: number; capBytes: number }): Problem => {
  const gb = (n: number): string => (n / 1024 ** 3).toFixed(1) + ' GB';
  return {
    level: 'warning', at: '.cache/video',
    message: 'The video frames this timeline shows take ' + gb(o.neededBytes) + ' in the project\'s .cache/video, more than the cache\'s ' + gb(o.capBytes) + ' cap. They are kept while the video is worked on and removed once the final video is rendered.',
    fix: 'Nothing to correct. To free the space at once run "popost video clean <project>"; POPOST_VIDEO_CACHE_MAX_MB sets another cap.',
  };
};

/** shown: the file as the user's path names it, for the message. */
const readJson = async (rt: Runtime, file: string, shown: string): Promise<{ json?: unknown; problem?: Problem }> => {
  let text: string;
  try {
    text = await rt.fs.readText(file);
  } catch {
    return { problem: { level: 'error', at: '(root)', message: 'Could not read ' + shown + '.', fix: 'Create video.json in the project directory, or pass the right directory.' } };
  }
  try {
    return { json: JSON.parse(text) as unknown };
  } catch (e) {
    return { problem: { level: 'error', at: '(root)', message: 'video.json is not valid JSON: ' + (e instanceof Error ? e.message : String(e)) + '.', fix: 'Correct the JSON syntax (commas, quotes, brackets); JSON has no comments, use a "note" field instead.' } };
  }
};

/** projectDir: as the user typed it (the problems name it so), against rt.cwd. */
export const buildPage = async (rt: Runtime, projectDir: string, opts: BuildOptions = {}): Promise<BuiltPage> => {
  const read = opts.source === undefined ? await readJson(rt, rt.path.resolve(rt.cwd, projectDir, 'video.json'), rt.path.join(projectDir, 'video.json')) : { json: opts.source };
  if (read.problem) return { problems: [read.problem] };
  const parsed = parseProject(read.json);
  if (!parsed.project) return { problems: parsed.problems };
  const dir = rt.path.resolve(rt.cwd, projectDir);
  // Effects named by their id in the catalogue: their files filled in, and fetched where the build is for playing.
  const named = await withEffectFiles(rt, parsed.project);
  const fetched = opts.fetchEffects && !named.problems.length ? await fetchEffects(rt, dir, named.project) : { problems: [] };
  const [probed, words, files] = await Promise.all([probeFootage(rt, named.project, projectDir), loadWords(rt, named.project, projectDir), readProjectFiles(rt, named.project, projectDir)]);
  // Lengths that follow speech and footage that plays on, as plain numbers: everything after this sees those.
  const settled = await settleOnDisk(rt, named.project, projectDir, probed.info);
  const project = settled.project;
  const problems = [...parsed.problems, ...named.problems, ...fetched.problems, ...settled.problems, ...checkProject(project, { files, footage: probed.info, words })];
  if (problems.some((p) => p.level === 'error')) return { problems, project };
  // In a project timed by speech the scenes also get the lines the clips say, by their beats (page/times.ts).
  const timeline = resolve(project, probed.info, words);
  const plain = settled.said ? { ...timeline, said: heardLines(project, probed.info, settled.said) } : timeline;
  const referenceBeds = await referenceBedRecords(rt, dir, project, plain);
  problems.push(...referenceBeds.problems, ...await nativeAudioRecords(rt, dir, project, plain, referenceBeds.continuous), ...await checkSpeechLocks(rt, dir, plain), ...speechOverlap(plain), ...speechPlayedTwice(plain, project, probed.info), ...musicOverlap(plain), ...await musicUndecided(rt, dir, plain), ...await effectsUndecided(rt, dir, project), ...speakingCuts(plain, speakingClipsOf(project, probed.info)), ...nativeSpeechSplices(plain, project, probed.info), ...await clipMusicRecords(rt, dir, plain), ...await soundRecords(rt, dir, project), ...await effectLevels(rt, dir, project, plain), ...await bedLevels(rt, dir, project, plain, referenceBeds.continuous), ...await musicEndingProblems(rt, dir, project, plain), ...(referenceBeds.continuous.size ? [] : await musicBreakProblems(rt, dir, project, plain)));
  if (problems.some(p => p.level === 'error')) return { problems, project };
  if (opts.timelineOnly) return { resolved: plain, project, problems, facts: probed.info };
  const shows = Object.keys(plain.footage ?? {}).length > 0;
  const native = opts.nativeFootage && Object.keys(plain.footage ?? {}).every(id => probed.native?.[id] === true);
  const extract = shows && !native;
  const { resolved, stats } = extract ? await extractFootage(rt, plain, projectDir, probed, { scale: opts.scale, ...(opts.hold ? { hold: opts.hold } : {}) }) : { resolved: plain, stats: undefined };
  if (!extract) await releaseFootage(rt, plain, projectDir, opts.hold ? { hold: opts.hold } : {}).catch(() => undefined);
  if (stats?.overCap) problems.push(overCapProblem(stats.overCap));
  return { html: await compilePage(resolved, opts), resolved, project, problems, ...(stats ? { footage: stats } : {}), facts: probed.info };
};
