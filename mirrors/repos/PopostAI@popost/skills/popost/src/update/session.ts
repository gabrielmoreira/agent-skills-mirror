/**
 * What every command does about updates, around its own work (main.ts): before it runs, tell what is already known
 * (a newer version exists; an automatic update happened or failed); while it runs, ask the registry in the background
 * when the last answer is a day old (or the last failed request an hour old); when it ends, give that request a moment and drop it, then start the automatic
 * update when one is due and allowed (update/auto.ts). A command never waits for the registry or for an update, so
 * what one command learns or starts is told by the next.
 *
 * The news is one line on stderr and an `update` field in the JSON object the command prints: a newer version at most
 * once a day for one version, the outcome of an automatic update once. While it runs, each command also keeps a small
 * file in the popost home (`update/running/`), so an update never starts under another running popost process.
 * Nothing else happens in a host (the web workbench), without a popost home, in CI, with
 * `POPOST_NO_UPDATE_CHECK=1`, or for any installation other than the published package installed globally: with npm it
 * is announced and updated, with another package manager (pnpm, Yarn, Bun, Volta) it is announced with that manager's
 * command and never replaced (update/install-kind.ts). Nothing here can fail a command.
 */
import { msg } from '../i18n';
import type { Runtime } from '../runtime';
import { VERSION } from '../version';
import { startAutoUpdate } from './auto';
import { checkIsFresh, refreshCheck, runningPublished } from './check';
import { PACKAGE_NAME, REFRESH_COMMAND, installKind } from './install-kind';
import { compareVersions, offer, parseVersion } from './semver';
import { DAY_MS, STALE_MS, lockHolder, readState, registerRunning, since, switchedOn, unregisterRunning, updatePaths, writeState, type AttemptState, type CheckState, type UpdatePaths } from './state';

export const NO_CHECK_ENV = 'POPOST_NO_UPDATE_CHECK';
export const UPDATE_COMMAND = 'popost update';
/** How long the end of a command waits for a registry request that is still open. */
export const GRACE_MS = 300;

export interface UpdateSession {
  /** The runtime the command runs with: the given one, plus the `update` field for its JSON output when there is news. */
  readonly rt: Runtime;
  /** After the command: lets the background request finish within the grace, then drops it. Never throws. */
  close(): Promise<void>;
}

/** Commands that are services or handle updates themselves: no check and no notice. */
const SILENT = new Set(['serve', 'update']);

/** The directory of the update state when this run takes part at all. */
export const activePaths = (rt: Runtime, command: string): UpdatePaths | undefined => {
  if (SILENT.has(command) || rt.editorHost || !rt.install) return undefined;
  if (switchedOn(rt.env.CI) || switchedOn(rt.env[NO_CHECK_ENV])) return undefined;
  return updatePaths(rt);
};

/** `command`: what installs it: `popost update`, or the command of the package manager that keeps this copy. */
export const availableMessage = (latest: string, command: string = UPDATE_COMMAND): string =>
  msg(`popost ${latest} is available (this is ${VERSION}); run: ${command}`, `popost ${latest} 已发布（当前是 ${VERSION}）；运行：${command}`);

interface News {
  readonly lines: string[];
  readonly fields: Record<string, unknown>;
}

export const updatedMessage = (version: string): string => msg(`popost was updated to ${version}`, `popost 已更新到 ${version}`);

export const autoFailedMessage = (version: string, reason: string): string =>
  msg(`an automatic update to ${version} failed: ${reason}; run ${UPDATE_COMMAND}`, `自动更新到 ${version} 失败：${reason}；请运行 ${UPDATE_COMMAND}`);

const SKILL_COMMAND = REFRESH_COMMAND;

/**
 * The outcome of the last automatic update, told once. A started attempt that never finished (its process is gone)
 * counts as failed. Returns the version whose update is running or just ran, which is not announced as available.
 */
