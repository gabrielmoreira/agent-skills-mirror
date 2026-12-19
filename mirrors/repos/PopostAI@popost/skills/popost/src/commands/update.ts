/**
 * `popost update [--check] [--dry-run] [--force] [--auto on|off]`: installs the newest published package with npm, then runs the
 * new package's `popost install --existing` so every Skill copy that exists matches (none is created). Only the published package installed globally
 * with npm is updated; a source checkout, a supplied build, a copy inside a project and a host say why they are left
 * alone. `--background --to VERSION` is how the automatic update (update/auto.ts) runs this same command: detached,
 * for one exact version, writing its outcome to the popost home for the next command to report.
 */
import { withArgs, type CommandSpec, type ParsedArgs } from '../args';
import { errorText, fail, printJson } from '../core/util';
import { msg } from '../i18n';
import type { CommandMain, Runtime } from '../runtime';
import { autoBlocker } from '../update/auto';
import { fetchLatestRelease, fetchPublished, registryUrl, runningPublished } from '../update/check';
import { REFRESH_COMMAND, installKind, type InstallKind } from '../update/install-kind';
import { MANUAL_COMMAND, performUpdate, restartHint, skillFailedMessage, updatePlan, type GlobalInstall } from '../update/perform';
import { offer } from '../update/semver';
import { lockHolder, othersRunning, ownsLock, readState, releaseLock, takeLock, updatePaths, writeState, type AttemptState, type CheckState, type RunningState, type SettingsState, type UpdatePaths } from '../update/state';
import { VERSION } from '../version';

const OUTPUT = `output: {"ok": true, "previous", "version", "updated": true|false, "checked": "integrity+signature|integrity" (how the package was checked against the registry before it was installed), "install": what popost install --existing reported ({"installed": [{"agent", "skillDir", "status"}], "note" when no Skill copy was found}), "next"}
--check: {"ok": true, "current", "latest", "updateAvailable", "major" (a new major version), "deprecated" (the registry marks it as deprecated: never installed automatically), "install": "global|managed|source|pinned|local|host", "canUpdate", "reason" (why not), "auto": {"enabled", "reason" (why not)}}
--auto on|off: {"ok": true, "auto": "on|off"}
--dry-run: {"ok": true, "dryRun": true, "current", "latest", "wouldRun": [{"step", "command" or "file" or "from"/"to"}]}
failure: {"ok": false, "error", "manual": the commands to run by hand, "running": [{"pid", "command"}] when another popost process of this installation holds it back} exit 1; the installed copy is unchanged unless "version" says otherwise`;

