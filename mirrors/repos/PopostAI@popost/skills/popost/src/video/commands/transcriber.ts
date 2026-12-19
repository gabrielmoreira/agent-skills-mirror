/**
 * `popost video transcriber prepare | status | remove`: the local transcriber (speech/local.ts) on this machine.
 * prepare is the only command that downloads anything, and only when the user (or the model driving the CLI, with the
 * user's word) runs it: the runtime from the npm registry, the models from their release page, each checked against
 * its SHA-256 before it is unpacked. A run that stops is run again and goes on where it stopped. Once it has finished,
 * every command that hears speech uses the local transcriber before popost.ai's, at no charge and with no account.
 */
import { printJson } from '../../core/util';
import type { Runtime } from '../../runtime';
import { npmCommand, NPM_INSTALL_TIMEOUT_MS } from '../../update/npm';
import { programsOf } from '../host';
import { localHome, localState, localUnsupported, MODELS, modelsOf, modelUrl, MODELS_URL_ENV, nodeOf, PREPARE, RUNTIME, scriptOf, setOf, STATE_FILE, type LocalSet, type LocalState, type ModelSpec } from '../speech/local';
import { transcriberKind, HEARD_BY } from '../speech/index';
import { lastLines } from '../tool';
import { command, VideoCommandError, type Commands } from './shared';

const MB = 1024 * 1024;
const mb = (bytes: number): number => Math.round(bytes / MB);

/** The directory, or the reason this host has none. */
const homeOf = (rt: Runtime): string => {
  const why = localUnsupported(rt);
  const home = localHome(rt);
  if (why || !home) throw new VideoCommandError('The local transcriber cannot be set up here: ' + (why ?? 'there is no home directory') + '. popost.ai transcribes with a connected account, and POPOST_ASR_CMD names a transcriber of your own.');
  return home;
};

const fileSize = async (rt: Runtime, file: string): Promise<number | undefined> => {
  const stat = await rt.fs.stat(file);
  return stat?.isFile ? stat.size : undefined;
};

/** A model is there when every file it needs is (and not empty). */
const present = async (rt: Runtime, home: string, m: ModelSpec): Promise<boolean> => {
  for (const f of m.needs) if (!((await fileSize(rt, rt.path.join(home, 'models', ...f.split('/')))) ?? 0)) return false;
  return true;
};

/** The version of the runtime installed in the directory, or undefined. */
const runtimeInstalled = (rt: Runtime, home: string): Promise<string | undefined> =>
  rt.fs.readText(rt.path.join(home, 'node_modules', RUNTIME.name, 'package.json')).then((t) => (JSON.parse(t) as { version?: unknown }).version, () => undefined).then((v) => (typeof v === 'string' ? v : undefined));

const say = (rt: Runtime, line: string): void => rt.stderr(line + '\n');

/** Runs a program of the preparation and throws what it said when it fails. `what`: the step, for the message. */
const step = async (rt: Runtime, what: string, argv: readonly string[], o: { cwd?: string; timeoutMs?: number; echo?: boolean } = {}): Promise<void> => {
  const decoder = new TextDecoder();
  const r = await programsOf(rt).run(argv, { onStdout: (chunk) => { if (o.echo) rt.stderr(decoder.decode(chunk, { stream: true })); }, ...(o.cwd ? { cwd: o.cwd } : {}), ...(o.timeoutMs ? { timeoutMs: o.timeoutMs } : {}) }).catch((e: unknown) => {
    const code = (e as { code?: unknown } | null)?.code;
    throw new VideoCommandError(what + ' could not be started' + (code === 'ENOENT' ? ' (' + argv[0] + ' was not found on this machine)' : code === 'ETIMEDOUT' ? ' in time' : '') + ': ' + (e instanceof Error ? e.message : String(e)) + '. Nothing was lost: run ' + PREPARE + ' again.');
  });
  if (r.code !== 0) throw new VideoCommandError(what + ' failed: ' + (lastLines(r.stderr, 3) || 'exit code ' + r.code) + ' | Nothing was lost: run ' + PREPARE + ' again, it goes on where it stopped.');
};

