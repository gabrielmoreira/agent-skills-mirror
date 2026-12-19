/**
 * `popost video speech-check <project> --final <render>`: the finished video's sound track against the script
 * (sound/soundtrack.ts). The render is transcribed whole by the transcriber every command uses (the user's own, or
 * popost.ai's, priced first and paid only with --confirm --max-credits N); the transcript is kept by the hash of the
 * render's sound, so the same sound is never heard, or paid for, twice (readback uses the same one). The record goes
 * into the project (soundtrack.check.json), bound to the render's bytes.
 */
import type { ParsedArgs } from '../../args';
import { isFile, printJson } from '../../core/util';
import type { Runtime } from '../../runtime';
import { buildPage } from '../compile/index';
import { hear, keptFor, TRANSCRIPT_CACHE } from '../eval/readback-run';
import { retryPassing } from '../sound/speech-check';
import { runSoundtrackCheck, scriptOfBuilt, SOUNDTRACK_FILE } from '../sound/soundtrack-run';
import { transcriptionPrice } from '../speech/hosted';
import { commandTranscriber, NO_TRANSCRIBER, TRANSCRIBER_HINT, transcriberKind } from '../speech/index';
import { walletFor } from './credits';
import { userPath, VideoCommandError } from './shared';

export const finalSpeech = async (args: ParsedArgs, rt: Runtime): Promise<number> => {
  const shown = args.req('project'), dir = userPath(rt, shown), video = userPath(rt, args.req('final'));
  if (!(await isFile(rt, video))) throw new VideoCommandError('There is no file at ' + video + '. --final takes the video popost video render wrote; a relative path is read from ' + rt.cwd + '.');
  const built = await buildPage(rt, shown, { timelineOnly: true });
  if (!built.resolved || !built.project) {
    printJson(rt, { ok: false, error: 'The project has errors; run popost video check ' + shown + ' first.', problems: built.problems });
    return 2;
  }
  const script = await scriptOfBuilt(rt, dir, { project: built.project, resolved: built.resolved, ...(built.facts ? { facts: built.facts } : {}) });
  if (!script.lines.length) {
    printJson(rt, { ok: true, project: dir, render: video, lines: 0, findings: [], problems: [], chargedCredits: 0, note: 'The project has no script to hold the sound against: no speaking clip with a speech receipt is heard in it, and no voice-over with words.' });
    return 0;
  }
  const kind = await transcriberKind(rt);
  if (!kind) throw new VideoCommandError('Nothing can hear the video: ' + NO_TRANSCRIBER + '. To check its sound track, ' + TRANSCRIBER_HINT + '.');
  const language = args.string('language') ?? script.languages[0];
  const say = (line: string): void => rt.stderr(line + '\n');
  const items = kind === 'hosted' ? await retryPassing(rt, 'Pricing the video', () => transcriptionPrice(rt, video, 'the sound of the finished video', keptFor(rt, dir, language)), { say }) : [];
  const wallet = kind === 'hosted' ? await walletFor(rt, args, items) : undefined;
  const transcriber = await commandTranscriber(rt, wallet);
  if (!transcriber) throw new VideoCommandError('Nothing can hear the video: ' + NO_TRANSCRIBER + '.');
  const heard = await retryPassing(rt, 'Hearing the video', () => hear(rt, { video, cacheFile: rt.path.join(dir, TRANSCRIPT_CACHE), transcriber, ...(language ? { language } : {}) }), { say });
  const run = await runSoundtrackCheck(rt, { dir, video, resolved: built.resolved, script, ...(heard.transcript ? { transcript: heard.transcript } : {}) });
  const errors = run.findings.filter((f) => f.level === 'error').length;
  printJson(rt, {
    ok: errors === 0, project: dir, render: video, file: rt.path.join(dir, SOUNDTRACK_FILE), lines: script.lines.length, heard: run.record.heard, transcriptReused: heard.reused,
    findings: run.findings.map((f) => ({ kind: f.kind, level: f.level, seconds: f.seconds, words: f.words, segments: f.segments, files: f.files })),
    errors, problems: run.problems, chargedCredits: wallet?.spent ?? 0,
    next: errors ? 'Fix each error as its fix says, render again and run this check again on the new file: the video is not delivered with words said twice, a line missing or words no line has.' : run.problems.length ? 'No error. Listen at the times of the warnings and write what stays into the delivery notes.' : 'The video says its script once, in order.',
  });
  return errors ? 2 : 0;
};