const outcomeNews = async (rt: Runtime, paths: UpdatePaths, found: AttemptState | null, news: News): Promise<string | undefined> => {
  let attempt = found;
  if (!attempt || attempt.reported || typeof attempt.version !== 'string') return undefined;
  if (attempt.status === 'started') {
    if (since(rt, attempt.startedAt) < STALE_MS || (await lockHolder(rt, paths))) return attempt.version;
    attempt = { ...attempt, status: 'failed', reason: msg('it did not finish', '没有运行完') };
  }
  const { version, from } = attempt;
  if (attempt.status === 'failed') {
    news.lines.push(autoFailedMessage(version, attempt.reason ?? ''));
    Object.assign(news.fields, { failed: { version, reason: attempt.reason ?? '' }, command: UPDATE_COMMAND });
  } else {
    // Told by the new version only. A command of the old one (it was already running, or another copy is first on
    // PATH) says nothing for a day; after that the newer version is announced again.
    const now = parseVersion(VERSION);
    const target = parseVersion(version);
    if (!now || !target || compareVersions(now, target) < 0) return since(rt, attempt.startedAt) < DAY_MS ? version : undefined;
    Object.assign(news.fields, { updated: { from, to: version } });
    if (attempt.status === 'skill-failed') {
      news.lines.push(msg(
        `${updatedMessage(version)}, but the agents' Skill copies could not be refreshed: ${attempt.reason ?? ''}; run ${SKILL_COMMAND}`,
        `${updatedMessage(version)}，但各 Agent 的 Skill 副本没有更新成功：${attempt.reason ?? ''}；请运行 ${SKILL_COMMAND}`,
      ));
      Object.assign(news.fields, { skill: { reason: attempt.reason ?? '' }, command: SKILL_COMMAND });
    } else news.lines.push(updatedMessage(version));
  }
  await writeState(rt, paths.attempt, { ...attempt, reported: true });
  return undefined;
};

/** A newer published version that was not announced today. Records the announcement. */
const noticeNews = async (rt: Runtime, paths: UpdatePaths, check: CheckState | null, news: News, command: string): Promise<void> => {
  const latest = check?.latest;
  if (!check || !latest || offer(VERSION, latest) === 'none' || runningPublished(check) !== true) return;
  if (check.noticed?.version === latest && since(rt, check.noticed.at) < DAY_MS) return;
  news.lines.push(availableMessage(latest, command));
  Object.assign(news.fields, { latest, command });
  await writeState(rt, paths.check, { ...check, noticed: { version: latest, at: rt.now().toISOString() } });
};

/** The fields for the first JSON object the command prints; later documents of the same command are left alone. */
const once = (fields: Record<string, unknown>): (() => Record<string, unknown> | undefined) => {
  let given = false;
  return () => {
    if (given) return undefined;
    given = true;
    return { update: fields };
  };
};

const settleWithin = async (work: Promise<unknown>, ms: number): Promise<void> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([work, new Promise((resolve) => (timer = setTimeout(resolve, ms)))]);
  clearTimeout(timer);
};

/** The package sits where npm puts packages, so it may be one that is updated: only then is the process noted as running. */
const looksInstalled = (rt: Runtime): boolean => {
  const root = rt.install?.packageRoot ?? '';
  return rt.path.basename(root) === PACKAGE_NAME && rt.path.basename(rt.path.dirname(root)) === 'node_modules';
};

export const openUpdateSession = async (rt: Runtime, command: string, args: readonly string[] = []): Promise<UpdateSession> => {
  let leave = async (): Promise<void> => undefined;
  const idle = (): UpdateSession => ({ rt, close: () => leave().catch(() => undefined) });
  try {
    const home = rt.editorHost || !rt.install || !looksInstalled(rt) ? undefined : updatePaths(rt);
    if (home) {
      await registerRunning(rt, home, command);
      leave = () => unregisterRunning(rt, home);
    }
    const paths = activePaths(rt, command);
    if (!paths) return idle();
    const check = await readState<CheckState>(rt, paths.check);
    const attempt = await readState<AttemptState>(rt, paths.attempt);
    const due = !checkIsFresh(rt, check);
    // The usual run: two small files read, nothing to say and nothing to ask.
    if (!due && offer(VERSION, check?.latest) === 'none' && (!attempt || attempt.reported)) return idle();
    const target = await installKind(rt);
    // A copy another package manager keeps is told of a newer version, with that manager's command, and never replaced.
    if (target.kind !== 'global' && target.kind !== 'managed') return idle();
    const news: News = { lines: [], fields: { current: VERSION } };
    const underway = target.kind === 'global' ? await outcomeNews(rt, paths, attempt, news) : undefined;
    if (!news.lines.length && underway !== check?.latest) await noticeNews(rt, paths, check, news, target.kind === 'managed' ? target.command : UPDATE_COMMAND);
    for (const line of news.lines) rt.stderr(`${line}\n`);
    const stop = new AbortController();
    const pending = due ? refreshCheck(rt, paths, stop.signal).catch(() => null) : undefined;
    return {
      rt: news.lines.length ? { ...rt, jsonExtras: once({ ...news.fields, message: news.lines.join(' ') }) } : rt,
      close: async () => {
        try {
          await leave();
          if (pending) {
            await settleWithin(pending, GRACE_MS);
            stop.abort();
          }
          if (target.kind === 'global') await startAutoUpdate(rt, paths, target, command, args);
        } catch {
          // nothing about updates may fail the command
        }
      },
    };
  } catch {
    return idle();
  }
};
