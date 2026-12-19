/**
 * The automatic update: when a newer patch or minor version is known, a command ends by starting `popost update` as a
 * detached background process, so the next command already runs the new version. It is the same code as the command
 * typed by hand (commands/update.ts, update/perform.ts); this module only decides whether it may start.
 *
 * It starts only when every one of these holds, and otherwise the notice stays the only thing that happens:
 * - the command is not `update`, `install`, a service (`serve`, `present`, `video preview`) or a render/capture;
 * - `POPOST_NO_AUTO_UPDATE` is unset and `popost update --auto off` was not chosen (CI, a host, a build that is not the
 *   published global package and `POPOST_NO_UPDATE_CHECK` already end everything earlier, in update/session.ts);
 * - the process does not run as root (a container, `sudo popost …`): root's files are never replaced unasked, and a
 *   package root installed would no longer be the user's to update; `popost update` typed by hand still works;
 * - not Windows: a running program there keeps its files from being replaced, and this was never tried on Windows;
 * - the newer version is a patch or minor version: a major version is announced, never installed unasked;
 * - the registry does not mark the version as deprecated (`npm deprecate`, the way a bad release is stopped): asked
 *   with the daily check, and once more by the background update directly before it installs;
 * - no attempt was started in the last 24 hours, and none for this same version in the last 7 days;
 * - no other popost process of this installation is running, and no update holds the lock;
 * - the current user may write the global npm directories (no sudo, no prompt).
 */
import { msg } from '../i18n';
import type { Runtime } from '../runtime';
import { VERSION } from '../version';
import { runningPublished } from './check';
import { globalWriteDirs } from './install-kind';
import type { GlobalInstall } from './perform';
import { safeDetail } from './report';
import { offer } from './semver';
import { DAY_MS, lockHolder, othersRunning, readState, since, switchedOn, writeState, type AttemptState, type CheckState, type SettingsState, type UpdatePaths } from './state';

export const NO_AUTO_ENV = 'POPOST_NO_AUTO_UPDATE';
export const RETRY_SAME_VERSION_MS = 7 * DAY_MS;
const LOG_KEPT_BYTES = 256 * 1024;

/** `video` commands that draw or serve for a long time. */
const LONG_VIDEO = new Set(['render', 'preview', 'capture', 'frame']);

/** False for the commands an update never starts after. */
export const autoCommand = (command: string, args: readonly string[]): boolean => {
  if (['update', 'install', 'serve', 'present'].includes(command)) return false;
  return !(command === 'video' && LONG_VIDEO.has(args.find((arg) => !arg.startsWith('-')) ?? ''));
};

/** Why this installation is never updated automatically, whatever the version; null when it may be. */
export const autoBlocker = async (rt: Runtime, paths: UpdatePaths, target: GlobalInstall): Promise<string | null> => {
  if (switchedOn(rt.env[NO_AUTO_ENV])) return msg(`${NO_AUTO_ENV} is set`, `设置了 ${NO_AUTO_ENV}`);
  if ((await readState<SettingsState>(rt, paths.settings))?.auto === false) return msg('turned off with popost update --auto off', '已用 popost update --auto off 关闭');
  if (rt.install?.uid === 0) return msg('popost runs as root here (a container, or sudo), and root\'s installation is only updated by hand: popost update', '这里的 popost 以 root 身份运行（容器或 sudo），root 的安装只手动更新：popost update');
  if (rt.platform === 'win32') return msg('on Windows a running program keeps its files from being replaced, so updates are started by hand', 'Windows 上正在运行的程序会让文件无法替换，所以更新由人手动启动');
  for (const dir of globalWriteDirs(rt, target))
    if (!(await target.install.canWrite(dir))) return msg(`${dir} cannot be written by this user`, `当前用户不能写入 ${dir}`);
  return null;
};

/** The attempt record forbids another one now. */
const attemptedLately = (rt: Runtime, attempt: AttemptState | null, version: string): boolean =>
  attempt !== null && (since(rt, attempt.startedAt) < DAY_MS || (attempt.version === version && since(rt, attempt.startedAt) < RETRY_SAME_VERSION_MS));

/**
 * Starts the background update when it may. Returns `started`, or a short word for the rule that held it back (for
 * tests; nothing is printed either way).
 */
export const startAutoUpdate = async (rt: Runtime, paths: UpdatePaths, target: GlobalInstall, command: string, args: readonly string[]): Promise<string> => {
  if (!autoCommand(command, args)) return 'command';
  const check = await readState<CheckState>(rt, paths.check);
  const latest = check?.latest;
  const offered = offer(VERSION, latest);
  if (!latest || offered === 'none' || runningPublished(check) !== true) return 'nothing-newer';
  if (offered === 'major') return 'major';
  if (check?.deprecated) return 'deprecated';
  if (attemptedLately(rt, await readState<AttemptState>(rt, paths.attempt), latest)) return 'attempted';
  if (await autoBlocker(rt, paths, target)) return 'blocked';
  if ((await othersRunning(rt, paths)).length) return 'busy';
  if (await lockHolder(rt, paths)) return 'locked';
  const processes = rt.processes;
  if (!processes) return 'blocked';
  const attempt: AttemptState = { version: latest, from: VERSION, startedAt: rt.now().toISOString(), status: 'started' };
  if (!(await writeState(rt, paths.attempt, attempt))) return 'blocked'; // no record, no attempt: it could repeat on every command
  try {
    if (((await rt.fs.stat(paths.log))?.size ?? 0) > LOG_KEPT_BYTES) await rt.fs.rm(paths.log);
    await processes.spawnDetached([...processes.selfCommand.slice(0, 2), 'update', '--background', '--to', latest], { cwd: rt.homeDir ?? rt.cwd, logFile: paths.log });
    return 'started';
  } catch (error) {
    await writeState(rt, paths.attempt, { ...attempt, status: 'failed', finishedAt: rt.now().toISOString(), reason: msg(`the update could not be started: ${safeDetail(rt, String(error))}`, `无法启动更新：${safeDetail(rt, String(error))}`) });
    return 'spawn-failed';
  }
};