const description = (): string =>
  msg(
    `Update popost: install the newest published package with npm: the package is downloaded into a staging directory beside this copy, checked against the registry (the sha512 integrity of the downloaded file, and the registry's signature; a registry of your own without a key list is checked by integrity only), installed there, and then put in this copy's place, so an update or a check that fails leaves this copy as it is, then run the new package's popost install --existing, so the command line and the Skill copies that exist are the same version: the copies in the supported agents' directories and in the directories an earlier popost install --dir recorded are refreshed, none is created, and with no copy anywhere only the command line is updated and the output says so. Projects, sign-in and settings are kept. It refuses while another popost process of this installation is running (an open editor or Studio, a render) and names it: close that process, or pass --force. --check only compares this version with the published one and changes nothing; --dry-run shows the commands that would run. A standard installation also updates itself: when a command learns of a newer patch or minor version it starts this update in the background as it ends, and the next command says "popost was updated to X"; a new major version is only announced. --auto off turns that off for this user (--auto on turns it back on); the environment variable POPOST_NO_AUTO_UPDATE=1 does the same for one environment, and POPOST_NO_UPDATE_CHECK=1 also stops the question to the npm registry (asked once a day; after a failed request again an hour later). The background update is never started for a version the registry marks as deprecated, when popost runs as root, or on Windows; those are announced only. Only the published package in npm's own global directory is updated: a source checkout, a supplied or pre-release build, a copy inside a project or the npx cache, a copy installed with pnpm, Yarn, Bun or Volta (the output names that manager's command), and popost inside a host are left alone, and the output says why.

${OUTPUT}`,
    `更新 popost：用 npm 安装最新发布的包：先下载到当前这份旁边的暂存目录，对照 registry 校验（下载文件的 sha512 校验值和 registry 签名；自己配置的、没有公钥列表的 registry 只校验校验值），在暂存目录装好，再替换当前这份，所以更新或校验失败时当前这份保持原样，再运行新包的 popost install --existing，让命令行和已有的 Skill 副本是同一个版本：受支持 Agent 目录里已有的副本和此前 popost install --dir 记录过的目录会被刷新，不新建副本；任何地方都没有副本时只更新命令行，并在输出里说明。工程、登录和设置都保留。这份安装还有其他 popost 进程在运行（打开着的编辑器、Studio 或渲染）时拒绝更新并指出是哪个：先关闭它，或加 --force。--check 只比较当前版本和已发布版本，不做任何改动；--dry-run 显示将要运行的命令。标准安装还会自动更新：某条命令得知有新的补丁或次版本时，会在结束时于后台启动这个更新，下一条命令会说明“popost 已更新到 X”；新的主版本只提示，不自动安装。--auto off 为当前用户关闭自动更新（--auto on 重新打开）；环境变量 POPOST_NO_AUTO_UPDATE=1 对单个环境起同样作用，POPOST_NO_UPDATE_CHECK=1 还会停止对 npm registry 的询问（每天一次；请求失败后一小时再试）。registry 标记为已弃用的版本、以 root 身份运行时、以及在 Windows 上，都不会后台更新，只提示。只更新 npm 自己全局目录里的发布版：源码目录、随附的固定版本或预发布版本、工程内或 npx 缓存里的副本、用 pnpm、Yarn、Bun 或 Volta 安装的副本（输出里给出对应的命令）、宿主里的 popost 都不动，并在输出里说明原因。

${OUTPUT}`,
  );

const spec = (): CommandSpec => ({
  prog: 'popost update',
  description: description(),
  options: [
    { flag: '--check', kind: 'flag', help: msg('compare this version with the published one; change nothing', '只比较当前版本和已发布版本，不做改动') },
    { flag: '--dry-run', kind: 'flag', help: msg('show the commands that would run; change nothing', '只显示将要运行的命令，不做改动') },
    { flag: '--force', kind: 'flag', help: msg('update although another popost process of this installation is running (an editor, Studio or render)', '即使这份安装还有其他 popost 进程在运行（编辑器、Studio 或渲染）也更新') },
    { flag: '--auto', choices: ['on', 'off'], help: msg('turn the automatic update on or off for this user, and do nothing else', '为当前用户打开或关闭自动更新，不做其他事') },
    { flag: '--background', kind: 'flag', help: msg('internal: the automatic update runs the command this way', '内部使用：自动更新以这种方式运行本命令') },
    { flag: '--to', metavar: 'VERSION', help: msg('internal, with --background: the exact version to install', '内部使用，配合 --background：要安装的确切版本') },
  ],
});

/** The published version, or the reason it could not be learnt. */
const latestNow = async (rt: Runtime): Promise<{ latest?: string; deprecated?: boolean; error?: string }> => {
  try {
    const { version, deprecated } = await fetchLatestRelease(rt);
    return { latest: version, deprecated };
  } catch (error) {
    return { error: msg(`the npm registry (${await registryUrl(rt)}) could not be asked: ${errorText(error)}`, `无法询问 npm registry（${await registryUrl(rt)}）：${errorText(error)}`) };
  }
};

/**
 * A global copy whose version the registry does not have is a build someone installed from a file: left alone. Asked
 * once and remembered by the check; when the registry cannot be asked, the answer is "published" and npm decides.
 */
