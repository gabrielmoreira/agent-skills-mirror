/**
 * What kind of installation is running, because only one kind is ever updated from the registry: the published package
 * installed with `npm install -g popost`. Everything else is left alone and says why:
 *
 * - `host`: the CLI runs inside a host (the popost.ai web workbench), which supplies its own version.
 * - `source`: a checkout of the repository (also `npm link` and `npm install -g <directory>`, which are links to one).
 * - `pinned`: a supplied build: it carries `dist/distribution.json`, or its version is a pre-release.
 * - `managed`: a global copy that another package manager keeps (pnpm, Yarn, Bun, Volta). A newer version is announced
 *   with that manager's own command; popost never replaces files in another manager's store.
 * - `local`: a copy inside a project's `node_modules` or the `npx` cache, which its own package manager replaces, and
 *   every other layout that is not recognised.
 *
 * `global` is the conservative answer, on every platform: the package directory, with links resolved, must be exactly
 * `<npm's global node_modules>/popost`. npm's global directory is worked out from the running Node (`<prefix>/lib/
 * node_modules`, on Windows `<prefix>\node_modules`), from the prefix npm is configured with (`npm_config_prefix`, the
 * `prefix=` line of `~/.npmrc`, `%APPDATA%\npm` on Windows), and, when none of these is where the package is, from npm
 * itself (`npm root -g`, asked once and remembered). A link or junction from that directory into another store resolves
 * to a path outside it, so it is never taken for npm's own copy.
 *
 * npm keeps no record of where a global package came from, so a tarball installed by hand looks like `global` here. The
 * registry settles it (update/check.ts): a version it does not have was never published, and that build is left alone.
 */
import { msg } from '../i18n';
import type { Runtime, SelfInstall } from '../runtime';
import { VERSION } from '../version';
import { NPM_QUERY_TIMEOUT_MS, npmCommand } from './npm';
import { parseVersion } from './semver';
import { DAY_MS, readState, since, updatePaths, writeState } from './state';

export const PACKAGE_NAME = 'popost';
/** What refreshes the Skill copies that exist after the package was replaced by hand. */
export const REFRESH_COMMAND = 'popost install --existing';

export type InstallKind =
  | { readonly kind: 'global'; readonly root: string; readonly prefix: string; readonly install: SelfInstall }
  /** `command`: what the user runs to update with that manager. */
  | { readonly kind: 'managed'; readonly root: string; readonly manager: string; readonly command: string; readonly reason: string }
  | { readonly kind: 'host' | 'source' | 'pinned' | 'local'; readonly root?: string; readonly reason: string };

const exists = async (rt: Runtime, file: string): Promise<boolean> => {
  try {
    return (await rt.fs.stat(file)) !== null;
  } catch {
    return false;
  }
};

/** The package managers whose global store is recognised by its path, and how each updates a global package. */
const MANAGERS: readonly { readonly name: string; readonly marks: readonly string[]; readonly command: string }[] = [
  { name: 'pnpm', marks: ['/.pnpm/', '/pnpm/global/', '/pnpm-global/'], command: `pnpm add -g ${PACKAGE_NAME}@latest` },
  { name: 'Yarn', marks: ['/yarn/global/', '/.yarn/', '/yarn/data/global/', '/.config/yarn/'], command: `yarn global add ${PACKAGE_NAME}@latest` },
  { name: 'Bun', marks: ['/.bun/'], command: `bun add -g ${PACKAGE_NAME}@latest` },
  { name: 'Volta', marks: ['/.volta/', '/volta/tools/'], command: `volta install ${PACKAGE_NAME}@latest` },
];

/** The manager whose store holds `root`, by the directory names on the way to it. */
const managerOf = (root: string): (typeof MANAGERS)[number] | undefined => {
  const where = `${root.replace(/\\/g, '/').toLowerCase()}/`;
  return MANAGERS.find((manager) => manager.marks.some((mark) => where.includes(mark)));
};

const resolvedDir = async (install: SelfInstall, dir: string): Promise<string> => {
  try {
    return await install.realPath(dir);
  } catch {
    return dir;
  }
};

