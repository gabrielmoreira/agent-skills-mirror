/**
 * `popost video takes`: a list of clip requests with one take per run of shots in which the same person talks on
 * (generate/takes.ts). Reads the list and the template, prints the takes (their shots, lines and seconds), what each
 * shot plays of its take, the clips that stay apart and why, and the seconds either way; --write writes the new list.
 * Nothing is made and nothing is priced: `popost video materials` does that with the list.
 */
import { printJson, writeJson } from '../../core/util';
import type { Runtime } from '../../runtime';
import { readUserJson } from '../../workflow/io';
import { readClipRecord } from '../generate/approved';
import { measuredPaces } from '../generate/speech-pace';
import type { BeatTimes } from '../generate/dialogue';
import { LIST_LONGEST, planTakes, takeProblems, type TakeLimit } from '../generate/takes';
import type { Problem } from '../types';
import { loadTemplate } from '../template/save';
import { beatTimesOf } from '../template/speech-rules';
import { referenceLimits } from './product';
import { command, userPath, VideoCommandError } from './shared';

/** The files of a list that exist in the project or are among its agreed clips: their requests are not rewritten. */
export const settledFiles = async (rt: Runtime, dir: string, requests: readonly unknown[]): Promise<Set<string>> => {
  const out = new Set<string>();
  for (const r of requests) {
    const file = r !== null && typeof r === 'object' ? (r as { file?: unknown }).file : undefined;
    if (typeof file === 'string' && (await rt.fs.stat(rt.path.resolve(dir, file))) !== null) out.add(file);
  }
  const record = await readClipRecord(rt, dir).catch(() => undefined);
  for (const c of [...(record?.plan ?? []), ...(record?.clips ?? [])]) if (typeof c.file === 'string') out.add(c.file);
  return out;
};

/** The longest clip to plan for: the caller's number, else the video model's own entry, else the bound of a list. */
export const takeLimit = async (rt: Runtime, asked?: number): Promise<TakeLimit> => {
  if (asked !== undefined) return { seconds: asked, from: 'asked' };
  const model = (await referenceLimits(rt)).limits?.seconds;
  return model ? { seconds: model.longest, ...(model.least !== undefined ? { least: model.least } : {}), from: 'model' } : { seconds: LIST_LONGEST, from: 'list' };
};

const takes = command(
  'joins the speaking clips of a request list into one take per run of shots in which the same person talks on in the same sitting, cuts a take longer than the model\'s longest clip between sentences, and says which lines of its take each shot plays; nothing is made or priced. A clip that is made or agreed already, and one with "ownTake": "<why>", stays as it is',
  {
    positionals: [{ name: 'requests', help: 'the JSON list of material requests (as for popost video materials)' }],
    options: [
      { flag: '--template', required: true, metavar: 'DIR', help: 'the template the clips are for: its shots and beats say which clips follow one another' },
      { flag: '--out', metavar: 'DIR', help: 'the project directory: clips that exist there or are agreed already are left as they are, and its measured speaking pace sizes the takes' },
      { flag: '--max-seconds', kind: 'number', metavar: 'N', help: 'the longest clip the video model makes, when it cannot be read from the model list (popost video generate --models, "seconds")' },
      { flag: '--write', metavar: 'FILE', help: 'write the list with its takes to this file (the list given is not changed)' },
    ],
  },
  async (args, rt) => {
    const requests = await readUserJson(rt, args.req('requests'));
    if (!Array.isArray(requests)) throw new VideoCommandError('The requests are a JSON list: one entry per material to make.');
    const max = args.number('max-seconds');
    if (max !== undefined && !(Number.isInteger(max) && max >= 2)) throw new VideoCommandError('--max-seconds is a whole number of seconds, 2 or more; it is ' + max + '.');
    const times = beatTimesOf(await loadTemplate(rt, userPath(rt, args.req('template'))));
    const dir = args.string('out') === undefined ? undefined : userPath(rt, args.req('out'));
    const limit = await takeLimit(rt, max);
    const plan = planTakes(requests, { times, limit, ...(dir ? { settled: await settledFiles(rt, dir, requests), measured: await measuredPaces(rt, dir) } : {}) });
    const write = args.string('write');
    if (write !== undefined) await writeJson(rt, userPath(rt, write), plan.requests);
    const reference = Math.round(((times.frames ?? 0) / times.fps) * 10) / 10;
    printJson(rt, {
      ok: true, changed: plan.changed, limit,
      clips: { before: new Set(plan.takes.flatMap((t) => t.of)).size, takes: plan.takes.length },
      seconds: { before: plan.before, takes: plan.after, reference },
      takes: plan.takes, uses: plan.uses, ...(plan.apart.length ? { apart: plan.apart } : {}),
      ...(write !== undefined ? { written: userPath(rt, write) } : {}),
      problems: plan.problems,
      next: (plan.changed ? (write !== undefined ? 'Read the prompt of each take: it is the prompt of the first clip it joins, and must describe the whole take (one continuous shot of the person talking; no cut, no change of place). Then ' : 'Run it again with --write <file> to get the list. Then ') : 'The list is in takes already. ')
        + 'check and price the list with popost video materials, and in the fill name a take\'s file in every shot of "uses" for it, as an item or as the shot\'s footage, without "in": template fill gives each shot its lines and plays the take on through the cuts ("show": false on an item for a shot that only hears it).'
        + (limit.from === 'list' ? ' The model\'s longest clip was not read (' + limit.seconds + ' s is the bound of a list): give --max-seconds from popost video generate --models.' : ''),
    });
    return 0;
  },
  (args) => args.string('out'),
);

/**
 * What materials tells a list that orders clips apart where one take would do (generate/takes.ts, takeProblems): the
 * model's longest clip is read only when the list has such clips, and then the finding is an error.
 */
export const takeFindings = async (rt: Runtime, requests: unknown, dir: string, times: BeatTimes | undefined): Promise<Problem[]> => {
  if (!Array.isArray(requests) || !times) return [];
  const o = { times, settled: await settledFiles(rt, dir, requests), measured: await measuredPaces(rt, dir) };
  if (!takeProblems(requests, o).length) return [];
  return takeProblems(requests, { ...o, limit: await takeLimit(rt) });
};

export const takeCommands = { takes };
