/**
 * `popost install [--agent ID]... [--dir SKILLS_DIR] [--existing] [--force] [--dry-run]`: copies the Skill (SKILL.md, references/,
 * templates/, agents/, assets/) from this package into the skills directory of the coding agents on this machine, so
 * `npm install -g popost && popost install` supplies the CLI and its Skill. This copy step needs no key or network;
 * account access and task-specific media dependencies are prepared only when the work needs them.
 *
 * `--existing` refreshes exactly the copies that are already there and creates none: every known agent directory that
 * holds a popost Skill, and every directory an earlier install recorded (install/record.ts). `popost update` runs it.
 */
import { UsageError, withArgs, type CommandSpec, type ParsedArgs } from '../args';
import { errorText, fail, printJson } from '../core/util';
import { BASE_URL_ENV, keyPageUrl } from '../credentials';
import { AGENT_IDS, AGENTS, sharedSkillsDir, type AgentTarget } from '../install/agents';
import { hasSkill, readInstalls, rememberInstalls } from '../install/record';
import { installSkill, type InstallResult } from '../install/skill-install';
import { msg } from '../i18n';
import { DEFAULT_BASE_URL } from '../providers/api';
import type { CommandMain, Runtime } from '../runtime';
import { VERSION } from '../version';

const OUTPUT = `output: {"ok": true, "version", "dryRun", "installed": [{"agent", "skillDir", "status": "installed|updated|reinstalled|up-to-date|would-...", "previousVersion", "files", "alsoFor": [agents that read the same directory]}], "skipped": [{"agent", "reason"}], "note", "next"}`;

const description = (): string => {
  const ids = AGENTS.map((a) => a.id).join(', ');
  return msg(
    `Install the popost Skill for coding agents. Without --agent it installs for every supported agent found on this machine (${ids}) and lists the ones skipped; agents that read the shared directory ~/.agents/skills get one copy there. When none of them is found, the Skill still goes to ~/.agents/skills, which most agents read, and the output says how to point another agent at it. --agent all forces all supported agents. For any other agent pass its skills directory with --dir. --existing installs nowhere new: it refreshes the copies that already exist (every supported agent's directory that holds a popost Skill, and every directory an earlier popost install --dir recorded), which is what popost update runs; with no copy anywhere it changes nothing and says so. An existing install is replaced (atomically) when its version differs or with --force and keeps its sign-in profile; the same version is reported as up-to-date. --dry-run shows what would happen and writes nothing.

${OUTPUT}
failure: {"ok": false, "error", ...} exit 1 when a directory could not be written, 2 for a usage error`,
    `为编程 Agent 安装 popost Skill。不带 --agent 时，安装到本机找到的所有受支持 Agent（${ids}），并列出跳过的；读取共享目录 ~/.agents/skills 的 Agent 共用那里的一份。一个都没找到时，仍会装到多数 Agent 都读取的 ~/.agents/skills，并在输出里说明其他 Agent 如何指定目录。--agent all 强制安装到所有受支持的 Agent。其他 Agent 用 --dir 指定它的 skills 目录。--existing 不在任何新位置安装：只刷新已经存在的副本（每个受支持 Agent 目录里已有的 popost Skill，以及此前 popost install --dir 记录过的目录），popost update 运行的就是它；任何地方都没有副本时不做改动并说明。已有安装在版本不同或带 --force 时（原子地）替换，并保留原来的登录档案；版本相同时报告为 up-to-date。--dry-run 只显示将要做什么，不写入任何文件。

${OUTPUT}
failure: {"ok": false, "error", ...} 目录写不进去时退出码 1，用法错误为 2`,
  );
};

const spec = (): CommandSpec => ({
  prog: 'popost install',
  description: description(),
  options: [
    {
      flag: '--agent',
      kind: 'append',
      choices: ['all', ...AGENT_IDS],
      help: msg('install for this agent (repeatable); all = every supported agent', '安装到这个 Agent（可重复）；all = 所有受支持的 Agent'),
    },
    {
      flag: '--dir',
      help: msg(
        'a skills directory to install into (the Skill goes to <dir>/popost); for agents that are not supported by id',
        '要安装到的 skills 目录（Skill 装到 <dir>/popost）；用于没有 id 支持的 Agent',
      ),
    },
    {
      flag: '--existing',
      kind: 'flag',
      help: msg('refresh only the Skill copies that already exist (known agents and recorded --dir installs); create none', '只刷新已经存在的 Skill 副本（已知 Agent 和记录过的 --dir 安装）；不新建'),
    },
    { flag: '--force', kind: 'flag', help: msg('reinstall even when the installed version is the same', '即使已装版本相同也重新安装') },
    { flag: '--dry-run', kind: 'flag', help: msg('show what would be installed; write nothing', '只显示将要安装什么，不写入') },
  ],
});

