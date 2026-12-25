/**
 * `popost video motion-guide`: a span of a reference video redrawn without who is in it (media/motion-guide.ts), to
 * name in "videos" of a clip request whose person is new. Local work: nothing is sent and nothing is priced.
 */
import { printJson } from '../../core/util';
import { parseHex } from '../media/flat-ground';
import { makeMotionGuide } from '../media/motion-guide';
import { cutReferenceSpan, type Wipe } from '../media/reference-span';
import type { Box } from '../types';
import { command, userPath, VideoCommandError, type Commands } from './shared';

/** A --wipe: four shares of the frame ("box" in elements.json), and after an @ the seconds of the video it holds for. */
const wipeOf = (typed: string): Wipe => {
  const [box = '', span] = typed.split('@'), v = box.split(',').map(Number), when = span?.split('-').map(Number);
  if (v.length !== 4 || v.some((n) => !Number.isFinite(n) || n < 0) || !v[2] || !v[3] || (v[0] as number) + v[2] > 1.001 || (v[1] as number) + v[3] > 1.001
    || (when && (when.length !== 2 || when.some((n) => !Number.isFinite(n)) || (when[0] as number) >= (when[1] as number))))
    throw new VideoCommandError('--wipe is x,y,width,height as shares of the frame ("box" of the layer in elements.json), with the seconds the line is there after an @, for example 0.3,0.68,0.4,0.05@0-2.4; it is ' + typed + '.');
  return { box: v as unknown as Box, ...(when ? { from: when[0] as number, to: when[1] as number } : {}) };
};

const motionGuide = command(
  'redraws a span of the reference (2 to 15 s) as flat grey shapes without faces, prints or sound, so that a clip with a new person can follow its movements: name the file in "videos" of the request. Local and free',
  {
    positionals: [{ name: 'video', help: 'the reference video' }],
    options: [
      { flag: '--out', required: true, metavar: 'FILE', help: 'the guide to write, in the project (assets/dance.guide.mp4)' },
      { flag: '--from', kind: 'number', metavar: 'S', help: 'where the span starts, in seconds (default 0)' },
      { flag: '--to', kind: 'number', metavar: 'S', help: 'where it ends (default: the end of the video)' },
      { flag: '--page', metavar: 'HEX', help: 'for a designed shot: draw only what has a colour of its own (a hand, a plant), on this page colour, without its lettering, shapes and ground' },
      { flag: '--as-is', kind: 'flag', help: 'for a shot whose lettering a hand works on (method follow of popost video routes): the span as it is, without its sound' },
      { flag: '--wipe', kind: 'append', metavar: 'X,Y,W,H[@S-S]', help: 'with --as-is: take the small lettering in this box (shares of the frame) out, between these seconds of the video, for code to write the new line there; repeat' },
    ],
  },
  async (args, rt) => {
    const out = userPath(rt, args.req('out')), from = args.number('from'), to = args.number('to');
    if (!/\.mp4$/i.test(out)) throw new VideoCommandError('--out is an .mp4 file; it is ' + out + '.');
    const typed = args.string('page'), page = typed === undefined ? undefined : parseHex(typed);
    if (typed !== undefined && !page) throw new VideoCommandError('--page is a colour of six hex digits, for example "#f2ede9"; it is ' + typed + '.');
    const wipe = args.list('wipe').map(wipeOf);
    if (args.flag('as-is')) {
      if (page) throw new VideoCommandError('--as-is keeps the page of the reference; leave --page out.');
      const span = await cutReferenceSpan(rt, { video: userPath(rt, args.req('video')), out, wipe, ...(from !== undefined ? { from } : {}), ...(to !== undefined ? { to } : {}) })
        .catch((e: unknown) => { throw e instanceof RangeError ? new VideoCommandError(e.message) : e; });
      printJson(rt, { ok: true, file: out, seconds: [span.from, span.to], size: [span.width, span.height], sound: false, wiped: wipe.length,
        next: 'Look at some frames of it: the small lettering must be gone, the large lettering and the hands whole. Then name it in "videos" of the clip\'s request with "cast": [], and say in "prompt" only what is new (video-motion.md, "When the hand works on the lettering").' });
      return;
    }
    if (wipe.length) throw new VideoCommandError('--wipe goes with --as-is.');
    const guide = await makeMotionGuide(rt, { ...(page ? { page } : {}), video: userPath(rt, args.req('video')), out, ...(from !== undefined ? { from } : {}), ...(to !== undefined ? { to } : {}) })
      .catch((e: unknown) => { throw e instanceof RangeError ? new VideoCommandError(e.message) : e; });
    printJson(rt, { ok: true, file: out, seconds: [guide.from, guide.to], size: [guide.width, guide.height],
      next: 'Look at some frames of it: no face, print or lettering may be readable, and the movements must be. Then name it in "videos" of the clip\'s request, beside the cast; the program tells the model what to take from it.' });
  },
);

export const motionGuideCommands: Commands = { 'motion-guide': motionGuide };
