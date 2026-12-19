/**
 * `popost video speech-check`: whether the speaking clips of a project said their lines (sound/speech-check.ts). Each
 * clip with a script (its speech receipt) is transcribed once, by the user's own transcriber or popost.ai's; popost.ai's
 * is priced first and paid only with --confirm --max-credits N, as describe pays it. The measured word times go into
 * the receipt and the clip's speech observation (replication/speech-observed.ts): the mix, the checks of the cuts, the
 * lengths that follow speech and the captions follow them, in a strict replication too. Model omissions are reported as
 * limitations; outputs are kept without automatic regeneration.
 *
 * The clips are heard one by one, and each measurement is written into its receipt as soon as it is made. A failure
 * that passes by itself (a dropped connection, a timeout, a 5xx, a failed upload) is tried again for that clip, three
 * tries 5 s and 20 s apart, never paying twice (the same sound finds its job again). When a clip still fails, the
 * command stops with the clips measured and the clips left; the same command again hears only the ones left.
 *
 * With --final <render> it hears the finished video instead and holds its whole sound track against the script
 * (commands/final-speech.ts, sound/soundtrack.ts): what no clip's own check can see.
 */
import { errorText } from '../../core/error-text';
import { printJson } from '../../core/util';
import { ImageProviderError } from '../../providers/errors';
import type { Runtime } from '../../runtime';
import { VideoUnavailableError } from '../host';
import { FfmpegError, probe } from '../media/ffmpeg';
import { transcriptionPrice } from '../speech/hosted';
import { commandTranscriber, NO_TRANSCRIBER, TRANSCRIBER_HINT, transcriberKind, type Transcriber } from '../speech/index';
import { keptMeasurement, MATCH_FLOOR, measureClipSpeech, retryPassing, silentClipProblems, speakingClips, speechMatchProblems, type MeasuredSpeech } from '../sound/speech-check';
import { verdictText, wordsVerdict, type WordsVerdict } from '../sound/words-verdict';
import type { Problem } from '../types';
import { OBSERVED_SPEECH, recordHeardSpeech } from '../replication/speech-observed';
import type { PriceItem, Wallet } from '../wallet';
import { CREDIT_OPTIONS, walletFor } from './credits';
import { finalSpeech } from './final-speech';
import { command, userPath, VideoCommandError } from './shared';

/** A clip of the project as a project path; a path outside it is refused. */
const inProject = (rt: Runtime, dir: string, given: string): string => {
  const rel = rt.path.relative(dir, userPath(rt, given)).split(rt.path.sep).join('/');
  if (!rel || rel.startsWith('..') || rt.path.isAbsolute(rel)) throw new VideoCommandError('--clip names a clip of the project; ' + given + ' is not in ' + dir + '.');
  return rel;
};

/**
 * The words finding of a clip as the program computes it (sound/words-verdict.ts): the heard words against the script
 * of its receipt. Undefined for a clip that says nothing or has no script.
 */
const computed = async (rt: Runtime, dir: string, file: string, m: MeasuredSpeech): Promise<WordsVerdict | undefined> => {
  const text = await rt.fs.readText(rt.path.resolve(dir, file) + '.speech.json').then((t) => (JSON.parse(t) as { text?: unknown } | null)?.text, () => undefined);
  return typeof text === 'string' && text.trim() && !m.silent ? wordsVerdict(text, m.words) : undefined;
};

/** Words the script does not have, or said twice: in the file, and in the video when a use plays them. */
const besidesProblems = (file: string, v: WordsVerdict | undefined): Problem[] =>
  v && (v.extra.length || v.twice.length)
    ? [{ level: 'warning', at: file, message: 'words-not-the-script: ' + file + ' is ' + verdictText({ ...v, share: 1 }) + '. Its words finding is "failed" as the program computes it, whatever a review declares.',
      fix: 'A use that plays those seconds of the clip says them in the video: end each use at its own line ("follow": { "until": n }) or start it at its line ("follow": { "from": n }), video-project.md. Words of another line at an end mean the file was cut from a longer take past a pause: use the whole take; a speaking clip is never cut with another tool. popost video speech-check <project> --final <render> and the strict review refuse a video in which they are heard.' }]
    : [];

