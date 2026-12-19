/**
 * `popost video music separate`: the music taken out of an AI clip that is already made (music/separate.ts), so that the
 * user's file or the generated track they asked for can be heard under it, with its speech and effects kept. Only when
 * the user asked for it (--asked): without --confirm it prints the price with exit code 3 and charges nothing, and it is
 * paid only with the user's yes to that price (--agreed). The same command again never pays twice.
 */
import { isFile, printJson } from '../../core/util';
import { PopostApiError } from '../../providers/errors';
import { connected } from '../hosted-api';
import { generatedClip } from '../native-audio';
import { SeparationRefused, SeparationUnavailable, readSource, separate, separationPrice, type SeparateOrder } from '../music/separate';
import { PriceNotAgreed, type PriceItem } from '../wallet';
import { AGREED_OPTION, CREDIT_OPTIONS, OVER_AGREED, agreedWallet } from './credits';
import { command, PROJECT_OPTION, userPath, VideoCommandError } from './shared';

const NO_ACCOUNT = 'Taking the music out of a clip runs on popost.ai and needs a connected account (popost auth login). Without one the clip keeps its own music.';
const UNAVAILABLE_NOW = 'Taking the music out of a clip is not available on popost.ai right now; nothing was charged. Keep the clip with its own music and say so once; do not ask again and again.';
export const SEPARATE_ONLY_ASKED = 'The music is taken out of a finished clip only when the user asked for it: give their own words with --asked "<their words>". Never do it on your own initiative.';

/** assets/talk.mp4 -> assets/talk-no-music.mp4 */
const defaultOut = (clip: string): string => clip.replace(/(\.[^./\\]+)$/, '-no-music$1');

const overLimit = (e: unknown, items: readonly PriceItem[], max: number): never => {
  if (!(e instanceof PopostApiError && e.code === 'CREDIT_LIMIT_EXCEEDED')) throw e;
  const required = typeof e.details.required === 'number' ? e.details.required : items.reduce((n, i) => n + i.credits, 0);
  throw new PriceNotAgreed({ credits: required, items: items.map((i) => ({ ...i, credits: required })), maxCredits: max }, OVER_AGREED);
};

export const separateMusic = command(
  'only when the user asked for it: take the music out of an AI clip that is already made, keeping its speech, effects and picture, and write the result as another clip, so that another music can lie under it; priced by the clip\'s length: without --confirm the price is printed with exit code 3 and nothing is charged, and it is paid only with the user\'s yes to that price (--agreed). The same command again never pays twice. Needs a connected account',
  {
    options: [
      { ...PROJECT_OPTION, required: true, help: 'the video project the clip is in' },
      { flag: '--clip', required: true, metavar: 'CLIP', help: 'the generated clip, a path in the project (assets/talk.mp4); never the reference video' },
      { flag: '--out', metavar: 'CLIP', help: 'the clip to write, a path in the project (default: beside it, assets/talk-no-music.mp4); the original is kept' },
      { flag: '--asked', required: true, metavar: 'WORDS', help: 'the user\'s own words that asked for the music of the clip to be taken out or replaced' },
      ...CREDIT_OPTIONS,
      AGREED_OPTION,
    ],
  },
  async (args, rt) => {
    const asked = args.req('asked').trim();
    if (!asked) throw new VideoCommandError(SEPARATE_ONLY_ASKED);
    if (!connected(rt)) throw new VideoCommandError(NO_ACCOUNT);
    const dir = userPath(rt, args.req('project')), clip = args.req('clip'), out = args.string('out') ?? defaultOut(clip);
    for (const [flag, file] of [['--clip', clip], ['--out', out]] as const) {
      const inside = rt.path.relative(dir, rt.path.resolve(dir, file));
      if (rt.path.isAbsolute(file) || inside.startsWith('..')) throw new VideoCommandError(flag + ' is a path in the project, such as assets/talk.mp4.');
    }
    if (!(await isFile(rt, rt.path.resolve(dir, clip)))) throw new VideoCommandError('There is no file at ' + clip + ' in ' + dir + '.');
    if (rt.path.resolve(dir, clip) === rt.path.resolve(dir, out) || rt.path.extname(out).toLowerCase() !== rt.path.extname(clip).toLowerCase()) throw new VideoCommandError('--out is another file of the same kind as --clip: the original clip stays as it is.');
    if (!(await generatedClip(rt, dir, clip))) throw new VideoCommandError(clip + ' is not a clip this project generated. Only the music of the project\'s own AI clips is taken out: never the sound of the reference or of another video.');
    const given: SeparateOrder = { dir, clip, out, asked };
    const source = await readSource(rt, given).catch((e: unknown) => { throw e instanceof SeparationRefused ? new VideoCommandError(e.message) : e; });
    const items = await separationPrice(rt, given, source).catch((e: unknown) => { throw e instanceof SeparationUnavailable ? new VideoCommandError(UNAVAILABLE_NOW) : e; });
    const { wallet, agreed } = await agreedWallet(rt, args, items, asked);
    const made = await separate(rt, { ...given, ...(agreed ? { agreed } : {}) }, source, wallet).catch((e: unknown) => overLimit(e, items, wallet.max));
    const notes = [
      ...(made.musicFound ? [] : ['No music was found in this clip: the result sounds like the original.']),
      ...(made.silent ? ['Nothing but music was found in this clip: the result is silent.'] : []),
      ...(made.drift ? ['The returned sound is ' + made.drift + ' s longer or shorter than the clip\'s: check the lips against the words before you use it.'] : []),
    ];
    printJson(rt, {
      ok: true, file: out, from: clip, chargedCredits: made.chargedCredits, musicFound: made.musicFound, ...(made.kept ? { kept: true } : {}), ...(notes.length ? { notes } : {}),
      next: 'Listen to ' + out + ' from start to end (words whole, no music left, lips in time). Then name it in the fill instead of ' + clip + ' everywhere and run template fill again with the options it had: the music track is then heard under it. The original clip is kept; go back to it when the result is not good enough, and say so.',
    });
  },
  (args) => args.string('project'),
);