/** The prefix npm is configured with: the environment, then the `prefix=` line of `~/.npmrc`. */
const configuredPrefix = async (rt: Runtime): Promise<string | undefined> => {
  const clean = (value: string | undefined): string | undefined => {
    const text = (value ?? '').trim().replace(/^["']|["']$/g, '');
    return text && !text.includes('${') && rt.path.isAbsolute(text) ? text : undefined;
  };
  const fromEnv = clean(rt.env.npm_config_prefix) ?? clean(rt.env.NPM_CONFIG_PREFIX);
  if (fromEnv) return fromEnv;
  try {
    const file = rt.path.join(rt.homeDir ?? '', '.npmrc');
    if (rt.homeDir !== undefined && (await rt.fs.stat(file))) return clean(/^\s*prefix\s*=\s*(.+?)\s*$/m.exec(await rt.fs.readText(file))?.[1]);
  } catch {
    // an unreadable .npmrc: no configured prefix
  }
  return undefined;
};

/** The global `node_modules` of a prefix. */
const modulesOf = (rt: Runtime, prefix: string): string => (rt.platform === 'win32' ? rt.path.join(prefix, 'node_modules') : rt.path.join(prefix, 'lib', 'node_modules'));
const prefixOf = (rt: Runtime, modules: string): string => (rt.platform === 'win32' ? rt.path.dirname(modules) : rt.path.dirname(rt.path.dirname(modules)));

/** The global `node_modules` directories that are known without asking npm. */
const knownGlobalModules = async (rt: Runtime, install: SelfInstall): Promise<string[]> => {
  const bin = rt.path.dirname(install.execPath);
  const prefixes = [rt.platform === 'win32' ? bin : rt.path.dirname(bin), await configuredPrefix(rt)];
  const appData = (rt.env.APPDATA ?? '').trim();
  if (rt.platform === 'win32' && appData) prefixes.push(rt.path.join(appData, 'npm'));
  return prefixes.filter((prefix): prefix is string => Boolean(prefix)).map((prefix) => modulesOf(rt, prefix));
};

interface NpmRootState {
  readonly execPath?: string;
  readonly packageRoot?: string;
  /** What `npm root -g` printed; empty when npm could not be asked. */
  readonly npmRoot?: string;
  readonly at?: string;
}
const NPM_ROOT_KEPT_MS = 30 * DAY_MS;

/** npm's own answer to where global packages are, remembered for this Node and this package directory. */
const npmGlobalModules = async (rt: Runtime, install: SelfInstall): Promise<string | undefined> => {
  const dir = updatePaths(rt)?.dir;
  const file = dir ? rt.path.join(dir, 'npm-root.json') : undefined;
  const kept = file ? await readState<NpmRootState>(rt, file) : null;
  if (kept && kept.execPath === install.execPath && kept.packageRoot === install.packageRoot && typeof kept.npmRoot === 'string' && since(rt, kept.at) < NPM_ROOT_KEPT_MS)
    return kept.npmRoot || undefined;
  let npmRoot = '';
  try {
    const result = await rt.programs!.run([...(await npmCommand(rt, install)), 'root', '-g'], { cwd: rt.homeDir ?? rt.cwd, timeoutMs: NPM_QUERY_TIMEOUT_MS });
    const said = new TextDecoder().decode(result.stdout).trim();
    if (result.code === 0 && said && !said.includes('\n') && rt.path.isAbsolute(said)) npmRoot = said;
  } catch {
    // npm is missing or did not answer: not a global npm installation as far as can be told
  }
  if (file) await writeState(rt, file, { execPath: install.execPath, packageRoot: install.packageRoot, npmRoot, at: rt.now().toISOString() } satisfies NpmRootState);
  return npmRoot || undefined;
};

const notGlobal = (root: string): string =>
  msg(
    `${root} is inside a project or the npx cache, not the global npm directory: update it where it was installed (npx popost@latest always runs the newest)`,
    `${root} 在某个工程或 npx 缓存里，不是 npm 全局目录：请在安装它的地方更新（npx popost@latest 总是运行最新版）`,
  );

export const installKind = async (rt: Runtime): Promise<InstallKind> => {
  const install = rt.install;
  if (rt.editorHost || !install || !rt.processes || !rt.programs || rt.homeDir === undefined)
    return { kind: 'host', reason: msg('popost runs inside a host here, and the host supplies its version', '这里的 popost 运行在宿主里，版本由宿主提供') };
  const root = install.packageRoot;
  const modules = rt.path.dirname(root);
  if (rt.path.basename(root) !== PACKAGE_NAME || rt.path.basename(modules) !== 'node_modules')
    return { kind: 'source', root, reason: msg(`${root} is a source checkout or a linked build, not an npm installation: update it with git and npm run build:skill`, `${root} 是源码目录或链接的构建，不是 npm 安装：请用 git 和 npm run build:skill 更新`) };
  if (await exists(rt, rt.path.join(root, 'dist', 'distribution.json')))
    return { kind: 'pinned', root, reason: msg('this is a supplied build tied to its own site; it is replaced by the build that follows it, not by a registry release', '这是随附的固定版本，绑定了自己的站点；只由后续提供的版本替换，不用 npm 上的发布版替换') };
  if (parseVersion(VERSION)?.pre)
    return { kind: 'pinned', root, reason: msg(`${VERSION} is a pre-release build; it is not replaced by a registry release`, `${VERSION} 是预发布版本，不用 npm 上的发布版替换`) };
  const manager = managerOf(root);
  if (manager) {
    const command = `${manager.command} && ${REFRESH_COMMAND}`;
    return { kind: 'managed', root, manager: manager.name, command, reason: msg(`this copy was installed with ${manager.name}, which keeps it in its own store: update it with ${command}`, `这份是用 ${manager.name} 安装的，由它放在自己的存储里：请用 ${command} 更新`) };
  }
  // <prefix>/lib/node_modules/popost on Linux and macOS, <prefix>\node_modules\popost on Windows; never a project.
  const above = rt.path.dirname(modules);
  if ((rt.platform !== 'win32' && rt.path.basename(above) !== 'lib') || (await exists(rt, rt.path.join(above, 'package.json')))) return { kind: 'local', root, reason: notGlobal(root) };
  for (const known of await knownGlobalModules(rt, install)) {
    const real = await resolvedDir(install, known);
    if (rt.path.join(real, PACKAGE_NAME) === root) return { kind: 'global', root, prefix: prefixOf(rt, real), install };
  }
  const asked = await npmGlobalModules(rt, install);
  if (asked !== undefined) {
    const real = await resolvedDir(install, asked);
    if (rt.path.join(real, PACKAGE_NAME) === root) return { kind: 'global', root, prefix: prefixOf(rt, real), install };
  }
  return { kind: 'local', root, reason: msg(`${root} is not where this Node's npm keeps global packages, so it is not replaced from here: update it with the tool that installed it`, `${root} 不是当前 Node 的 npm 存放全局包的位置，所以不在这里替换：请用安装它的工具更新`) };
};

/** The directories an update writes: the global `node_modules` (the staging directory, the swap) and the package itself. */
export const globalWriteDirs = (rt: Runtime, target: Extract<InstallKind, { kind: 'global' }>): string[] => [rt.path.dirname(target.root), target.root];
