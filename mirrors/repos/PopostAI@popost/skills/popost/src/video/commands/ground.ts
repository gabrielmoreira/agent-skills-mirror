/**
 * `popost video ground`: a generated clip that stands on the same flat page as the drawn shots (media/flat-ground.ts).
 * picture makes the blank page a clip starts from; clip sets the ground of the clip to the page's exact colour. Local
 * and free.
 */
import { printJson } from '../../core/util';
import { blankPicture, flattenGround, parseHex, toHex, type Rgb } from '../media/flat-ground';
import { command, userPath, VideoCommandError, type Commands } from './shared';

const SIDES: Readonly<Record<string, [number, number]>> = { '16:9': [1280, 720], '9:16': [720, 1280], '1:1': [960, 960], '4:3': [1112, 834], '3:4': [834, 1112], '21:9': [1470, 630] };

const colorOf = (typed: string): Rgb => {
  const c = parseHex(typed);
  if (!c) throw new VideoCommandError('The colour is six hex digits, for example "#f2ede9"; it is ' + typed + '.');
  return c;
};

const picture = command(
  'writes a picture of the empty page in one flat colour: named as "firstFrame" of a clip\'s request, it keeps the clip\'s ground flat (a model told only in words makes a studio with a horizon). Free',
  {
    positionals: [{ name: 'out', help: 'the .png to write, in the project (assets/page.png)' }],
    options: [
      { flag: '--color', required: true, metavar: 'HEX', help: 'the page\'s colour, "#f2ede9"' },
      { flag: '--aspect', required: true, metavar: 'W:H', help: 'the clip\'s aspect: ' + Object.keys(SIDES).join(', ') },
    ],
  },
  async (args, rt) => {
    const out = userPath(rt, args.req('out')), color = colorOf(args.req('color')), size = SIDES[args.req('aspect')];
    if (!/\.png$/i.test(out)) throw new VideoCommandError('The picture is a .png file; it is ' + out + '.');
    if (!size) throw new VideoCommandError('--aspect is one of ' + Object.keys(SIDES).join(', ') + '.');
    await blankPicture(rt, out, color, { width: size[0], height: size[1] });
    printJson(rt, { ok: true, file: out, color: toHex(color), size, next: 'Name it as "firstFrame" of the request (a clip with reference clips takes none). When the clip is made: popost video ground clip <clip> --to "' + toHex(color) + '" --out <file>.' });
  },
);

const clip = command(
  'writes a copy of a generated clip whose flat ground is exactly the page\'s colour, so that lettering drawn over it and the shots beside it share one page. Refuses a clip whose ground is not flat. The clip itself stays; its records go with the copy. Free',
  {
    positionals: [{ name: 'clip', help: 'the generated clip' }],
    options: [
      { flag: '--to', required: true, metavar: 'HEX', help: 'the page\'s colour' },
      { flag: '--out', required: true, metavar: 'FILE', help: 'the .mp4 to write (assets/hand.page.mp4)' },
    ],
  },
  async (args, rt) => {
    const from = userPath(rt, args.req('clip')), out = userPath(rt, args.req('out'));
    if (!/\.mp4$/i.test(out) || rt.path.resolve(out) === rt.path.resolve(from)) throw new VideoCommandError('--out is another .mp4 file than the clip; it is ' + out + '.');
    const r = await flattenGround(rt, { clip: from, out, to: colorOf(args.req('to')) }).catch((e: unknown) => { throw e instanceof RangeError ? new VideoCommandError(e.message) : e; });
    printJson(rt, { ok: true, file: out, ...r, next: 'Look at frames of it where the subject is largest and where it leaves: its edges must be whole. Fill the shot with this file, not with the clip as it came.' });
  },
);

export const groundCommands: Commands = { picture, clip };
