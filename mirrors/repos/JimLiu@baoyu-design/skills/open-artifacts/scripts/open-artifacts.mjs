#!/usr/bin/env node
/**
 * The `open-artifacts` command the skill runs. It is the daemon's own command line (vendor/open-artifacts.mjs), started
 * with the pieces this skill folder carries, so every artifact, whatever its type, is served by the one local
 * Open Artifacts daemon and opens in the same Shell (`/a/<id>`): the type's own page in a frame, with the Shell's
 * title bar, share and export panels, and the type's own comments coming back to the agent.
 *
 *   node scripts/open-artifacts.mjs artifact '<json>'           the Artifact tool (also: data '<json>', comments '<json>')
 *   node scripts/open-artifacts.mjs open <url|id> [--panel share|export] [--browser]
 *                                                              the page's view_url; --browser opens it in the system browser
 *                                                              (never with OPEN_ARTIFACTS_BROWSER=none, or with no screen)
 *   node scripts/open-artifacts.mjs wait [--timeout <ms>]       wait for comments and requests sent from the pages
 *   node scripts/open-artifacts.mjs daemon status | stop
 *   node scripts/open-artifacts.mjs help                        the daemon CLI's other commands
 *
 * Who is calling: `OPEN_ARTIFACTS_HARNESS` and `OPEN_ARTIFACTS_SESSION` when set; otherwise the harness whose profile
 * names a variable that is set in this command's environment (`markers`, `sessionEnv`), and its session from the
 * profile's `sessionEnv` (Claude Code `CLAUDECODE` and `CLAUDE_CODE_SESSION_ID`, Codex `CODEX_THREAD_ID`, Antigravity
 * `ANTIGRAVITY_AGENT` and `ANTIGRAVITY_CONVERSATION_ID`); otherwise `cli` and no session (the workspace, the current
 * folder, still owns what is made). A plugin's MCP server and hooks pass `--harness` themselves, and a skill's command
 * line may name it before the command (`--harness <name> [--session-env <VAR>] <command> …`). The profiles are the
 * daemon's harness profiles: the ones it ships (vendor/harnesses, or the daemon's own folder in a checkout), then the
 * person's and the adapters' in `<OPEN_ARTIFACTS_HOME>/harnesses/`, read as plain JSON.
 *
 * In a repository checkout without vendor/ (before `node scripts/build-skill.mjs`), the daemon runs from source.
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const skillDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const vendor = join(skillDir, 'vendor');
const vendoredBin = join(vendor, 'open-artifacts.mjs');
const sourceBin = resolve(skillDir, '..', '..', 'packages', 'daemon', 'src', 'bin', 'open-artifacts.ts');
const bin = existsSync(vendoredBin) ? vendoredBin : sourceBin;

if (!existsSync(bin)) {
  process.stderr.write(`open-artifacts: ${vendoredBin} is missing; build the skill with node scripts/build-skill.mjs.\n`);
  process.exit(1);
}

// ---------------------------------------------------------------- the daemon's environment

const env = process.env;
// Our variables' names before 0.23 (`OPEN_ARTIFACT_*`, when Open Artifacts was "Open Artifact"), which an older plugin,
// hook or shell profile may still set: each counts under its new name when that one is not set.
for (const key of Object.keys(env)) {
  if (!key.startsWith('OPEN_ARTIFACT_')) continue;
  const name = `OPEN_ARTIFACTS_${key.slice('OPEN_ARTIFACT_'.length)}`;
  if (env[name] === undefined) env[name] = env[key];
}
/** Points a daemon variable at a vendored folder, unless the environment already names one. */
const folder = (name, dir) => {
  if (!env[name] && existsSync(dir)) env[name] = dir;
};
// The daemon this command starts when none runs (one per computer: if a harness started it first, that one is used).
if (!env.OPEN_ARTIFACTS_DAEMON_BIN) env.OPEN_ARTIFACTS_DAEMON_BIN = bin;
if (bin === vendoredBin) {
  folder('OPEN_ARTIFACTS_SHELL_DIR', join(vendor, 'shell'));
  folder('OPEN_ARTIFACTS_HOME_DIR', join(vendor, 'home'));
  folder('OPEN_ARTIFACTS_BUILTIN_TYPES', join(vendor, 'artifact-types'));
  folder('OPEN_ARTIFACTS_HARNESS_PROFILES', join(vendor, 'harnesses'));
}

