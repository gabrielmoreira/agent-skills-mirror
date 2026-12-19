/**
 * `popost video upscale quote` and `make`: super-resolution of a finished video on popost.ai (upscale/hosted.ts) with a
 * connected account, paid in credits by the video's length and the target (720p, 1080p, 2k). `quote` prices it (free).
 * `make` prices it first: without --confirm, or above --max-credits, it prints the price with exit code 3 and charges
 * nothing; with them it uploads the MP4, runs the job under the project's task, waits for it (a minute of video takes
 * several minutes; --no-wait returns at once) and writes the result. The same command again never pays twice.
 */
import type { ParsedArgs } from '../../args';
import { isFile, printJson } from '../../core/util';
import { PopostApiError } from '../../providers/errors';
import { aroundPath } from '../../providers/task';
import type { Runtime } from '../../runtime';
import { RESOLUTIONS, UpscaleRefused, UpscaleUnavailable, readSource, upscale, upscaleEnabled, upscalePrice, type Source, type UpscaleOrder } from '../upscale/hosted';
import type { UpscaleResolution } from '../hosted-api';
import { PriceNotAgreed, type PriceItem } from '../wallet';
import { CREDIT_OPTIONS, OVER, walletFor } from './credits';
import { command, PROJECT_OPTION, userPath, VideoCommandError, type Commands } from './shared';

const NO_ACCOUNT = 'Super-resolution runs on popost.ai and needs a connected account (popost auth login, or POPOST_API_KEY). Without one the video is delivered at the resolution it was rendered at.';
const UNAVAILABLE_NOW = 'Super-resolution is not available on popost.ai right now; nothing was charged. Deliver the video at the resolution it has and say so once; do not ask again and again.';

const SOURCE_OPTIONS = [
  { flag: '--video', required: true, metavar: 'MP4', help: 'the finished video to raise: an MP4 of at most 5 minutes and 500 MB' },
  { flag: '--to', required: true, metavar: 'RES', help: 'the target: ' + RESOLUTIONS.join(', ') + ' (the short side becomes 720, 1080 or 1440 pixels); it must be above the video\'s own resolution' },
] as const;

const targetOf = (args: ParsedArgs): UpscaleResolution => {
  const to = args.req('to').trim().toLowerCase() as UpscaleResolution;
  if (!RESOLUTIONS.includes(to)) throw new VideoCommandError('--to is one of ' + RESOLUTIONS.join(', ') + '.');
  return to;
};

const refused = (rt: Runtime, e: UpscaleRefused): number => {
  printJson(rt, { ok: false, error: e.message, chargedCredits: 0, problems: [{ level: 'error', at: e.at, message: e.message, fix: e.fix }] });
  return 2;
};

/** The source read and measured, or the refusal that says what to change. */
const sourceOf = async (rt: Runtime, file: string, to: UpscaleResolution): Promise<Source | UpscaleRefused> => {
  if (!(await isFile(rt, file))) throw new VideoCommandError('There is no file at ' + file + '. Check the path; a relative one is read from ' + rt.cwd + '.');
  return readSource(rt, { file, to }).catch((e: unknown) => {
    if (e instanceof UpscaleRefused) return e;
    throw e;
  });
};

const quote = command(
  'what raising a finished video to 720p, 1080p or 2k costs on popost.ai, in credits (by the video\'s length, in units of 10 s, and the target); charges nothing. Needs a connected account. When the service is not available it says so ("available": false)',
  { options: [...SOURCE_OPTIONS] },
  async (args, rt) => {
    if (!upscaleEnabled(rt)) throw new VideoCommandError(NO_ACCOUNT);
    const file = userPath(rt, args.req('video')), to = targetOf(args);
    const source = await sourceOf(rt, file, to);
    if (source instanceof UpscaleRefused) return refused(rt, source);
    try {
      const [item] = await upscalePrice(rt, { file, to, out: file + '.quote' }, source);
      printJson(rt, { ok: true, available: true, from: source.width + 'x' + source.height, to, seconds: Math.round(source.seconds * 100) / 100, credits: item?.credits ?? 0, next: 'Show the user these credits with the other costs of the video before popost video upscale make.' });
    } catch (e) {
      if (!(e instanceof UpscaleUnavailable)) throw e;
      printJson(rt, { ok: true, available: false, note: UNAVAILABLE_NOW });
    }
  },
);

