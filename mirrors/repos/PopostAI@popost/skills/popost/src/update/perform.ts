/**
 * The update itself, for `popost update` and for the automatic update, which runs the same command in the background.
 * The installation that is in use is never half replaced:
 *
 * 1. The registry's entry for the version is read with npm (`npm view popost@<latest or version>`), and the package is
 *    downloaded as one file into a staging directory beside the installed one (`npm pack popost@<version>`), with the
 *    npm of the running Node when it is there (npm's own script, started with this Node), else the `npm` on PATH. The
 *    file's sha512 must be the registry's `dist.integrity`, and the registry's signature over it must be valid
 *    (update/verify.ts). The automatic update also stops here for a version the registry marks as deprecated.
 * 2. npm installs that file and its dependencies into the staging directory:
 *    `npm install -g --prefix <global node_modules>/.popost-update-<id> <the file>`. A download that fails, a check
 *    that fails, a registry that is down, a full disk or an npm that runs longer than ten minutes ends here, with the
 *    installation untouched. Then the staged package is checked: it is `popost` in that version, and its command line
 *    starts under this Node (`--version`).
 * 3. The swap: the installed directory is renamed aside and the staged one renamed into its place (two renames in one
 *    directory, one directly after the other; the first is undone when the second fails). The `popost` link npm made in
 *    `bin` points at the same path and stays as it is. A command that is running keeps the code it loaded; a command
 *    that starts sees the old package or the new one, never a partial one. Node has no single call that exchanges two
 *    directories, so for the instant between the two renames the package is missing: a command that is loading its
 *    modules in exactly that instant fails to start and works when run again.
 * 4. `<node> <package>/dist/cli.js install --existing`: the NEW package's `install`, started as a new process (the code
 *    in this process is the old version). It refreshes exactly the Skill copies that exist (the known agents'
 *    directories that hold one, and the directories earlier installs recorded) and creates none: an update never puts
 *    the Skill where the user did not. With no copy anywhere only the command line is updated, and the report says so.
 *
 * The command line is replaced first and the Skill copies second. When step 4 fails, the new command line stays (it is
 * complete and works with the older Skill text, which is at most one release behind) and the result says to run
 * `popost install --existing`. The package name and the registry are never taken from a registry answer: the name is
 * fixed and npm uses the registry it is configured for.
 */
import { errorText } from '../core/util';
import { msg } from '../i18n';
import type { ProgramResult, Runtime } from '../runtime';
import { VERSION } from '../version';
import { PACKAGE_NAME, REFRESH_COMMAND, type InstallKind } from './install-kind';
import { NPM_INSTALL_TIMEOUT_MS, NPM_QUERY_TIMEOUT_MS, npmCommand } from './npm';
import { safeDetail, safeText } from './report';
import { compareVersions, parseVersion } from './semver';
import { checkSignature, fileIntegrity, npmRegistry, readRelease } from './verify';

export type GlobalInstall = Extract<InstallKind, { kind: 'global' }>;

export const MANUAL_COMMAND = `npm install -g ${PACKAGE_NAME}@latest && ${REFRESH_COMMAND}`;

const STAGING = '.popost-update-';
const ASIDE = '.popost-old-';

export interface UpdatePlan {
  /** Where the package is downloaded, checked and installed before the swap. */
  readonly staging: string;
  /** The package inside the staging directory. */
  readonly staged: string;
  /** The directory the package file is downloaded into. */
  readonly packDir: string;
  /** How npm is started; the registry is asked with it too. */
  readonly npmBase: string[];
  /** `npm view`: the registry's entry for the version (its number, integrity, signatures, deprecation). */
  readonly view: string[];
  /** `npm pack`: the exact version as one file in `packDir`. */
  readonly pack: (version: string) => string[];
  /** The downloaded file, whose hash must be the registry's. */
  readonly tarball: (version: string) => string;
  /** `npm install` of that file into the staging directory. */
  readonly npm: (version: string) => string[];
  /** The new command line's `--version`, run from the staging directory before the swap. */
  readonly verify: string[];
  /** The new package's `popost install --existing`, run after the swap. */
  readonly install: string[];
}

const QUIET = ['--no-fund', '--no-audit', '--loglevel=error'];