/** The runtime in the directory: installed with npm from the registry, then loaded once to see that this machine runs it. */
const installRuntime = async (rt: Runtime, home: string, node: string): Promise<void> => {
  if ((await runtimeInstalled(rt, home)) !== RUNTIME.version) {
    say(rt, 'Installing the speech runtime ' + RUNTIME.name + ' ' + RUNTIME.version + ' (about 40 MB) ...');
    if (!(await rt.fs.stat(rt.path.join(home, 'package.json')))) await rt.fs.writeFile(rt.path.join(home, 'package.json'), JSON.stringify({ name: 'popost-local-transcriber', private: true }, null, 2) + '\n');
    const npm = await npmCommand(rt, { execPath: node });
    await step(rt, 'Installing the speech runtime', [...npm, 'install', '--prefix', home, '--no-audit', '--no-fund', '--ignore-scripts', '--save-exact', RUNTIME.name + '@' + RUNTIME.version], { cwd: home, timeoutMs: NPM_INSTALL_TIMEOUT_MS });
  }
  const load = 'const r=require("node:module").createRequire(require("node:path").join(process.argv[1],"package.json"))("' + RUNTIME.name + '");process.stdout.write(String(r.version))';
  await step(rt, 'Loading the speech runtime (it has no build for this system, or a system library it needs is missing)', [node, '-e', load, home]);
};

/** One model: downloaded and checked (fetch.cjs), unpacked when it is an archive, the download deleted. */
const fetchModel = async (rt: Runtime, home: string, node: string, m: ModelSpec): Promise<void> => {
  const models = rt.path.join(home, 'models');
  await rt.fs.mkdir(models);
  const target = rt.path.join(models, m.file);
  say(rt, 'Downloading ' + m.title + ' (' + mb(m.bytes) + ' MB) ...');
  await step(rt, 'Downloading ' + m.title, [node, scriptOf(rt, 'fetch'), modelUrl(rt, m), target, m.sha256, String(m.bytes)], { echo: true });
  if (!m.dir) return;
  say(rt, 'Unpacking ' + m.title + ' ...');
  // Unpacked beside its place and moved there whole: a preparation stopped half way (a timeout, a closed terminal)
  // leaves nothing that the next one would take for a model.
  const unpacking = rt.path.join(models, '.unpacking-' + m.dir);
  await rt.fs.rm(unpacking);
  await rt.fs.mkdir(unpacking);
  await step(rt, 'Unpacking ' + m.title + ' with tar', ['tar', '-xjf', target, '-C', unpacking, '--exclude', '*/test_wavs']);
  await rt.fs.rm(rt.path.join(models, m.dir));
  await rt.fs.rename(rt.path.join(unpacking, m.dir), rt.path.join(models, m.dir));
  await rt.fs.rm(unpacking);
  await rt.fs.rm(target);
};

const credit = (m: ModelSpec) => ({ model: m.title, by: m.by, license: m.license, does: m.role === 'text' ? 'writes the text' : m.role === 'clock' ? 'times every character' : 'finds the stretches of speech' });