interface Target {
  /** The first agent that reads the directory; `shared` when no known agent was found and the shared directory is used. */
  readonly agent: string;
  readonly skillsDir: string;
  /** The other agents found here that read the same directory. */
  readonly alsoFor: readonly string[];
}
interface Plan {
  readonly targets: readonly Target[];
  readonly skipped: readonly { agent: string; reason: string }[];
  /** No known agent was found: the Skill goes to the shared directory. */
  readonly fallback: boolean;
  /** --existing: only copies that are already there; `targets` may be empty. */
  readonly existing?: boolean;
}

const SHARED = 'shared';

/** Installed here: the command runs inside the agent (a variable it sets), or one of its homes exists. */
const present = async (rt: Runtime, agent: AgentTarget, homeDir: string): Promise<boolean> => {
  if ((agent.env ?? []).some((name) => (rt.env[name] ?? '').trim())) return true;
  for (const home of agent.homes(rt, homeDir)) if ((await rt.fs.stat(home))?.isDirectory) return true;
  return false;
};

const absent = (rt: Runtime, agent: AgentTarget, homeDir: string): string => {
  const homes = agent.homes(rt, homeDir).join(msg(' or ', ' 或 '));
  return msg(
    `${agent.label} is not installed here (${homes} does not exist); use --agent ${agent.id} to install anyway`,
    `本机没有安装 ${agent.label}（${homes} 不存在）；仍要安装请用 --agent ${agent.id}`,
  );
};

/** One target per directory: agents that read the same directory share its copy. */
const byDirectory = (rt: Runtime, agents: readonly AgentTarget[], homeDir: string): Target[] => {
  const dirs = [...new Set(agents.map((agent) => agent.skillsDir(rt, homeDir)))];
  return dirs.map((skillsDir) => {
    const [first, ...rest] = agents.filter((agent) => agent.skillsDir(rt, homeDir) === skillsDir).map((agent) => agent.id);
    return { agent: first as string, skillsDir, alsoFor: rest };
  });
};

/** The agent a directory given with --dir belongs to, when exactly one known agent keeps its skills there. */
const ownerOf = (rt: Runtime, homeDir: string | undefined, skillsDir: string): string => {
  const owners = homeDir === undefined ? [] : AGENTS.filter((agent) => agent.skillsDir(rt, homeDir) === skillsDir);
  return owners.length === 1 ? (owners[0] as AgentTarget).id : 'custom';
};

/**
 * The copies that exist: the directory of every known agent that holds the Skill (one target per directory, named by
 * an agent that is installed here when there is one), then every recorded directory that still holds it.
 */
const existingTargets = async (rt: Runtime, homeDir: string | undefined): Promise<Target[]> => {
  const recorded = await readInstalls(rt);
  const targets: Target[] = [];
  if (homeDir !== undefined) {
    const dirs = [...new Set([sharedSkillsDir(rt, homeDir), ...AGENTS.map((agent) => agent.skillsDir(rt, homeDir))])];
    for (const skillsDir of dirs) {
      if (!(await hasSkill(rt, skillsDir))) continue;
      const readers = AGENTS.filter((agent) => agent.skillsDir(rt, homeDir) === skillsDir);
      const here: string[] = [];
      for (const agent of readers) if (await present(rt, agent, homeDir)) here.push(agent.id);
      const [first, ...rest] = here;
      const fallback = recorded.find((entry) => entry.skillsDir === skillsDir)?.agent ?? (readers.length === 1 ? (readers[0] as AgentTarget).id : SHARED);
      targets.push({ agent: first ?? fallback, skillsDir, alsoFor: rest });
    }
  }
  for (const entry of recorded)
    if (!targets.some((target) => target.skillsDir === entry.skillsDir) && (await hasSkill(rt, entry.skillsDir))) targets.push({ agent: entry.agent, skillsDir: entry.skillsDir, alsoFor: [] });
  return targets;
};