/** A price the platform found above maxCredits after the quote fitted: the same answer as a quote above --max-credits. */
const overLimit = (e: unknown, items: readonly PriceItem[], max: number): never => {
  if (!(e instanceof PopostApiError && e.code === 'CREDIT_LIMIT_EXCEEDED')) throw e;
  const required = typeof e.details.required === 'number' ? e.details.required : items.reduce((n, i) => n + i.credits, 0);
  throw new PriceNotAgreed({ credits: required, items: items.map((i) => ({ ...i, credits: required })), maxCredits: max }, OVER);
};

const make = command(
  'raise a finished video to 720p, 1080p or 2k on popost.ai (sharper, not only larger; the same length and sound, at most 30 frames a second) and write the result as an MP4; priced by the video\'s length and the target: without --confirm the price is printed with exit code 3 and nothing is charged. The same command again reads the result already paid for. Needs a connected account',
  {
    options: [
      ...SOURCE_OPTIONS,
      { flag: '--out', required: true, metavar: 'MP4', help: 'where the result goes, another file than --video: <project>/out/video-1080p.mp4; its receipt is written beside it (.upscale.json)' },
      { ...PROJECT_OPTION, help: 'the video project this is for: the charge joins its line on the account page (default: the project around --out)' },
      ...CREDIT_OPTIONS,
      { flag: '--no-wait', kind: 'flag', help: 'upload the video, pay and return at once while popost.ai works (several minutes for a minute of video): "pending" says so; run the same command again later to pick the result up, without a new charge' },
    ],
  },
  async (args, given) => {
    const file = userPath(given, args.req('video')), out = userPath(given, args.req('out')), to = targetOf(args);
    const rt = given.project ? given : await aroundPath(given, out);
    if (!upscaleEnabled(rt)) throw new VideoCommandError(NO_ACCOUNT);
    if (rt.path.extname(out).toLowerCase() !== '.mp4') throw new VideoCommandError('--out is an MP4 file: write <project>/out/video-' + to + '.mp4.');
    if (out === file) throw new VideoCommandError('--out is the same file as --video: write the result to another file, so the video as rendered stays.');
    const source = await sourceOf(rt, file, to);
    if (source instanceof UpscaleRefused) return refused(rt, source);
    const order: UpscaleOrder = { file, to, out, noWait: args.flag('no-wait') };
    const priced = await upscalePrice(rt, order, source).catch((e: unknown) => e);
    if (priced instanceof UpscaleUnavailable) throw new VideoCommandError(UNAVAILABLE_NOW);
    if (!Array.isArray(priced)) throw priced;
    const items = priced as PriceItem[];
    const wallet = await walletFor(rt, args, items);
    const made = await upscale(rt, order, source, wallet).catch((e: unknown) => overLimit(e, items, wallet.max));
    if (made.pending) {
      printJson(rt, { ok: true, file: args.req('out'), pending: { job: made.job }, chargedCredits: made.chargedCredits, next: 'popost.ai is raising the video (several minutes for a minute of video). Go on with the other steps and run this same command again before the delivery: it picks the result up without a new charge.' });
      return 0;
    }
    const exact = made.width !== null && made.height !== null && Math.abs(made.width / made.height - source.width / source.height) < 0.005;
    printJson(rt, {
      ok: true, file: args.req('out'), from: source.width + 'x' + source.height, ...(made.width !== null && made.height !== null ? { width: made.width, height: made.height } : {}), chargedCredits: made.chargedCredits,
      ...(made.kept ? { kept: true } : {}),
      ...(exact ? {} : { note: 'The result\'s shape is a little off the video\'s (its long side follows what the service returned): look at it before the delivery.' }),
      next: 'Deliver ' + args.req('out') + ' with the video as rendered beside it, and say in the delivery notes what the higher resolution cost.',
    });
  },
  (args) => args.string('project'),
);

export const upscaleCommands: Commands = { quote, make };