const unpublished = async (rt: Runtime, paths: UpdatePaths | undefined): Promise<boolean> => {
  const known = paths ? runningPublished(await readState<CheckState>(rt, paths.check)) : undefined;
  if (known !== undefined) return !known;
  try {
    return !(await fetchPublished(rt, VERSION));
  } catch {
    return false;
  }
};

const unpublishedReason = (): string =>
  msg(
    `popost ${VERSION} is not a version on the npm registry: this is a build installed from a file, and it is not replaced by a registry release`,
    `npm registry 上没有 popost ${VERSION}：这是从文件安装的构建，不用 npm 上的发布版替换`,
  );

/** The global installation that may be updated, or why this one is left alone. */
const updatable = async (rt: Runtime, paths: UpdatePaths | undefined): Promise<{ target?: GlobalInstall; kind: InstallKind['kind']; reason?: string; command?: string }> => {
  const found = await installKind(rt);
  if (found.kind === 'managed') return { kind: found.kind, reason: found.reason, command: found.command };
  if (found.kind !== 'global') return { kind: found.kind, reason: found.reason };
  if (await unpublished(rt, paths)) return { kind: 'pinned', reason: unpublishedReason() };
  return { kind: 'global', target: found };
};

const check = async (rt: Runtime, paths: UpdatePaths | undefined): Promise<number> => {
  const { latest, deprecated, error } = await latestNow(rt);
  if (!latest) return fail(rt, error ?? '', 1, { current: VERSION });
  const { kind, reason, target, command } = await updatable(rt, paths);
  const offered = offer(VERSION, latest);
  printJson(rt, {
    ok: true,
    current: VERSION,
    latest,
    updateAvailable: offered !== 'none',
    ...(offered === 'major' ? { major: true } : {}),
    ...(deprecated ? { deprecated: true } : {}),
    install: kind,
    canUpdate: kind === 'global',
    ...(reason ? { reason } : {}),
    ...(offered !== 'none' && kind === 'global' ? { command: 'popost update' } : {}),
    ...(offered !== 'none' && command ? { command } : {}),
    auto: await autoState(rt, paths, target, reason),
  }, true);
  return 0;
};

/** Whether this installation updates itself, and why not. */
const autoState = async (rt: Runtime, paths: UpdatePaths | undefined, target: GlobalInstall | undefined, reason: string | undefined): Promise<{ enabled: boolean; reason?: string }> => {
  const blocker = target && paths ? await autoBlocker(rt, paths, target) : (reason ?? '');
  return blocker === null ? { enabled: true } : { enabled: false, reason: blocker };
};

const setAuto = async (rt: Runtime, paths: UpdatePaths | undefined, value: string): Promise<number> => {
  const on = value === 'on';
  const saved = paths !== undefined && (await writeState(rt, paths.settings, { ...((await readState<SettingsState>(rt, paths.settings)) ?? {}), auto: on }));
  if (!saved) return fail(rt, msg('the setting could not be saved: there is no writable popost home here', '设置无法保存：这里没有可写的 popost 主目录'), 1);
  printJson(rt, {
    ok: true,
    auto: value,
    note: on
      ? msg('popost updates itself to new patch and minor versions (a standard global npm installation only).', 'popost 会自动更新到新的补丁和次版本（仅限标准的 npm 全局安装）。')
      : msg('popost no longer updates itself; a newer version is still announced, and popost update installs it.', 'popost 不再自动更新；有新版本时仍会提示，用 popost update 安装。'),
  }, true);
  return 0;
};

/**
 * The automatic update: one exact version, the outcome written for the next command to report. What it prints goes to
 * the log in the popost home. It installs only a newer patch or minor version than the one that is running.
 */