const plan = async (rt: Runtime, args: ParsedArgs, homeDir: string | undefined): Promise<Plan> => {
  const dir = args.string('dir');
  const asked = args.list('agent');
  if (args.flag('existing')) {
    if (dir !== undefined || asked.length)
      throw new UsageError(msg('--existing refreshes the copies that are there and takes no --agent or --dir', '--existing 只刷新已有的副本，不能和 --agent 或 --dir 一起使用'));
    return { targets: await existingTargets(rt, homeDir), skipped: [], fallback: false, existing: true };
  }
  if (dir !== undefined) {
    if (asked.length)
      throw new UsageError(msg('--dir and --agent cannot be combined: --dir names the skills directory itself', '--dir 和 --agent 不能同时使用：--dir 直接指定 skills 目录'));
    if (!dir.trim()) throw new UsageError(msg('--dir is empty', '--dir 为空'));
    const skillsDir = rt.path.resolve(rt.cwd, dir);
    return { targets: [{ agent: ownerOf(rt, homeDir, skillsDir), skillsDir, alsoFor: [] }], skipped: [], fallback: false };
  }
  if (homeDir === undefined)
    throw new UsageError(msg('no user home directory in this environment: pass --dir <skills directory>', '当前环境没有用户主目录：请传 --dir <skills 目录>'));
  if (asked.length) {
    const wanted = asked.includes('all') ? AGENTS : AGENTS.filter((a) => asked.includes(a.id));
    return { targets: byDirectory(rt, wanted, homeDir), skipped: [], fallback: false };
  }
  const found: AgentTarget[] = [];
  const skipped: { agent: string; reason: string }[] = [];
  for (const agent of AGENTS) {
    if (await present(rt, agent, homeDir)) found.push(agent);
    else skipped.push({ agent: agent.id, reason: absent(rt, agent, homeDir) });
  }
  // None of the agents we know by their homes: an install still succeeds, in the directory most agents read.
  if (!found.length) return { targets: [{ agent: SHARED, skillsDir: sharedSkillsDir(rt, homeDir), alsoFor: [] }], skipped, fallback: true };
  return { targets: byDirectory(rt, found, homeDir), skipped, fallback: false };
};

const fallbackNote = (skillsDir: string): string =>
  msg(
    `No agent known to this installer was found on this machine, so the Skill was put in ${skillsDir}, the shared skills directory that Codex, Gemini CLI, Cursor, OpenCode, Copilot CLI and most other agents read. If your agent keeps skills somewhere else, run popost install --dir <its skills directory> (the Skill goes to <dir>/popost).`,
    `本机没有找到安装器认识的 Agent，所以 Skill 装到了 ${skillsDir}：这是 Codex、Gemini CLI、Cursor、OpenCode、Copilot CLI 等多数 Agent 都会读取的共享 skills 目录。如果你的 Agent 把 skills 放在别处，请运行 popost install --dir <它的 skills 目录>（Skill 会装到 <目录>/popost）。`,
  );

const nextStep = (page: string) =>
  msg(
    'Restart the agent only if it has not discovered the Skill; keep the supplied companion CLI when using a pinned build. How to use it, for example:\n' +
      'Reproduce a video: Reference video: XX link. Use popost to reproduce its style, structure and hook; my content is: XX.\n' +
      'Reproduce an image post: Reference post: XX link. Use popost to create the same viral image-post structure and hook; my content is: XX.\n' +
      'Create an image post: Use popost to create a viral image-post series; my content is: XX.\n' +
      'Save inspiration: Save this link to My Inspirations: XX.\n' +
      'Local videos, pictures and screenshots can also be references. For image creation, describe the content/style or search the template library. If a task was already supplied, continue it directly. Prepare only its required dependencies.\n' +
      `Popost cloud is the recommended integrated route for models and compute. Supported user-provided services or available Agent tools are alternatives; preserve an existing choice. For Popost services reuse the account connection or run popost auth login, let the CLI open the desktop browser, show the device code, and wait for browser approval outside the Agent sidebar and verified CLI success. Manage access at ${page}. Connection does not authorize spending; covered work proceeds within existing scope and budget without repeated approval.`,
    '如果 Agent 尚未发现 Skill，再刷新或重启 Agent；使用固定版本时保留随附的 CLI。怎么用，例如：\n' +
      '复刻视频：参考视频：XX链接。用popost复刻，生成同款风格、结构、钩子，我的内容是：XX。\n' +
      '复刻图文：参考图文：XX链接。用popost复刻，生产同款爆款图文结构、钩子，我的内容是：XX。\n' +
      '创作图文：用popost创作一组爆款图文，我的内容是：XX。\n' +
      '收藏灵感：把这个链接收藏到我的灵感：XX。\n' +
      '也可以提供本地参考视频、图片或截图；创作图文可以补充内容和风格，或自动检索模板库。已有任务就直接继续，只准备当前任务需要的依赖。\n' +
      `需要云端模型或算力时，优先推荐 Popost；也可使用受支持的自带服务或 Agent 工具，并保留已有选择。使用 Popost 服务时，复用账号连接或运行 popost auth login，由 CLI 打开独立桌面浏览器，把设备码发给用户；不要在 Agent 侧边栏中登录，等待浏览器授权和 CLI 验证成功。在 ${page} 管理访问。连接账户不代表授权消费；已有授权覆盖的任务，在范围和预算内继续执行，不重复确认。`,
  );

