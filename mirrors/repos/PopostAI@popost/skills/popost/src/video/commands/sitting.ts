/**
 * `popost video sitting sheet|review|check`: the clips of one sitting (generate/sitting.ts) looked at side by side once
 * they are made, and the verdict recorded against their bytes (generate/sitting-review.ts). `preflight` refuses a
 * project whose used sittings have no verdict.
 */
import { printJson } from '../../core/util';
import { readSittings } from '../generate/sitting';
import { buildSittingSheets, recordSittingVerdict, sittingProblemsBeforeDelivery, sittingStatus } from '../generate/sitting-review';
import { command, userPath, VideoCommandError, type Commands } from './shared';

const PROJECT = { name: 'project', help: 'the video project directory' } as const;

const sheet = command(
  'the review sheet of a sitting once its clips are made: one row per file of the sitting, its picture (blue frame, left) beside frames of the file from its opening, middle and end. Open every sheet, hold each row against what the sitting shares, then give the verdict with sitting review. Without --sitting, every sitting of the project. Needs ffmpeg',
  {
    positionals: [PROJECT],
    options: [
      { flag: '--sitting', kind: 'append', metavar: 'ID', help: 'the sitting(s) to draw; default: every sitting with a made file' },
      { flag: '--out', metavar: 'DIR', help: 'where the sheets go (default <project>/review/sitting)' },
    ],
  },
  async (args, rt) => {
    const dir = userPath(rt, args.req('project'));
    const all = Object.keys((await readSittings(rt, dir)).sittings);
    const asked = args.list('sitting');
    const ids = asked.length ? asked : (await sittingStatus(rt, dir)).map((l) => l.id);
    if (!ids.length) throw new VideoCommandError(all.length ? 'No file of any sitting is made yet.' : 'The project has no sittings: popost video materials records them from the "sitting" of its requests (production/sittings.json).');
    const out = args.string('out');
    try {
      const built = [];
      for (const id of ids) built.push(await buildSittingSheets(rt, { dir, id, ...(out ? { out: userPath(rt, out) } : {}) }));
      printJson(rt, {
        ok: true, sittings: built.map((b) => ({ id: b.id, shares: b.shares, picture: b.picture, rows: b.files, sheets: b.sheets, ...(b.missing.length ? { notMade: b.missing } : {}) })),
        next: 'Open every sheet. Each row is one file of the sitting, in the order of "rows": the sitting\'s picture in the blue frame, then its opening, middle and end. Hold every row against what the sitting "shares" says, and only that: the pose, the framing and the action may differ. Then: popost video sitting review ' + args.req('project') + ' --sitting <id> --passed --note "<what you compared>" when every row keeps it; --failed --note "<what differs, in which file>" when one does not; --unseen --note "<why>" when you cannot look at pictures.',
      });
    } catch (e) { throw new VideoCommandError(e instanceof Error ? e.message : String(e)); }
  },
  (args) => args.string('project'),
);

const review = command(
  'records the verdict on a sitting for the very files, picture and "shares" its sheet was drawn from: --passed, --failed (what differs: the clip is made again within the agreed repair allowance, or the difference goes into the delivery notes), or --unseen (an agent that cannot look at pictures: the user is told and given the sheet)',
  {
    positionals: [PROJECT],
    options: [
      { flag: '--sitting', required: true, metavar: 'ID', help: 'the sitting the sheet was drawn for' },
      { flag: '--passed', kind: 'flag', help: 'every row keeps what the sitting shares' },
      { flag: '--failed', kind: 'flag', help: 'a row differs in what the sitting shares' },
      { flag: '--unseen', kind: 'flag', help: 'the sheet was not looked at: this agent cannot see pictures' },
      { flag: '--by', choices: ['agent', 'user'], default: 'agent', help: 'whose verdict it is; "user" for the user\'s own answer after they looked at the sheet' },
      { flag: '--note', required: true, metavar: 'TEXT', help: 'what was compared and found; for --failed what differs and in which file; for --by user their words' },
    ],
  },
  async (args, rt) => {
    const dir = userPath(rt, args.req('project'));
    const chosen = (['passed', 'failed', 'unseen'] as const).filter((s) => args.flag(s));
    if (chosen.length !== 1) throw new VideoCommandError('Give one of --passed, --failed and --unseen.');
    const status = chosen[0] ?? 'unseen';
    try {
      const entry = await recordSittingVerdict(rt, { dir, id: args.req('sitting'), status, by: args.req('by') === 'user' ? 'user' : 'agent', note: args.req('note') });
      const left = sittingProblemsBeforeDelivery(await sittingStatus(rt, dir), args.req('project'));
      printJson(rt, { ok: true, sitting: args.req('sitting'), status: entry.status, by: entry.by, ...(status === 'passed' ? {} : { next: left.find((p) => p.at === 'sitting:' + args.req('sitting'))?.fix }), open: left.filter((p) => p.level === 'error').length });
    } catch (e) { throw new VideoCommandError(e instanceof Error ? e.message : String(e)); }
  },
  (args) => args.string('project'),
);

const check = command(
  'how the review of every sitting of the project stands for its files as they are: an error for a used sitting without a verdict (preflight runs the same check), a warning for a failed or unseen one',
  { positionals: [PROJECT] },
  async (args, rt) => {
    const dir = userPath(rt, args.req('project'));
    const lines = await sittingStatus(rt, dir);
    const problems = sittingProblemsBeforeDelivery(lines, args.req('project'));
    const errors = problems.filter((p) => p.level === 'error').length;
    printJson(rt, { ok: errors === 0, sittings: lines, problems });
    return errors ? 2 : 0;
  },
  (args) => args.string('project'),
);

export const sittingCommands: Commands = { sheet, review, check };
