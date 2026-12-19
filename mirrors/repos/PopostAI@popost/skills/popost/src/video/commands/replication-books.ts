/**
 * `replication evidence` and `replication review`: the books of a strict replication kept by the CLI (replication/books.ts,
 * replication/review.ts). The agent says what a file shows and gives every verdict; the CLI copies, hashes and binds.
 */
import { printJson } from '../../core/util';
import type { Runtime } from '../../runtime';
import { buildPage } from '../compile/index';
import { writeSheets } from '../look/sheets';
import { probe, runFfmpegOk } from '../media/ffmpeg';
import { addEvidence, bindEventSpans, bindEvidence, boundReference, BooksError, fileOfPlace, PLACES } from '../replication/books';
import { checkReplicationReadiness } from '../replication/check';
import { parseReplicationReview, REPLICATION_FILE, REVIEW_FILE, type ReplicationAudioUse, type ReplicationReview } from '../replication/contract';
import { readReplication } from '../replication/io';
import { PLAN_FILE, planSchema, readAudio, type ReplicationPlan } from '../replication/production';
import { buildReview, matchingReviewClock, timelineJoins, spreadFrames, withVerdicts, type ReviewedVideo } from '../replication/review';
import { command, userPath, VideoCommandError, type Commands } from './shared';
import { recordLook } from '../render/record';

const DIR = { name: 'dir', help: 'reference, template or project directory' } as const;

/** "1.5,4" -> [1.5, 4]: seconds from, to. */
const secondsOf = (typed: string): [number, number] => {
  const [a, b, ...more] = typed.split(',').map((s) => Number(s.trim()));
  if (a === undefined || b === undefined || more.length || !Number.isFinite(a) || !Number.isFinite(b) || a < 0 || b < a)
    throw new VideoCommandError('--at takes two times in seconds, from and to, for example 1.5,4; got "' + typed + '".');
  return [a, b];
};

const books = async <T>(work: () => Promise<T>): Promise<T> => {
  try { return await work(); } catch (e) { throw e instanceof BooksError ? new VideoCommandError(e.message) : e; }
};

/** What the contract still lacks, after the books changed it. */
const leftIn = async (rt: Runtime, dir: string) => {
  const read = await readReplication(rt, dir);
  return [...read.problems, ...(read.contract ? checkReplicationReadiness(read.contract) : [])];
};

/** --events: every event with a span and no evidence bound to the bound reference at its frames. */
const bindEvents = async (rt: Runtime, dir: string, given: (string | number | undefined)[]): Promise<void> => {
  if (given.some((v) => v !== undefined)) throw new VideoCommandError('--events takes each event\'s own description and span: leave out --detail, --kind, --frame, --at and --add.');
  const r = await books(() => bindEventSpans(rt, dir));
  printJson(rt, { ok: true, bound: r.bound, ...(r.skipped.length ? { skipped: r.skipped } : {}), file: rt.path.join(dir, REPLICATION_FILE), left: await leftIn(rt, dir) });
};