const background = async (rt: Runtime, paths: UpdatePaths | undefined, version: string): Promise<number> => {
  if (!paths) return 1;
  // `quiet`: nothing to tell the user (the version was deprecated meanwhile: it stays announced, like any deprecated one).
  const finish = async (status: AttemptState['status'], reason?: string, checked?: string, quiet = false): Promise<number> => {
    const started = await readState<AttemptState>(rt, paths.attempt);
    const base = started?.version === version ? started : { version, from: VERSION, startedAt: rt.now().toISOString() };
    await writeState(rt, paths.attempt, { ...base, status, finishedAt: rt.now().toISOString(), ...(reason ? { reason } : {}), reported: quiet });
    printJson(rt, { ok: status === 'ok', at: rt.now().toISOString(), from: VERSION, to: version, status, ...(checked ? { checked } : {}), ...(reason ? { reason } : {}) });
    return status === 'ok' ? 0 : 1;
  };
  if (offer(VERSION, version) !== 'compatible') return finish('failed', msg(`${version} is not a newer patch or minor version of ${VERSION}`, `${version} 不是 ${VERSION} 之后的补丁或次版本`));
  const { target, reason } = await updatable(rt, paths);
  if (!target) return finish('failed', reason ?? '');
  if (!(await takeLock(rt, paths))) {
    // Another update is at work: a background one writes the outcome itself, popost update typed by hand tells its user
    // directly. This attempt is closed without news, so it does not stay "started" and is not reported as unfinished.
    const started = await readState<AttemptState>(rt, paths.attempt);
    if (started?.version === version && started.status === 'started')
      await writeState(rt, paths.attempt, { ...started, status: 'failed', finishedAt: rt.now().toISOString(), reason: msg('another popost update was running', '另一个 popost 更新正在进行'), reported: true });
    printJson(rt, { ok: false, at: rt.now().toISOString(), from: VERSION, to: version, status: 'skipped', reason: 'another popost update holds the lock' });
    return 0;
  }
  try {
    // The command that started this saw no other popost process; one that started while npm was downloading counts too.
    const holdSwap = async (): Promise<string | null> => {
      if (!(await ownsLock(rt, paths))) return lostLock();
      const others = await othersRunning(rt, paths);
      return others.length
        ? msg(`another popost command (${others[0]!.command}) started while the update was downloading, and a running command is never replaced`, `下载更新期间启动了另一条 popost 命令（${others[0]!.command}），正在运行的命令不会被替换`)
        : null;
    };
    const outcome = await performUpdate(rt, target, version, { background: true, holdSwap });
    if (outcome.status === 'failed') return await finish('failed', outcome.reason, undefined, outcome.deprecated === true);
    return await finish(outcome.status, outcome.status === 'ok' ? undefined : outcome.reason, outcome.checked);
  } finally {
    await releaseLock(rt, paths);
  }
};

/**
 * Another popost process of this installation that is running: an editor or Studio service, a render. Replacing the
 * package under it would leave it with half the old files, so neither update does it; `popost update --force` may.
 */
const busy = async (rt: Runtime, paths: UpdatePaths): Promise<RunningState[]> => othersRunning(rt, paths);

const busyMessage = (others: readonly RunningState[]): string => {
  const first = others[0]!;
  return msg(
    `another popost process of this installation is running (popost ${first.command}, process ${first.pid}${others.length > 1 ? `, and ${others.length - 1} more` : ''}): an open editor or Studio, or a render, would lose the files it has not loaded yet. Close it and run popost update again, or pass --force to update anyway`,
    `这份安装还有其他 popost 进程在运行（popost ${first.command}，进程 ${first.pid}${others.length > 1 ? `，另有 ${others.length - 1} 个` : ''}）：打开着的编辑器、Studio 或渲染会丢失尚未加载的文件。请先关闭它再运行 popost update，或加 --force 强制更新`,
  );
};

const lostLock = (): string => msg('another popost update took over while this one was downloading', '下载期间另一个 popost 更新接手了');

const refuse = (rt: Runtime, kind: string, reason: string): number =>
  fail(rt, msg(`popost update does not change this installation: ${reason}`, `popost update 不改动这份安装：${reason}`), 1, { current: VERSION, install: kind });

