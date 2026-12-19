/**
 * `popost video clean`: removes what a video project keeps only to save work (cache/project.ts): the frames extracted
 * from its clips, the shots kept of its renders, the media of drafts made for a desktop editor. Everything is made
 * again when a command needs it. Videos, materials, the reference, receipts and the cloud record are never touched.
 */
import { printJson } from '../../core/util';
import type { Runtime } from '../../runtime';
import { cacheSizes, cleanProject, findProjects, WALK_DEPTH, type CacheSizes, type Cleaned } from '../cache/project';
import { command, userPath, VideoCommandError, type Commands } from './shared';

const isProject = async (rt: Runtime, dir: string): Promise<boolean> => Boolean((await rt.fs.stat(rt.path.join(dir, 'video.json')))?.isFile);

/** The projects the command was given: each named directory, and every project below --all. */
const projectsOf = async (rt: Runtime, named: readonly string[], all: string | undefined): Promise<{ projects: string[]; truncated: boolean }> => {
  for (const dir of named) {
    if (!(await isProject(rt, userPath(rt, dir)))) throw new VideoCommandError('"' + dir + '" is not a video project: it has no video.json. Pass the directory that holds video.json, or --all <dir> to look below a directory.');
  }
  if (all !== undefined && !(await rt.fs.stat(userPath(rt, all)))?.isDirectory) throw new VideoCommandError('--all takes a directory to look for video projects in; "' + all + '" is not one.');
  const found = all === undefined ? { projects: [], truncated: false } : await findProjects(rt, userPath(rt, all));
  return { projects: [...new Set([...named.map((d) => userPath(rt, d)), ...found.projects])], truncated: found.truncated };
};

const clean = command(
  'remove the caches of video projects, which every command makes again when it needs them: the frames extracted from the clips (.cache/video), the shots kept of renders (.cache/render-chunks) and the media of desktop-editor drafts (.studio/drafts). Nothing else is touched: not the videos, the materials, the reference, the receipts or the cloud record. What a running preview or render shows stays. Prints the bytes freed per project',
  {
    positionals: [{ name: 'project', required: false, variadic: true, help: 'directories that hold a video.json (default: the current directory, when --all is not given)' }],
    options: [
      { flag: '--all', metavar: 'DIR', help: 'also every video project at and below DIR (up to ' + WALK_DEPTH + ' levels deep; node_modules and .git are passed over, links are not followed)' },
      { flag: '--dry-run', kind: 'flag', help: 'say what would be removed and how large it is; remove nothing' },
    ],
  },
  async (args, rt) => {
    const all = args.string('all');
    const named = args.has('project') ? args.list('project') : all === undefined ? ['.'] : [];
    const dryRun = args.flag('dry-run');
    const { projects, truncated } = await projectsOf(rt, named, all);
    const cleaned: Cleaned[] = [];
    for (const root of projects) cleaned.push(await cleanProject(rt, root, { dryRun }));
    // Projects with nothing to remove are counted, not listed: a tree of a hundred of them stays readable.
    const shown = cleaned.filter((c) => c.freedBytes > 0 || c.kept);
    printJson(rt, {
      ok: true, dryRun, projects: projects.length, freedBytes: cleaned.reduce((n, c) => n + c.freedBytes, 0), cleaned: shown,
      ...(truncated ? { warning: 'The search stopped before it had seen every directory below ' + all + '. Run it again on its subdirectories.' } : {}),
      ...(dryRun ? { next: 'Run the same command without --dry-run to remove them.' } : {}),
    });
  },
);

/** For doctor: what the caches of the project in the working directory take, when there is one. */
export const projectCache = async (rt: Runtime): Promise<(CacheSizes & { project: string; note: string }) | undefined> => {
  const root = rt.path.resolve(rt.cwd);
  if (!(await isProject(rt, root))) return undefined;
  const sizes = await cacheSizes(rt, root).catch(() => undefined);
  return sizes && { project: root, ...sizes, note: 'Made again when needed and cleaned automatically: a build removes the frames of clips the project no longer has, a whole render removes the frames it extracted, and anything unused for a day goes. "popost video clean" removes them now; "popost video clean --all <dir> --dry-run" sizes every project below a directory.' };
};

export const cleanCommands: Commands = { clean };