/** `spec` is `latest` or an exact version that was read as plain semver; nothing else is ever put on the command line. */
export const updatePlan = async (rt: Runtime, target: GlobalInstall, spec: string): Promise<UpdatePlan> => {
  const wanted = spec === 'latest' || parseVersion(spec) ? spec : 'latest';
  const node = target.install.execPath;
  const staging = rt.path.join(rt.path.dirname(target.root), `${STAGING}${rt.randomUUID().slice(0, 8)}`);
  const staged = rt.platform === 'win32' ? rt.path.join(staging, 'node_modules', PACKAGE_NAME) : rt.path.join(staging, 'lib', 'node_modules', PACKAGE_NAME);
  const packDir = rt.path.join(staging, 'pack');
  const npmBase = await npmCommand(rt, target.install);
  const tarball = (version: string): string => rt.path.join(packDir, `${PACKAGE_NAME}-${version}.tgz`);
  return {
    staging,
    staged,
    packDir,
    npmBase,
    view: [...npmBase, 'view', `${PACKAGE_NAME}@${wanted}`, 'name', 'version', 'deprecated', 'dist', '--json', '--loglevel=error'],
    pack: (version) => [...npmBase, 'pack', `${PACKAGE_NAME}@${version}`, '--pack-destination', packDir, '--json', '--loglevel=error'],
    tarball,
    npm: (version) => [...npmBase, 'install', '-g', '--prefix', staging, tarball(version), ...QUIET],
    verify: [node, rt.path.join(staged, 'dist', 'cli.js'), '--version'],
    install: [node, rt.path.join(target.root, 'dist', 'cli.js'), 'install', '--existing'],
  };
};

/** How the package was checked before it replaced the installation (update/verify.ts). */
export type Checked = 'integrity+signature' | 'integrity';

export type UpdateOutcome =
  /** `version` is what is installed now: the running version when the registry had nothing newer. */
  | { readonly status: 'ok'; readonly version: string; readonly install: Record<string, unknown>; readonly checked?: Checked }
  /** The command line is new; the Skill copies are not. */
  | { readonly status: 'skill-failed'; readonly version: string; readonly reason: string; readonly install?: Record<string, unknown>; readonly checked?: Checked }
  /** `deprecated`: the automatic update stood down for a version the registry marks as deprecated; nothing went wrong. */
  | { readonly status: 'failed'; readonly reason: string; readonly deprecated?: boolean };

const npmFailure = (rt: Runtime, code: number, stderr: string): string => {
  const detail = safeDetail(rt, stderr);
  const denied = /\b(EACCES|EPERM|EROFS)\b/.test(stderr);
  const why = /\bEINTEGRITY\b/.test(stderr)
    ? msg('npm refused the download: it does not match the registry\'s integrity (EINTEGRITY), and nothing was installed', 'npm 拒绝了下载内容：它与 registry 的校验值不符（EINTEGRITY），没有安装任何东西')
    : denied
      ? msg('the global npm directory cannot be written by this user', '当前用户不能写入 npm 全局目录')
      : msg(`npm ended with code ${code}`, `npm 以退出码 ${code} 结束`);
  return `${why}${detail ? `: ${detail}` : ''}`;
};

/** The version of the popost package in `root`; null when it is not one. */
const packageVersion = async (rt: Runtime, root: string): Promise<string | null> => {
  try {
    const data = JSON.parse(await rt.fs.readText(rt.path.join(root, 'package.json'))) as { name?: unknown; version?: unknown };
    return data.name === PACKAGE_NAME && parseVersion(data.version) ? (data.version as string) : null;
  } catch {
    return null;
  }
};

/** Leftovers of an update that was interrupted (only one update runs at a time, so none of them is in use). */
const clearLeftovers = async (rt: Runtime, modules: string): Promise<void> => {
  try {
    for (const name of await rt.fs.readdir(modules))
      if (name.startsWith(STAGING) || name.startsWith(ASIDE)) await rt.fs.rm(rt.path.join(modules, name)).catch(() => undefined);
  } catch {
    // nothing to clear
  }
};

/** A program of the update, with its time limit. A failure to start or a program that ran too long is the reason. */
const runStep = async (rt: Runtime, argv: readonly string[], cwd: string, timeoutMs: number): Promise<ProgramResult | { reason: string }> => {
  try {
    return await rt.programs!.run(argv, { cwd, timeoutMs });
  } catch (error) {
    const code = (error as { code?: unknown })?.code;
    if (code === 'ENOENT') return { reason: msg('npm was not found for this Node', '没有找到这个 Node 对应的 npm') };
    if (code === 'ETIMEDOUT') return { reason: msg(`npm did not finish within ${Math.round(timeoutMs / 60_000)} minutes and was stopped`, `npm 在 ${Math.round(timeoutMs / 60_000)} 分钟内没有结束，已被终止`) };
    return { reason: errorText(error) };
  }
};

interface Staged {
  readonly version: string;
  readonly checked?: Checked;
}

/**
 * Steps 1 to 3: the registry's entry, the package file with the registry's hash and signature, and the package
 * installed from that file, complete and starting, in the staging directory. Returns its version, or why not; a
 * version that is not newer than the running one is returned without anything downloaded.
 */