const run = async (rt: Runtime, args: ParsedArgs): Promise<number> => {
  const paths = updatePaths(rt);
  const to = args.string('to');
  if (args.flag('background') !== (to !== undefined)) return fail(rt, msg('--background and --to VERSION are used together, by the automatic update', '--background 和 --to VERSION 要一起使用，由自动更新调用'));
  const auto = args.string('auto');
  if (auto !== undefined) return setAuto(rt, paths, auto);
  if (to !== undefined) return background(rt, paths, to);
  if (args.flag('check')) return check(rt, paths);
  const { target, kind, reason } = await updatable(rt, paths);
  if (!target || !paths) return refuse(rt, kind, reason ?? '');
  const { latest } = await latestNow(rt);
  if (args.flag('dry-run')) {
    const plan = await updatePlan(rt, target, 'latest');
    const shown = latest ?? '<version>';
    printJson(rt, {
      ok: true,
      dryRun: true,
      current: VERSION,
      ...(latest ? { latest, updateAvailable: offer(VERSION, latest) !== 'none' } : {}),
      wouldRun: [
        { step: 'read the registry entry: version, integrity, signature', command: plan.view },
        { step: 'download the package file into a staging directory', command: plan.pack(shown) },
        { step: 'check the file against the registry integrity and signature', file: plan.tarball(shown) },
        { step: 'install the checked file into the staging directory', command: plan.npm(shown) },
        { step: 'check that the new command line starts', command: plan.verify },
        { step: 'swap', from: plan.staged, to: target.root },
        { step: 'refresh the Skill copies that exist with the new package', command: plan.install },
      ],
    }, true);
    return 0;
  }
  const force = args.flag('force');
  const running = force ? [] : await busy(rt, paths);
  if (running.length) return fail(rt, msg(`popost was not updated: ${busyMessage(running)}`, `popost 没有更新：${busyMessage(running)}`), 1, { current: VERSION, running: running.map(({ pid, command }) => ({ pid, command })) });
  if (!(await takeLock(rt, paths))) {
    const holder = await lockHolder(rt, paths);
    return fail(rt, msg(`another popost update is running${holder ? ` (process ${holder.pid})` : ''}; try again when it has finished`, `另一个 popost 更新正在进行${holder ? `（进程 ${holder.pid}）` : ''}；等它结束后再试`), 1, { current: VERSION });
  }
  try {
    // The registry says this is the newest: npm has nothing to do, the Skill copies are still made to match.
    // One that started while npm was downloading counts too, as it does for the background update.
    const holdSwap = async (): Promise<string | null> => {
      if (!(await ownsLock(rt, paths))) return lostLock();
      const others = force ? [] : await busy(rt, paths);
      return others.length ? busyMessage(others) : null;
    };
    const outcome = await performUpdate(rt, target, 'latest', { skipNpm: latest !== undefined && offer(VERSION, latest) === 'none', holdSwap });
    if (outcome.status === 'failed')
      return fail(rt, msg(`popost was not updated: ${outcome.reason}`, `popost 没有更新：${outcome.reason}`), 1, { current: VERSION, manual: MANUAL_COMMAND });
    if (outcome.status === 'skill-failed')
      return fail(rt, skillFailedMessage(outcome.version, outcome.reason), 1, { previous: VERSION, version: outcome.version, updated: outcome.version !== VERSION, ...(outcome.install ? { install: outcome.install } : {}), manual: REFRESH_COMMAND });
    printJson(rt, { ok: true, previous: VERSION, version: outcome.version, updated: outcome.version !== VERSION, ...(outcome.checked ? { checked: outcome.checked } : {}), install: outcome.install, next: restartHint() }, true);
    return 0;
  } finally {
    await releaseLock(rt, paths);
  }
};

export const main: CommandMain = (argv, rt) => withArgs(argv, spec(), rt, (args) => run(rt, args));