// The plugin this skill came in: `<plugin>/skills/open-artifacts`, or the plugin itself when the skill is at its root
// (WorkBuddy's and Kimi Work's: the skill folder holds the plugin's files). An agent app may start the plugin's MCP
// server and hooks in that folder, which is never where the person works. A skill folder on its own holds none of these
// files.
const PLUGIN_FILES = ['plugin.json', '.claude-plugin', '.codebuddy-plugin', '.cursor-plugin', 'kimi.plugin.json', '.mcp.json', 'mcp.json', 'mcp_config.json'];
const isPlugin = (dir) => PLUGIN_FILES.some((name) => existsSync(join(dir, name)));
const pluginDir = isPlugin(skillDir)
  ? skillDir
  : basename(dirname(skillDir)) === 'skills' && isPlugin(resolve(skillDir, '..', '..'))
    ? resolve(skillDir, '..', '..')
    : null;
if (!env.OPEN_ARTIFACTS_PLUGIN_DIR && pluginDir) env.OPEN_ARTIFACTS_PLUGIN_DIR = pluginDir;

// ---------------------------------------------------------------- who is calling

// The harness profiles (plain JSON, read here without the daemon's code): the shipped ones, then the person's own and
// the ones adapters reported. A harness with files in both gets the union of their variables.
const home = (() => {
  const expand = (named) => resolve(named === '~' ? homedir() : named.startsWith('~/') ? join(homedir(), named.slice(2)) : named);
  if (env.OPEN_ARTIFACTS_HOME) return expand(env.OPEN_ARTIFACTS_HOME);
  // The home before 0.23 while it is a folder (not the link the daemon leaves once it has moved it): the daemon uses it
  // until it moves it, and keeps it when both are there.
  try {
    const old = lstatSync(expand('~/.agents/open-artifact'));
    if (old.isDirectory() && !old.isSymbolicLink()) return expand('~/.agents/open-artifact');
  } catch {
    /* no old home */
  }
  return expand('~/.agents/open-artifacts');
})();
const shippedProfiles = env.OPEN_ARTIFACTS_HARNESS_PROFILES || (bin === vendoredBin ? join(vendor, 'harnesses') : resolve(dirname(sourceBin), '..', '..', 'harnesses'));
const VARIABLE = /^[A-Za-z_][A-Za-z0-9_]{0,63}$/;
/** `[name, markers, session variables]` for every harness with a profile, in order. */
function harnessVariables() {
  const found = new Map();
  for (const dir of [shippedProfiles, join(home, 'harnesses')]) {
    let names = [];
    try {
      names = readdirSync(dir).filter((name) => name.endsWith('.json')).sort();
    } catch {
      continue;
    }
    for (const file of names) {
      let profile;
      try {
        profile = JSON.parse(readFileSync(join(dir, file), 'utf8'));
      } catch {
        continue;
      }
      if (!profile || typeof profile !== 'object') continue;
      const name = file.slice(0, -'.json'.length);
      if (!found.has(name)) found.set(name, [name, [], []]);
      const [, markers, sessions] = found.get(name);
      const sessionEnv = typeof profile.sessionEnv === 'string' && VARIABLE.test(profile.sessionEnv) ? profile.sessionEnv : null;
      const listed = Array.isArray(profile.markers) ? profile.markers.filter((m) => typeof m === 'string' && VARIABLE.test(m)) : [];
      for (const marker of [...listed, ...(sessionEnv ? [sessionEnv] : [])]) if (!markers.includes(marker)) markers.push(marker);
      if (sessionEnv && !sessions.includes(sessionEnv)) sessions.push(sessionEnv);
    }
  }
  return [...found.values()];
}