const stage = async (rt: Runtime, plan: UpdatePlan, spec: string, cwd: string, background: boolean): Promise<Staged | { reason: string; deprecated?: boolean }> => {
  const viewed = await runStep(rt, plan.view, cwd, NPM_QUERY_TIMEOUT_MS);
  if ('reason' in viewed) return viewed;
  if (viewed.code !== 0) return { reason: npmFailure(rt, viewed.code, viewed.stderr) };
  const release = readRelease(viewed.stdout);
  if (!release || (spec !== 'latest' && release.version !== spec))
    return { reason: msg(`the registry has no entry for popost${spec === 'latest' ? '' : ` ${spec}`} that can be read`, `registry 上没有可读取的 popost${spec === 'latest' ? '' : ` ${spec}`} 条目`) };
  const { version } = release;
  if (compareVersions(parseVersion(version)!, parseVersion(VERSION)!) <= 0) return { version };
  if (background && release.deprecated)
    return { deprecated: true, reason: msg(`the registry marks popost ${version} as deprecated, and a deprecated version is never installed automatically`, `registry 把 popost ${version} 标记为已弃用，已弃用的版本不会自动安装`) };
  if (!release.integrity)
    return { reason: msg(`the registry names no sha512 integrity for popost ${version}, so the download cannot be checked`, `registry 没有给出 popost ${version} 的 sha512 校验值，无法校验下载内容`) };
  await rt.fs.mkdir(plan.packDir);
  const packed = await runStep(rt, plan.pack(version), cwd, NPM_INSTALL_TIMEOUT_MS);
  if ('reason' in packed) return packed;
  if (packed.code !== 0) return { reason: npmFailure(rt, packed.code, packed.stderr) };
  const tarball = plan.tarball(version);
  let found: string;
  try {
    found = await fileIntegrity(rt, tarball);
  } catch {
    return { reason: msg(`npm finished, but the package file ${rt.path.basename(tarball)} is not there`, `npm 已结束，但没有得到包文件 ${rt.path.basename(tarball)}`) };
  }
  if (found !== release.integrity)
    return { reason: msg(`the downloaded popost ${version} does not match the registry's integrity (expected ${release.integrity.slice(0, 23)}…, got ${found.slice(0, 23)}…); nothing was installed`, `下载到的 popost ${version} 与 registry 的校验值不符（应为 ${release.integrity.slice(0, 23)}…，实际 ${found.slice(0, 23)}…）；没有安装任何东西`) };
  const signature = await checkSignature(rt, await npmRegistry(rt, plan.npmBase, cwd), release);
  if (!signature.ok) return { reason: signature.reason };
  const installed = await runStep(rt, plan.npm(version), cwd, NPM_INSTALL_TIMEOUT_MS);
  if ('reason' in installed) return installed;
  if (installed.code !== 0) return { reason: npmFailure(rt, installed.code, installed.stderr) };
  if ((await packageVersion(rt, plan.staged)) !== version)
    return { reason: msg(`npm finished, but what it installed is not popost ${version}`, `npm 已结束，但装下来的不是 popost ${version}`) };
  const started = await runStep(rt, plan.verify, cwd, NPM_QUERY_TIMEOUT_MS);
  if ('reason' in started) return started;
  const said = new TextDecoder().decode(started.stdout).trim();
  if (started.code !== 0 || said !== version)
    return { reason: msg(`popost ${version} does not start with this Node: ${safeDetail(rt, started.stderr) || said || `exit code ${started.code}`}`, `popost ${version} 在当前 Node 下无法启动：${safeDetail(rt, started.stderr) || said || `退出码 ${started.code}`}`) };
  return { version, checked: signature.checked };
};

/** Step 3. Throws when the installed directory could not be replaced; the error says whether it is the old one again. */
const swap = async (rt: Runtime, plan: UpdatePlan, target: GlobalInstall): Promise<void> => {
  const root = target.root;
  const aside = rt.path.join(rt.path.dirname(root), `${ASIDE}${rt.path.basename(plan.staging).slice(STAGING.length)}`);
  try {
    await target.install.replaceDir(plan.staged, root, aside);
  } catch (error) {
    if ((error as { restored?: unknown })?.restored === false)
      throw new Error(msg(`${errorText(error)}; the installed package is now at ${aside}: move it back to ${root}, or run ${MANUAL_COMMAND}`, `${errorText(error)}；原来的包现在在 ${aside}：请把它移回 ${root}，或运行 ${MANUAL_COMMAND}`));
    throw new Error(msg(`${errorText(error)}; it is unchanged`, `${errorText(error)}；它没有被改动`));
  }
  await rt.fs.rm(aside).catch(() => undefined); // a leftover is cleared by the next update
};