const evidence = command('an evidence entry from a file: copied into the directory when it is outside it, its SHA-256 and media kind read from it, and with --add put where it belongs (replication.json, the plan or the review); --source takes the bound reference itself, --events binds every event that has a span; prints what is still missing', {
  positionals: [DIR], options: [
    { flag: '--file', help: 'the file that was looked at or listened to: a frame, a sheet, a video, a sound, a reading' },
    { flag: '--source', kind: 'flag', help: 'the bound reference (the copy replication init keeps), with --at or --frame for the part you watched' },
    { flag: '--events', kind: 'flag', help: 'bind every event of replication.json that has a span and no evidence to the bound reference at those frames, its description as the detail' },
    { flag: '--detail', help: 'what it shows, in your words: what you saw or heard in it (with --file or --source)' },
    { flag: '--kind', choices: ['observed', 'measured', 'user'], default: 'observed', help: 'observed (you looked or listened), measured (a program measured it), user (the user said it)' },
    { flag: '--frame', kind: 'int', help: 'with a video: the frame that shows it' },
    { flag: '--at', help: 'with a video or a sound: the seconds that hold it, from,to' },
    { flag: '--add', help: 'where the entry goes: ' + PLACES },
  ],
}, async (args, rt) => {
  const dir = userPath(rt, args.req('dir'));
  const at = args.string('at');
  const given = [args.string('file'), args.flag('source') ? 'source' : undefined, args.flag('events') ? 'events' : undefined].filter(Boolean);
  if (given.length !== 1) throw new VideoCommandError('Give one of --file <file>, --source (the bound reference) or --events (every event with a span)' + (given.length ? ', not ' + given.length + ' of them.' : '.'));
  if (args.flag('events')) return bindEvents(rt, dir, [args.string('detail'), args.string('add'), args.number('frame'), at, args.string('kind') === 'observed' ? undefined : args.string('kind')]);
  const detail = args.string('detail');
  if (!detail?.trim()) throw new VideoCommandError('--detail is needed: say what the file shows, in your words.');
  const file = args.flag('source') ? rt.path.join(dir, (await books(() => boundReference(rt, dir))).file) : userPath(rt, args.req('file'));
  const bound = await books(() => bindEvidence(rt, dir, file, {
    detail, kind: args.req('kind') as 'observed' | 'measured' | 'user',
    ...(args.number('frame') === undefined ? {} : { frame: args.number('frame') }), ...(at ? { at: secondsOf(at) } : {}),
  }));
  const where = args.string('add');
  const added = where ? await books(() => addEvidence(rt, dir, where, bound.evidence)) : undefined;
  const left = added === REPLICATION_FILE ? await leftIn(rt, dir) : undefined;
  printJson(rt, {
    ok: true, evidence: bound.evidence, ...(bound.copied ? { copied: bound.copied } : {}),
    ...(where ? { added: where, file: rt.path.join(dir, fileOfPlace(where)) } : { note: 'Not added anywhere: give --add <place>, or put the entry where it belongs.' }),
    ...(left ? { left } : {}),
  });
});

/** "0,45,90" as frame numbers. */
const framesOf = (typed: string, flag: string): number[] => {
  const frames = typed.split(',').map((s) => s.trim()).filter(Boolean).map(Number);
  if (!frames.length || frames.some((n) => !Number.isInteger(n) || n < 0)) throw new VideoCommandError(flag + ' takes frame numbers from 0 separated by commas, for example 0,45,90; got "' + typed + '".');
  return frames;
};

/** --event hook=12,30 --event zoom=40,50 as frames by event id. */
const eventFrames = (given: readonly string[]): Record<string, number[]> =>
  Object.fromEntries(given.map((g) => {
    const at = g.indexOf('=');
    if (at < 1) throw new VideoCommandError('--event takes an event id and its frames, for example --event hook=12,30,48; got "' + g + '".');
    return [g.slice(0, at), framesOf(g.slice(at + 1), '--event ' + g.slice(0, at))];
  }));

const readJson = (rt: Runtime, file: string): Promise<unknown> => rt.fs.readText(file).then((t) => JSON.parse(t) as unknown).catch(() => undefined);

/** The review before, or none; one that is there but not a review is the agent's to correct, not to be written over. */
const oldReview = async (rt: Runtime, dir: string): Promise<ReplicationReview | undefined> => {
  const file = rt.path.join(dir, REVIEW_FILE);
  if (!(await rt.fs.stat(file))) return undefined;
  const parsed = parseReplicationReview(await readJson(rt, file));
  if (!parsed.review) throw new VideoCommandError(REVIEW_FILE + ' in ' + dir + ' is not a review (' + (parsed.problems[0]?.at ?? '') + ': ' + (parsed.problems[0]?.message ?? 'unreadable') + '). Correct it, or delete it to start the review again.');
  return parsed.review;
};

/** Scene overviews are sampled separately from the frames on either side of every join. */
const lookFrames = async (rt: Runtime, dir: string, video: ReviewedVideo, extra: number[]) => {
  if (!(await rt.fs.stat(rt.path.join(dir, 'video.json')))) return { overview: spreadFrames(video.frames, 6), joins: undefined };
  const built = await buildPage(rt, dir);
  const clock = built.resolved;
  if (!clock || !matchingReviewClock({ frames: clock.frames, fps: clock.canvas.fps }, video))
    throw new VideoCommandError('The project and artifact clocks cannot be mapped safely. Render the current project before reviewing its cuts; no continuity checks were skipped.');
  if (extra.some(frame => frame <= 0 || frame >= video.frames)) throw new VideoCommandError('--join must lie strictly inside the final artifact.');
  const mids = clock.segments.map(s => Math.floor((s.start + s.end - 1) / 2));
  const overview = mids.length <= 8 ? mids : spreadFrames(mids.length, 8).map(k => mids[k] as number);
  return { overview, joins: timelineJoins(clock, extra) };
};