// A plugin's MCP server and hooks name their harness with `--harness`: that wins over the variables, so an app started
// from inside another agent's session (and holding its variables) does not take that session for its own.
const args = process.argv.slice(2);
// Written before the command, they are the command line's own (Grok Bot's skill): the daemon's command line reads them
// too, and refuses there what only the person may do.
while (args[0] === '--harness' || args[0] === '--session-env') {
  const [flag, value = ''] = args.splice(0, 2);
  if (flag === '--harness') env.OPEN_ARTIFACTS_HARNESS = value;
  else if (/^[A-Z_][A-Z0-9_]*$/.test(value) && env[value] && !env.OPEN_ARTIFACTS_SESSION) env.OPEN_ARTIFACTS_SESSION = env[value];
}
const named = process.argv.indexOf('--harness');
if (named > 1 && process.argv[named + 1] && !env.OPEN_ARTIFACTS_HARNESS) env.OPEN_ARTIFACTS_HARNESS = process.argv[named + 1];
for (const [name, markers, sessionVariables] of harnessVariables()) {
  if (env.OPEN_ARTIFACTS_HARNESS ? env.OPEN_ARTIFACTS_HARNESS !== name : !markers.some((marker) => env[marker])) continue;
  env.OPEN_ARTIFACTS_HARNESS = name;
  const sessionVariable = sessionVariables.find((variable) => env[variable]);
  if (!env.OPEN_ARTIFACTS_SESSION && sessionVariable) env.OPEN_ARTIFACTS_SESSION = env[sessionVariable];
  break;
}

// ---------------------------------------------------------------- commands

/** Takes `--name <value>` (or a bare `--name`, as `true`) out of the arguments. */
function take(name, hasValue) {
  const i = args.indexOf(`--${name}`);
  if (i < 0) return undefined;
  const value = hasValue ? args[i + 1] : true;
  args.splice(i, hasValue ? 2 : 1);
  return value;
}

/**
 * Opens a link in the system browser. False, and nothing opens, where the daemon would open none either (its
 * `systemBrowse`): `OPEN_ARTIFACTS_BROWSER` is `none`, `off`, `0` or `false`, or there is no screen (Linux without a
 * display). The caller then gives the person the link.
 */
function browse(url) {
  if (/^(none|off|0|false)$/i.test((env.OPEN_ARTIFACTS_BROWSER ?? '').trim())) return false;
  if (process.platform !== 'darwin' && process.platform !== 'win32' && !env.DISPLAY && !env.WAYLAND_DISPLAY) return false;
  const [command, argv] =
    process.platform === 'darwin' ? ['open', [url]] : process.platform === 'win32' ? ['cmd', ['/c', 'start', '""', url]] : ['xdg-open', [url]];
  try {
    const child = spawn(command, argv, { detached: true, stdio: 'ignore', windowsHide: true });
    child.on('error', () => undefined);
    child.unref();
    return true;
  } catch {
    return false;
  }
}

/** `open <url|id> [--panel share|export] [--browser]`: the Artifact tool's open, then the system browser if asked. */
function open() {
  const panel = take('panel', true);
  const browser = take('browser', false);
  const target = args[1];
  if (!target) {
    process.stderr.write('open-artifacts: open <open-artifacts://artifact/… | art_…> [--panel share|export] [--browser]\n');
    process.exit(1);
  }
  const url = target.startsWith('open-artifacts://') ? target : `open-artifacts://artifact/${target}`;
  const call = JSON.stringify({ action: 'open', url, ...(panel ? { panel } : {}) });
  const run = spawnSync(process.execPath, [bin, 'artifact', call], { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
  let result;
  try {
    result = JSON.parse(run.stdout);
  } catch {
    process.stdout.write(run.stdout ?? '');
    process.exit(run.status ?? 1);
  }
  if (browser && result && !result.error && !result.opened && result.view_url && browse(result.view_url)) {
    result = { ...result, opened: true, opened_in: 'system browser' };
    delete result.next;
  }
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  process.exit(result?.error ? 1 : 0);
}

if (args[0] === 'open') open();
else await import(pathToFileURL(bin).href);
