/**
 * `popost video routes`: how each mixed shot of a reference is made (template/routes.ts). show lists the shots that
 * put something photographed or rendered on a designed ground, with the method that suits each part and why; confirm
 * records the Agent's decision, or the user's own words. Local and free.
 */
import { printJson } from '../../core/util';
import { readRoutes, chosenRoutes, writeRoutes, ROUTES_FILE } from '../template/routes-record';
import { METHODS, openRoutes, type Method, type ShotRoute } from '../template/routes';
import { loadTemplate } from '../template/save';
import { command, userPath, VideoCommandError, type Commands } from './shared';

const PROJECT = { name: 'project', help: 'the video project directory' } as const;
const TEMPLATE = { flag: '--template', required: true, metavar: 'DIR', help: 'the template of the reference (template save)' } as const;

const HOW: Readonly<Record<ShotRoute['recommended'], string>> = {
  clip: 'a video model makes this part as a real-looking clip and code draws the lettering and flat shapes over it',
  follow: 'a video model re-makes the reference\'s own span, large lettering included, and code writes only the small lines over it',
};
const planOf = (r: ShotRoute): string =>
  'Shot ' + r.shot + ' (' + r.seconds + ' s): ' + r.live.map((l) => l.what).join('; ') + '. Recommended: ' + r.recommended + ', because ' + r.why + ': ' + HOW[r.recommended] + '.';

const show = command(
  'lists the shots that show something photographed or rendered (a hand, a product that turns) on a designed ground, with the method that suits each and why. The Agent decides; only drawing such a thing in code is the user\'s choice. Free',
  { positionals: [PROJECT], options: [TEMPLATE] },
  async (args, rt) => {
    const { template: t } = await loadTemplate(rt, userPath(rt, args.req('template')));
    const routes = openRoutes(t), chosen = chosenRoutes(routes, await readRoutes(rt, userPath(rt, args.req('project'))));
    const open = routes.filter((r) => !chosen[String(r.shot)]);
    const unread = t.shots.some((s) => [...(s.elements?.design ?? []), ...(s.elements?.content ?? [])].some((l) => (l.kind === 'person' || l.kind === 'product' || l.kind === 'object' || l.kind === 'picture') && !l.matter));
    printJson(rt, {
      ok: true, shots: routes.map((r) => ({ ...r, ...(chosen[String(r.shot)] ? { chosen: chosen[String(r.shot)] } : {}), plan: planOf(r) })),
      ...(unread ? { note: 'Some layers of people, products, objects or pictures have no "matter" in elements.json, so a shot may be missing here: add it (video-elements.md, "What a layer is made of") and save the template again.' } : {}),
      next: !routes.length ? 'No shot needs a decision: draw the designed shots, make the filmed ones with clips.'
        : !open.length ? 'Every shot is decided.'
          : 'Decide each shot from its frames: "follow" when the living thing pulls, presses, rolls or turns the lettering, "clip" when it only shares the page. Record it, no question needed: popost video routes confirm ' + args.req('project') + ' --template ' + args.req('template') + ' --judged "<why, in one line>" [--shot N=follow|clip]. The clips are priced and agreed as every paid step (popost video materials). What the user already said about it goes in with --quote.',
    });
  },
  (args) => args.string('project'),
);

const confirm = command(
  'records how every mixed shot is made: the recommended method, but for the shots named with --shot. --judged is the Agent\'s own decision, --quote the user\'s words; --unattended is for a run nobody attends, says who authorised it, and takes the recommended methods',
  {
    positionals: [PROJECT],
    options: [
      TEMPLATE,
      { flag: '--judged', metavar: 'WHY', help: 'you decided it from the frames: why, in one line' },
      { flag: '--quote', metavar: 'WORDS', help: 'the user\'s own words, when they said how a shot is to be made' },
      { flag: '--unattended', metavar: 'WHO', help: 'instead of --judged or --quote: who authorised going on without asking, and in which words' },
      { flag: '--shot', kind: 'append', metavar: 'N=METHOD', help: 'the method of a shot when it is not the recommended one: ' + METHODS.join(', ') + '; repeat' },
    ],
  },
  async (args, rt) => {
    const quote = args.string('quote')?.trim(), judged = args.string('judged')?.trim(), unattended = args.string('unattended')?.trim();
    if ([quote, judged, unattended].filter(Boolean).length !== 1) throw new VideoCommandError('Say who decided, one of: --judged "<why>" (you, from the frames), --quote "<the user\'s own words>", --unattended "<who authorised it, and how>" for a run nobody attends.');
    const { template: t } = await loadTemplate(rt, userPath(rt, args.req('template')));
    const routes = openRoutes(t);
    const methods: Record<string, Method> = {};
    for (const s of args.list('shot')) {
      const [, n, method] = /^(\d+)=([a-z]+)$/.exec(s) ?? [];
      if (!n || !METHODS.includes(method as Method)) throw new VideoCommandError('--shot is N=METHOD, the method one of ' + METHODS.join(', ') + '; it is ' + s + '.');
      const route = routes.find((r) => String(r.shot) === n);
      if (!route) throw new VideoCommandError('Shot ' + n + ' has no choice to record (popost video routes show lists those that have).');
      if (unattended && method !== route.recommended) throw new VideoCommandError('An unattended run takes the recommended method; another one for shot ' + n + ' is recorded with --judged or --quote.');
      if (judged && method === 'scene') throw new VideoCommandError('Drawing the living thing of shot ' + n + ' in code is the user\'s choice, recorded with --quote: it is free and looks drawn.');
      if (method === 'follow' && route.person) throw new VideoCommandError('Shot ' + n + ' shows a person: a clip that follows the reference would show their face. Take clip, with a motion guide when the movement matters.');
      methods[n] = method as Method;
    }
    const dir = userPath(rt, args.req('project'));
    const record = await writeRoutes(rt, dir, routes, { by: quote ? 'user' : judged ? 'agent' : 'unattended', quote: (quote ?? judged ?? unattended) as string, methods });
    printJson(rt, { ok: true, file: rt.path.join(dir, ROUTES_FILE), by: record.by, shots: Object.fromEntries(Object.entries(record.shots).map(([n, d]) => [n, d.method])),
      ...(Object.values(record.shots).some((d) => d.method === 'clip' || d.method === 'follow') ? { sound: 'The clips make the sound too: the reference\'s own soundtrack cannot go under them, so none of them is ordered "silent" for it. Record it now: popost video music plan --project ' + args.req('project') + ' --native-clips (video-motion.md, "A living thing on a designed page").' } : {}),
      ...(Object.values(record.shots).some((d) => d.method === 'follow') ? { follow: 'Cut each span with popost video motion-guide <reference> --as-is --wipe <box of the small line> (video-motion.md, "When the hand works on the lettering"). At delivery say in one line which shots follow the reference closely; how close is fine is the user\'s to judge.' } : {}) });
  },
  (args) => args.string('project'),
);

export const routesCommands: Commands = { show, confirm };