/** What a clip's line of the report says: its share of the script and what was missing or extra. */
const entry = (file: string, m: MeasuredSpeech, kept: boolean, v?: WordsVerdict) => ({
  file, ...(v ? { words: v.verdict } : {}), share: m.match.share, matched: m.match.matched, script: m.match.script, heard: m.match.heard,
  ...(m.match.repeated?.length ? { repeated: m.match.repeated } : {}), ...(m.match.said?.length ? { said: m.match.said } : {}),
  ...(m.match.missing.length ? { missing: m.match.missing } : {}), ...(m.match.extra.length ? { extra: m.match.extra } : {}),
  spans: m.spans, ...(m.lines ? { lines: m.lines } : {}), ...(m.silent ? { silent: true } : {}), ...(kept ? { kept: true } : {}),
});

/** A failure of a clip's measurement the command reports with what is done and what is left; anything else is a bug. */
const reportable = (e: unknown): boolean =>
  e instanceof VideoUnavailableError || e instanceof ImageProviderError || e instanceof FfmpegError || e instanceof VideoCommandError;

/** The measurements kept from before (a clip without an audio stream is measured here, free, as silence). */
const keptOf = async (rt: Runtime, dir: string, files: readonly string[]): Promise<Map<string, MeasuredSpeech>> => {
  const kept = new Map<string, MeasuredSpeech>();
  for (const f of files) {
    let m = await keptMeasurement(rt, dir, f).catch(() => undefined);
    // Missing native audio is observable locally; it needs neither an ASR provider nor a paid quote.
    if (!m && !(await probe(rt, rt.path.resolve(dir, f))).hasAudio) m = await measureClipSpeech(rt, dir, f);
    if (m) kept.set(f, m);
  }
  return kept;
};

/** popost.ai's price of hearing the clips (free quotes, each tried again after a failure that passes by). */
const priceOf = async (rt: Runtime, dir: string, todo: readonly string[]): Promise<PriceItem[]> => {
  const say = (line: string): void => rt.stderr(line + '\n');
  const items: PriceItem[] = [];
  for (const f of todo) items.push(...await retryPassing(rt, 'Pricing ' + f, () => transcriptionPrice(rt, rt.path.resolve(dir, f), 'the speech of ' + f), { say }));
  return items;
};

/**
 * What was heard, also as the clip's speech observation (replication/speech-observed.ts), so that every build, a
 * strict replication's included, times the clip's speech by it. A clip heard before gets it when it has none yet,
 * without being heard again. A clip whose observation cannot be recorded keeps its measurement; the warning says why.
 */
const observed = async (rt: Runtime, dir: string, file: string, m: MeasuredSpeech): Promise<Problem[]> => {
  if (m.silent || !m.words.length) return [];
  try {
    await recordHeardSpeech(rt, dir, file, { language: m.language, words: m.words });
    return [];
  } catch (e) {
    return [{ level: 'warning', at: file + OBSERVED_SPEECH, message: 'What was heard in ' + file + ' could not be recorded as its speech observation: ' + errorText(e) + '.', fix: 'Import the transcript by hand (popost video replication observe, video-native-observation.md); until then a strict project counts the whole clip as speech.' }];
  }
};

interface Heard { clips: ReturnType<typeof entry>[]; problems: Problem[]; failed?: { file: string; error: unknown } }

/** Every clip in order, measured or read back; stops at the first clip that still fails after its tries. */
const hearAll = async (rt: Runtime, dir: string, files: readonly string[], kept: ReadonlyMap<string, MeasuredSpeech>, transcriber: Transcriber | undefined): Promise<Heard> => {
  const clips: ReturnType<typeof entry>[] = [], problems: Problem[] = [];
  const say = (line: string): void => rt.stderr(line + '\n');
  for (const f of files) {
    let m: MeasuredSpeech | undefined;
    try {
      m = kept.get(f) ?? await retryPassing(rt, 'Hearing ' + f, () => measureClipSpeech(rt, dir, f, transcriber), { say });
    } catch (error) {
      if (!reportable(error)) throw error;
      return { clips, problems, failed: { file: f, error } };
    }
    if (!m) { problems.push({ level: 'warning', at: f, message: f + ' has no script to say (no speech receipt with its text).', fix: 'Leave it out: only a clip made with "speech" is checked.' }); continue; }
    const v = await computed(rt, dir, f, m);
    clips.push(entry(f, m, kept.has(f), v));
    problems.push(...(m.silent ? silentClipProblems(f) : speechMatchProblems(f, m.match)), ...besidesProblems(f, v), ...await observed(rt, dir, f, m));
  }
  return { clips, problems };
};