const prepare = command(
  'set up the local transcriber on this machine (run once; needs the network): after it, speech is heard here with no account and no charge. Downloads the speech runtime and its models, about 1 GB (--light: about 170 MB, one model, weaker on English words and names). Nothing is downloaded by any other command',
  { options: [{ flag: '--light', kind: 'flag', help: 'only the model that times the characters, which then also writes the text: a smaller download and faster, weaker on English words and names' }] },
  async (args, rt) => {
    const home = homeOf(rt);
    const node = nodeOf(rt) as string;
    const before = await localState(rt);
    // A full set is never made lighter by a later --light: remove says that.
    const set: LocalSet = args.flag('light') && !(before && setOf(before) === 'full') ? 'light' : 'full';
    const wanted = modelsOf(set);
    const todo: ModelSpec[] = [];
    for (const m of wanted) if (!(await present(rt, home, m))) todo.push(m);
    await rt.fs.mkdir(home);
    await installRuntime(rt, home, node);
    if (todo.length) say(rt, 'Models to download: ' + todo.map((m) => m.title).join(', ') + ' (' + mb(todo.reduce((n, m) => n + m.bytes, 0)) + ' MB in all), from ' + (rt.env[MODELS_URL_ENV]?.trim() ? 'the address in ' + MODELS_URL_ENV : 'their release page') + '. A download that stops goes on where it stopped.');
    for (const m of todo) {
      await fetchModel(rt, home, node, m);
      if (!(await present(rt, home, m))) throw new VideoCommandError(m.title + ' was unpacked but its files are not all there. Run ' + PREPARE + ' again.');
    }
    const clock = wanted.find((m) => m.role === 'clock')?.dir as string;
    const text = wanted.find((m) => m.role === 'text')?.dir;
    const state: LocalState = { version: 1, runtime: RUNTIME.version, clock, ...(text ? { text } : {}) };
    await rt.fs.writeFile(rt.path.join(home, STATE_FILE), JSON.stringify(state, null, 2) + '\n');
    printJson(rt, {
      ok: true, prepared: set, dir: home, downloaded: todo.map((m) => m.title),
      runtime: { name: RUNTIME.name, version: RUNTIME.version, license: RUNTIME.license },
      models: wanted.map(credit),
      note: 'Speech is now heard on this machine, at no charge: describe, transcript, speech-check and readback use the local transcriber' + (rt.env.POPOST_ASR_CMD?.trim() ? ' once POPOST_ASR_CMD is unset (a transcriber of your own goes first)' : '') + '. popost video transcriber remove deletes it.' + (set === 'light' ? ' This is the light set: ' + PREPARE + ' without --light adds the model that writes English words and names better.' : ''),
    });
  },
);

const status = command(
  'whether the local transcriber is set up on this machine, what it consists of, and which transcriber the commands use now',
  {},
  async (_args, rt) => {
    const why = localUnsupported(rt);
    const home = localHome(rt);
    const state = await localState(rt);
    const kind = await transcriberKind(rt);
    const models = home && !why ? await Promise.all(MODELS.map(async (m) => ({ ...credit(m), present: await present(rt, home, m), megabytes: mb(m.bytes) }))) : [];
    const runtime = home && !why ? await runtimeInstalled(rt, home) : undefined;
    const broken = state && home ? [...(runtime === state.runtime ? [] : ['the speech runtime']), ...modelsOf(setOf(state)).filter((m) => !models.find((x) => x.model === m.title)?.present).map((m) => m.title)] : [];
    printJson(rt, {
      ok: broken.length === 0, prepared: state ? setOf(state) : false, ...(home ? { dir: home } : {}), ...(why ? { unsupported: why } : {}),
      runtime: runtime ? { name: RUNTIME.name, version: runtime, license: RUNTIME.license } : null, models,
      uses: kind ? HEARD_BY[kind] : null,
      ...(broken.length ? { missing: broken, next: PREPARE + ' puts back what is missing' } : state ? {} : why ? {} : { next: PREPARE + ' sets it up (about 1 GB; --light about 170 MB). Without it, popost.ai transcribes with a connected account, and POPOST_ASR_CMD names a transcriber of your own.' }),
    });
    return broken.length ? 2 : 0;
  },
);

const remove = command(
  'delete the local transcriber (its runtime and models) from this machine; the commands then use popost.ai\'s with a connected account again',
  {},
  async (_args, rt) => {
    const home = homeOf(rt);
    const had = (await rt.fs.stat(home)) !== null;
    await rt.fs.rm(home);
    printJson(rt, { ok: true, removed: had, dir: home });
  },
);

export const transcriberCommands: Commands = { prepare, status, remove };