/** The plan, when it is there and valid (the plan's own check is replication check's). */
const planOf = async (rt: Runtime, dir: string): Promise<ReplicationPlan | undefined> => {
  const parsed = planSchema.safeParse(await readJson(rt, rt.path.join(dir, PLAN_FILE)));
  return parsed.success ? parsed.data : undefined;
};

const audioUsesOf = async (rt: Runtime, dir: string): Promise<ReplicationAudioUse[] | undefined> =>
  (await readAudio(rt, dir)).audio?.items.map((i) => ({ kind: i.kind, role: i.role, speech: i.speech, evidence: i.evidence }));

const namesOf = (typed: string | undefined): string[] => (typed ?? '').split(',').map((s) => s.trim()).filter(Boolean);

const review = command('bind the review of a final video to its bytes: its SHA-256 and clock, the source revision, and frames of this very file for the sound, the look and every required event (from the plan\'s target spans, or --event), with sheets of those frames to look at; give the verdicts in a later call, after looking, with --passed and --failed', {
  positionals: [{ name: 'dir', help: 'the project directory (replication.json, replication.plan.json)' }],
  options: [
    { flag: '--artifact', required: true, help: 'the final rendered MP4' },
    { flag: '--frames', help: 'frames of the video for the look (default: the middle of each shot, at most 8)' },
    { flag: '--event', kind: 'append', metavar: 'ID=F,F', help: 'frames for one event, when the plan has no span for it or others are wanted, for example --event hook=12,30,48' },
    { flag: '--join', kind: 'append', help: 'an internal generated-shot cut at an output frame; joins and visual-layer boundaries are included automatically' },
    { flag: '--passed', help: 'the findings you looked at (listened to) that hold: audio, visual and event ids, separated by commas' },
    { flag: '--failed', help: 'the findings that do not hold, the same way' },
    { flag: '--sheets', help: 'where the sheets of the frames go (default <dir>/review/replication)' },
  ],
}, async (args, rt) => {
  const dir = userPath(rt, args.req('dir'));
  const read = await readReplication(rt, dir);
  if (!read.contract) throw new VideoCommandError('There is no valid ' + REPLICATION_FILE + ' in ' + dir + ': run popost video replication check ' + dir + ' and correct it first.');
  const file = userPath(rt, args.req('artifact'));
  const p = await probe(rt, file);
  const bound = await books(() => bindEvidence(rt, dir, file, { detail: 'the final video' }));
  const video: ReviewedVideo = { file: bound.evidence.file ?? '', fingerprint: bound.evidence.sha256 ?? '', fps: p.fps, frames: p.frames };
  const old = await oldReview(rt, dir);
  const typed = args.string('frames');
  const { overview, joins } = await lookFrames(rt, dir, video, [...(old?.artifactFingerprint === video.fingerprint ? old.joins ?? [] : []).map(join => join.at), ...args.list('join').flatMap(value => framesOf(value, '--join'))]);
  const built = buildReview({
    contract: read.contract, ...(old ? { old } : {}), ...(await planOf(rt, dir).then((plan) => (plan ? { plan } : {}))), video,
    visual: typed ? framesOf(typed, '--frames') : overview, ...(joins ? { joins } : {}), events: eventFrames(args.list('event')),
    ...(await audioUsesOf(rt, dir).then((u) => (u ? { audioUses: u } : {}))),
  });
  const passed = namesOf(args.string('passed')), failed = namesOf(args.string('failed'));
  const judged = passed.length + failed.length > 0;
  if (judged && (typed || args.list('event').length || args.list('join').length)) throw new VideoCommandError('Give the verdicts in a call of their own, without --frames or --event: a frame bound in the same call has not been looked at yet. Nothing was written.');
  if (judged && (!old || built.changed)) throw new VideoCommandError('This video (or the source reading) is new to the review: run replication review without --passed and --failed, open its sheets and listen to it, then give the verdicts in another call. Nothing was written.');
  if (passed.includes('visual') && joins?.some(({ at, frames }) => frames.some((frame) =>
    !old?.joins?.find(join => join.at === at)?.evidence.some(e => e.sha256 === video.fingerprint && e.frame === frame)))) {
    throw new VideoCommandError('The visual review is missing join samples for this timeline. Run replication review without verdicts, then inspect the joins and record the verdict.');
  }
  for (const name of [...passed, ...failed].filter(name => name.startsWith('join-'))) {
    if (!old?.joins?.some(join => 'join-' + join.at === name))
      throw new VideoCommandError('This cut is new to the review. Generate and watch its join preview before recording a verdict.');
  }
  const verdicts = withVerdicts(built.review, passed, failed);
  if (verdicts.unknown.length) throw new VideoCommandError('The review has no finding ' + verdicts.unknown.join(', ') + '; its findings are audio, visual and the events ' + read.contract.events.map((e) => e.id).join(', ') + '. Nothing was written.');
  const sheetsDir = userPath(rt, args.string('sheets') ?? rt.path.join(dir, 'review', 'replication'));
  const sheetOf = (name: string): string => (name === 'visual' ? 'visual' : 'event-' + name.replace(/[^a-z0-9_-]/gi, '_')) + '.jpg';
  const joinSheets = (joins ?? []).map(({ at, frames }) => ({ at, frames, file: 'join-' + at + '.jpg' }));
  if (!judged) {
    const sheets = built.frames.filter((f) => f.frames.length).map(({ name, frames }) => ({ file: sheetOf(name), frames }));
    await writeSheets(rt, file, [...sheets, ...joinSheets], { width: 320, outDir: sheetsDir, probe: p });
    // Sheets of a recorded render are a look at it: the shots and transitions they show count as looked at (render/seen.ts).
    await recordLook(rt, file, [...sheets, ...joinSheets].flatMap((x) => x.frames)).catch(() => undefined);
    for (const join of joinSheets) {
      const start = Math.max(0, join.at / video.fps - 1.25);
      const end = Math.min(video.frames / video.fps, join.at / video.fps + 1.25);
      await runFfmpegOk(rt, ['-y', '-ss', String(start), '-i', file, '-t', String(end - start), '-map', '0:v:0', '-map', '0:a?',
        '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-c:a', 'aac', '-movflags', '+faststart', rt.path.join(sheetsDir, 'join-' + join.at + '.mp4')]);
    }
  }
  await rt.fs.writeFile(rt.path.join(dir, REVIEW_FILE), JSON.stringify(verdicts.review, null, 2) + '\n');
  const statusOf = (name: string): string => (name === 'audio' ? verdicts.review.audio?.status : name === 'visual' ? verdicts.review.visual?.status : name.startsWith('join-') ? verdicts.review.joins?.find(join => 'join-' + join.at === name)?.status : verdicts.review.events?.find((e) => e.id === name)?.status) ?? 'pending';
  printJson(rt, {
    ok: built.missing.length === 0, review: rt.path.join(dir, REVIEW_FILE), artifact: video, changed: built.changed,
    ...(!judged && joinSheets.length ? { joins: joinSheets.map(({ at, frames, file }) => ({ at, frames, sheet: rt.path.join(sheetsDir, file), preview: rt.path.join(sheetsDir, 'join-' + at + '.mp4') })) } : {}),
    findings: built.frames.map((f) => ({ name: f.name, status: statusOf(f.name), frames: f.frames, ...(!judged && f.frames.length ? { sheet: rt.path.join(sheetsDir, sheetOf(f.name)) } : {}) })),
    ...(built.missing.length ? { missing: built.missing, fix: 'The plan has no target span for these events: map them in ' + PLAN_FILE + ', or give their frames with --event <id>=F,F,F.' } : {}),
    next: judged ? 'popost video replication check ' + dir + ' --reference <the reference> --artifact ' + args.req('artifact')
      : 'Open each sheet, watch the join windows and listen through the whole video. Then run replication review again on the same video with --passed and --failed (names: audio, visual, join-<frame>, event ids); add what you saw elsewhere with popost video replication evidence ' + dir + ' --file … --add review:<name>.',
  });
  return built.missing.length ? 2 : 0;
});

export const bookCommands: Commands = { evidence, review };