/** The answer of a command stopped by a clip that still failed: what is measured, what is left, and how to go on. */
const stopped = (rt: Runtime, dir: string, files: readonly string[], heard: Heard, failed: { file: string; error: unknown }, wallet: Wallet | undefined): number => {
  const left = files.slice(files.indexOf(failed.file));
  printJson(rt, {
    ok: false, error: failed.file + ' could not be heard: ' + errorText(failed.error), project: dir,
    measured: heard.clips.map((c) => c.file), left, clips: heard.clips, chargedCredits: wallet?.spent ?? 0, problems: heard.problems,
    next: 'Run the same command again (popost video speech-check ' + dir + ', priced first): the ' + heard.clips.length + ' clips measured are kept, and only the ' + left.length + ' left are heard and priced. Never skip it: the captions and the cuts follow the measured times, and the final render waits for them.',
  });
  return 2;
};

export const speechCheck = command(
  'transcribe the speaking clips of a project (each clip whose speech receipt has a script) and hold what each says against its lines: under ' + Math.round(MATCH_FLOOR * 100) + '% of the words is reported as a limitation (never remade here). The measured times go into the receipts and each clip\'s speech observation, which the mix, the checks of the cuts, the lengths that follow speech and the captions follow, and the final render needs them. popost.ai\'s transcriber is priced first (exit code 3) and paid with --confirm --max-credits N; a clip heard before is not heard, or paid for, again. A dropped connection, a timeout or a failed upload is tried again by itself; a clip that still fails stops the command with the clips measured and the clips left: run it again. With --final <render>: the finished video\'s whole sound track against the script instead',
  {
    positionals: [{ name: 'project', help: 'the project directory' }],
    options: [
      { flag: '--clip', kind: 'append', metavar: 'FILE', help: 'only this clip (repeat it); default every speaking clip under assets/' },
      { flag: '--final', metavar: 'RENDER', help: 'hear the finished video instead (the MP4 popost video render wrote) and hold its sound track against the script, in order: words said twice in a row or again across a cut, a line missing or cut off, words no line has; each with its time, the segments and clips playing then, and a fix. Writes soundtrack.check.json; a sound heard before is free' },
      { flag: '--language', help: 'with --final: what the speech is in, such as zh (default: what the clips\' receipts say, else the transcriber detects it)' },
      ...CREDIT_OPTIONS,
    ],
  },
  async (args, rt) => {
    if (args.string('final') !== undefined) return finalSpeech(args, rt);
    const dir = userPath(rt, args.req('project'));
    const listed = args.list('clip').map((c) => inProject(rt, dir, c));
    const files = listed.length ? listed : await speakingClips(rt, dir);
    if (!files.length) {
      printJson(rt, { ok: true, project: dir, clips: [], chargedCredits: 0, note: 'No clip of the project has a script to say (a speech receipt beside it, written when materials makes a clip with "speech").' });
      return 0;
    }
    const kept = await keptOf(rt, dir, files);
    const todo = files.filter((f) => !kept.has(f));
    const kind = await transcriberKind(rt);
    if (todo.length && !kind) throw new VideoCommandError('Nothing can hear the clips: ' + NO_TRANSCRIBER + '. To check what they say, ' + TRANSCRIBER_HINT + '.');
    const items = kind === 'hosted' ? await priceOf(rt, dir, todo) : [];
    const wallet = todo.length && kind === 'hosted' ? await walletFor(rt, args, items) : undefined;
    const transcriber = todo.length ? await commandTranscriber(rt, wallet) : undefined;
    const heard = await hearAll(rt, dir, files, kept, transcriber);
    if (heard.failed) return stopped(rt, dir, files, heard, heard.failed, wallet);
    const { clips, problems } = heard;
    const errors = problems.filter((p) => p.level === 'error').length;
    printJson(rt, {
      ok: errors === 0, project: dir, clips, chargedCredits: wallet?.spent ?? 0, problems,
      speechQuality: problems.length ? 'limitations' : 'asr-match',
      next: problems.length ? 'Disclose the observed model-output limitations and keep the generated clips. Do not automatically regenerate or replace native audio. Build or fill using actual observed timing.' : 'The mix and the captions now follow what the clips really say: build or fill again.',
    });
    return errors ? 2 : 0;
  },
  (args) => args.string('project'),
);