/** Step 4: the new package's `popost install --existing`, and what it reported (without its long how-to-use text). */
const refreshSkill = async (rt: Runtime, argv: readonly string[], cwd: string): Promise<{ ok: boolean; report?: Record<string, unknown>; reason?: string }> => {
  try {
    const result = await rt.programs!.run(argv, { cwd, timeoutMs: NPM_INSTALL_TIMEOUT_MS });
    let report: Record<string, unknown> | undefined;
    try {
      const { next: _next, skipped, ...rest } = JSON.parse(new TextDecoder().decode(result.stdout)) as Record<string, unknown>;
      // The agents that are not on this machine, by id: their reasons are long and the same every time.
      report = { ...rest, ...(Array.isArray(skipped) ? { skipped: skipped.map((entry: { agent?: unknown }) => entry?.agent) } : {}) };
    } catch {
      report = undefined;
    }
    if (result.code === 0 && report?.ok === true) return { ok: true, report };
    return { ok: false, ...(report ? { report } : {}), reason: typeof report?.error === 'string' ? report.error : safeDetail(rt, result.stderr) || msg(`popost install ended with code ${result.code}`, `popost install 以退出码 ${result.code} 结束`) };
  } catch (error) {
    return { ok: false, reason: errorText(error) };
  }
};

export interface UpdateOptions {
  readonly skipNpm?: boolean;
  /** The automatic update: a deprecated version is not installed. */
  readonly background?: boolean;
  readonly holdSwap?: () => Promise<string | null>;
}

/**
 * Runs the steps. `skipNpm`: the registry said the running version is the newest, so only the Skill copies are
 * refreshed. A registry whose `latest` is not newer than the running version changes nothing either. `holdSwap` is
 * asked directly before the swap and returns the reason the installed copy must stay as it is, or null.
 */
const runUpdate = async (
  rt: Runtime,
  target: GlobalInstall,
  spec: string,
  options: UpdateOptions,
): Promise<UpdateOutcome> => {
  const plan = await updatePlan(rt, target, spec);
  const cwd = rt.homeDir ?? rt.cwd; // never inside the package directory, which is replaced
  let version = VERSION;
  let checked: Checked | undefined;
  if (!options.skipNpm) {
    await clearLeftovers(rt, rt.path.dirname(target.root));
    try {
      const staged = await stage(rt, plan, spec, cwd, options.background === true);
      if ('reason' in staged) return { status: 'failed', reason: staged.reason, ...(staged.deprecated ? { deprecated: true } : {}) };
      if (staged.version !== VERSION && compareVersions(parseVersion(staged.version)!, parseVersion(VERSION)!) > 0) {
        // npm took its time: what was true when the update started (no other popost process) is asked again now.
        const held = await options.holdSwap?.();
        if (held) return { status: 'failed', reason: held };
        try {
          await swap(rt, plan, target);
        } catch (error) {
          return { status: 'failed', reason: msg(`${target.root} could not be replaced: ${errorText(error)}`, `无法替换 ${target.root}：${errorText(error)}`) };
        }
        version = staged.version;
        checked = staged.checked;
      }
    } finally {
      await rt.fs.rm(plan.staging).catch(() => undefined);
    }
  }
  const skill = await refreshSkill(rt, plan.install, cwd);
  const how = checked ? { checked } : {};
  if (!skill.ok) return { status: 'skill-failed', version, reason: skill.reason ?? '', ...(skill.report ? { install: skill.report } : {}), ...how };
  return { status: 'ok', version, install: skill.report ?? {}, ...how };
};

/** The update, with every reason it gives made safe to show: no credentials, no name of the home directory. */
export const performUpdate = async (rt: Runtime, target: GlobalInstall, spec: string, options: UpdateOptions = {}): Promise<UpdateOutcome> => {
  const outcome = await runUpdate(rt, target, spec, options);
  return outcome.status === 'ok' ? outcome : { ...outcome, reason: safeText(rt, outcome.reason) };
};

export const restartHint = (): string =>
  msg('Restart the agent or start a new chat if it does not see the new Skill.', '如果 Agent 没有读到新的 Skill，请重启 Agent 或开一个新对话。');

export const skillFailedMessage = (version: string, reason: string): string =>
  msg(
    `popost ${version} is installed (this run was ${VERSION}), but the agents' Skill copies could not be refreshed: ${reason}; run: ${REFRESH_COMMAND}`,
    `popost ${version} 已安装（本次运行的是 ${VERSION}），但各 Agent 的 Skill 副本没有更新成功：${reason}；请运行：${REFRESH_COMMAND}`,
  );