const noCopyNote = (): string =>
  msg(
    'No popost Skill copy was found: not in the skills directory of any supported agent, and not in a directory an earlier popost install recorded. Nothing was installed. A copy that an older version installed with --dir is not recorded and cannot be found.',
    '没有找到 popost Skill 副本：受支持 Agent 的 skills 目录里没有，此前 popost install 记录过的目录里也没有。没有安装任何东西。旧版本用 --dir 安装的副本没有记录，无法找到。',
  );

const noCopyNext = (): string =>
  msg(
    'To install the Skill run popost install (every agent found on this machine), or popost install --dir <skills directory> for a copy that was installed with --dir before.',
    '要安装 Skill，请运行 popost install（本机找到的所有 Agent）；此前用 --dir 安装过的副本，请再运行一次 popost install --dir <skills 目录>。',
  );

const existingNext = (): string =>
  msg('Restart the agent or start a new chat if it does not see the new Skill.', '如果 Agent 没有读到新的 Skill，请重启 Agent 或开一个新对话。');

const run = async (rt: Runtime, args: ParsedArgs): Promise<number> => {
  const { targets, skipped, fallback, existing } = await plan(rt, args, rt.homeDir);
  const dryRun = args.flag('dry-run');
  if (existing && !targets.length) {
    if (!dryRun) await rememberInstalls(rt, []);
    printJson(rt, { ok: true, version: VERSION, dryRun, installed: [], skipped, note: noCopyNote(), next: noCopyNext() }, true);
    return 0;
  }
  const installed: (InstallResult & { agent: string; alsoFor?: readonly string[] })[] = [];
  const failed: { agent: string; error: string }[] = [];
  const done: { skillsDir: string; agent: string }[] = [];
  for (const target of targets) {
    try {
      const result = await installSkill(rt, target.skillsDir, { force: args.flag('force'), dryRun, ...(target.agent === SHARED ? {} : { agent: target.agent }) });
      installed.push({ agent: target.agent, ...result, ...(target.alsoFor.length ? { alsoFor: target.alsoFor } : {}) });
      done.push({ skillsDir: target.skillsDir, agent: target.agent });
    } catch (error) {
      failed.push({ agent: target.agent, error: errorText(error) });
    }
  }
  if (!dryRun) await rememberInstalls(rt, done); // where the Skill is, for --existing and popost update
  const page = keyPageUrl((rt.env[BASE_URL_ENV] ?? '').trim() || DEFAULT_BASE_URL);
  if (!installed.length) return fail(rt, msg('the Skill could not be installed', 'Skill 安装失败'), 1, { skipped, failed });
  const note = fallback ? { note: fallbackNote((targets[0] as Target).skillsDir) } : {};
  printJson(rt, { ok: failed.length === 0, version: VERSION, dryRun, installed, skipped, ...(failed.length ? { failed } : {}), ...note, next: dryRun ? msg('Dry run: nothing was written.', 'Dry run：没有写入任何文件。') : existing ? existingNext() : nextStep(page) }, true);
  return failed.length ? 1 : 0;
};

export const main: CommandMain = (argv, rt) =>
  withArgs(argv, spec(), rt, async (args) => {
    try {
      return await run(rt, args);
    } catch (error) {
      if (!(error instanceof UsageError)) throw error;
      rt.stderr(`popost install: error: ${error.message}\n`);
      return 2;
    }
  });
