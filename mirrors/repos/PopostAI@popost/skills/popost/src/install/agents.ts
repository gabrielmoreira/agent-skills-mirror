/**
 * The coding agents `popost install` knows, and where each reads user-level skills. A path is listed only when the
 * vendor's own document or source confirms it, or a real install on a user's machine does; for any other agent use
 * `--dir`. Checked 2026-12-02.
 *
 * Most agents read the shared directory of the Agent Skills convention, `~/.agents/skills`, so one copy there serves
 * all of them; an agent gets a directory of its own only when it does not read the shared one.
 *
 * Shared `~/.agents/skills`:
 * - Codex: developers.openai.com/codex/skills ("USER: $HOME/.agents/skills"); its home `$CODEX_HOME` (default
 *   `~/.codex`) only tells us Codex is installed, `~/.codex/skills` holds Codex's bundled `.system` skills.
 * - Gemini CLI: geminicli.com/docs/cli/skills; `GEMINI_CLI_HOME` moves the base of `~/.gemini` and `~/.agents`.
 * - OpenCode: opencode.ai/docs/skills. Cursor: cursor.com/docs/context/skills. Grok: docs.grok.com/build (skills).
 * - Kimi Code: MoonshotAI/kimi-code docs/en/customization/skills.md. Qwen Code: qwen-code-docs features/skills.
 * - Mistral Vibe: mistralai/mistral-vibe `vibe/core/config/harness_files/_paths.py`. Kilo Code: kilo.ai/docs/customize/skills.
 * - Copilot CLI: docs.github.com about-agent-skills; with `COPILOT_HOME` set it reads `$COPILOT_HOME/skills` instead.
 * - Pi: earendil-works/pi docs/skills.md. Devin: docs.devin.ai/cli/extensibility/skills/overview.
 * - DeepSeek Harness: deepseek-ai/deepseek-harness packages/skill/skill-filesystem (`$DSH_AGENTS_HOME/skills`).
 * - Reasonix: esengine/DeepSeek-Reasonix docs/SKILLS.md.
 *
 * A directory of their own:
 * - Claude Code: `~/.claude/skills`, code.claude.com/docs/en/skills ("Personal: ~/.claude/skills").
 * - WorkBuddy: `~/.workbuddy/skills`: a user's install there was found and used by WorkBuddy 5.11 (2026-12-02), and
 *   Tencent/teamai-cli `src/known-agents.ts` lists the same directory.
 * - Antigravity: `~/.gemini/config/skills`, antigravity.google/docs/skills.
 * - Hermes: `$HERMES_HOME/skills`, hermes-agent.nousresearch.com/docs/user-guide/features/skills.
 * - Trae: `~/.trae/skills` (the China edition `~/.trae-cn/skills`), docs.trae.ai/ide/skills.
 * - Qoder: `~/.qoder/skills`, docs.qoder.com/cli/Skills. Kiro: `~/.kiro/skills`, kiro.dev/docs/skills.
 *
 * Not covered: Aider (does not load skills), Doubao and the DeepSeek app (skills are added inside the app), Trae CLI
 * (no documented directory). The Windows-only locations of Hermes, Devin and Reasonix are not detected.
 */
import type { Runtime } from '../runtime';

export interface AgentTarget {
  readonly id: string;
  readonly label: string;
  /** The agent's own directories: one of them existing means the agent is installed. */
  readonly homes: (rt: Runtime, homeDir: string) => readonly string[];
  /** The directory whose sub-directories are skills. */
  readonly skillsDir: (rt: Runtime, homeDir: string) => string;
  /** Variables the agent sets in the shells it runs: one of them set means the command runs inside it. */
  readonly env?: readonly string[];
}

const env = (rt: Runtime, name: string): string | null => {
  const value = (rt.env[name] ?? '').trim();
  return value ? rt.path.resolve(rt.cwd, value) : null;
};

/** `~/.agents/skills`, the directory most agents share. */
export const sharedSkillsDir = (rt: Runtime, home: string): string => rt.path.join(home, '.agents', 'skills');

const configHome = (rt: Runtime, home: string): string => env(rt, 'XDG_CONFIG_HOME') ?? rt.path.join(home, '.config');

/** An agent that reads the shared directory and is recognised by a home of its own. */
const shared = (id: string, label: string, homes: AgentTarget['homes'], vars?: readonly string[]): AgentTarget => ({
  id,
  label,
  homes,
  skillsDir: sharedSkillsDir,
  ...(vars ? { env: vars } : {}),
});

/** An agent with one home (an environment variable may move it) that keeps skills in `<home>/skills`. */
const own = (id: string, label: string, dir: string, variable?: string): AgentTarget => {
  const home = (rt: Runtime, base: string): string => (variable ? env(rt, variable) : null) ?? rt.path.join(base, dir);
  return { id, label, homes: (rt, base) => [home(rt, base)], skillsDir: (rt, base) => rt.path.join(home(rt, base), 'skills') };
};

export const AGENTS: readonly AgentTarget[] = [
  { ...own('claude-code', 'Claude Code', '.claude'), env: ['CLAUDECODE'] },
  shared('codex', 'Codex', (rt, home) => [env(rt, 'CODEX_HOME') ?? rt.path.join(home, '.codex')], ['CODEX_THREAD_ID']),
  own('workbuddy', 'WorkBuddy', '.workbuddy'),
  {
    id: 'gemini',
    label: 'Gemini CLI',
    homes: (rt, home) => [rt.path.join(env(rt, 'GEMINI_CLI_HOME') ?? home, '.gemini')],
    skillsDir: (rt, home) => sharedSkillsDir(rt, env(rt, 'GEMINI_CLI_HOME') ?? home),
    env: ['GEMINI_CLI'],
  },
  {
    id: 'antigravity',
    label: 'Antigravity',
    homes: (rt, home) => [rt.path.join(home, '.gemini', 'antigravity'), rt.path.join(home, '.gemini', 'antigravity-cli')],
    skillsDir: (rt, home) => rt.path.join(home, '.gemini', 'config', 'skills'),
  },
  shared('opencode', 'OpenCode', (rt, home) => [rt.path.join(configHome(rt, home), 'opencode')], ['OPENCODE']),
  shared('cursor', 'Cursor', (rt, home) => [rt.path.join(home, '.cursor')]),
  shared('grok', 'Grok', (rt, home) => [env(rt, 'GROK_HOME') ?? rt.path.join(home, '.grok')]),
  shared('kimi', 'Kimi Code', (rt, home) => [env(rt, 'KIMI_CODE_HOME') ?? rt.path.join(home, '.kimi-code'), rt.path.join(home, '.kimi')], ['KIMI_CODE_SESSION_ID']),
  shared('qwen', 'Qwen Code', (rt, home) => [env(rt, 'QWEN_HOME') ?? rt.path.join(home, '.qwen')], ['QWEN_CODE']),
  shared('vibe-cli', 'Mistral Vibe', (rt, home) => [env(rt, 'VIBE_HOME') ?? rt.path.join(home, '.vibe')]),
  {
    id: 'copilot',
    label: 'Copilot CLI',
    homes: (rt, home) => [env(rt, 'COPILOT_HOME') ?? rt.path.join(home, '.copilot')],
    skillsDir: (rt, home) => {
      const moved = env(rt, 'COPILOT_HOME');
      return moved ? rt.path.join(moved, 'skills') : sharedSkillsDir(rt, home);
    },
    env: ['COPILOT_CLI'],
  },
  shared('kilo', 'Kilo Code', (rt, home) => [rt.path.join(home, '.kilo'), rt.path.join(home, '.kilocode'), rt.path.join(configHome(rt, home), 'kilo')], ['KILO']),
  shared('pi', 'Pi', (rt, home) => [env(rt, 'PI_CODING_AGENT_DIR') ?? rt.path.join(home, '.pi', 'agent')], ['PI_CODING_AGENT']),
  shared('devin', 'Devin', (rt, home) => [rt.path.join(configHome(rt, home), 'devin')]),
  {
    id: 'deepseek-harness',
    label: 'DeepSeek Harness',
    homes: (rt, home) => [env(rt, 'DSH_HOME') ?? rt.path.join(home, '.dsh')],
    skillsDir: (rt, home) => {
      const moved = env(rt, 'DSH_AGENTS_HOME');
      return moved ? rt.path.join(moved, 'skills') : sharedSkillsDir(rt, home);
    },
    env: ['DSH_SHELL'],
  },
  shared('reasonix', 'Reasonix', (rt, home) => [env(rt, 'REASONIX_HOME') ?? rt.path.join(home, '.reasonix')]),
  own('hermes', 'Hermes', '.hermes', 'HERMES_HOME'),
  own('trae', 'Trae', '.trae'),
  own('trae-cn', 'Trae CN', '.trae-cn'),
  own('qoder', 'Qoder', '.qoder'),
  own('kiro', 'Kiro', '.kiro', 'KIRO_HOME'),
];

export const AGENT_IDS: readonly string[] = AGENTS.map((agent) => agent.id);

/** The name an agent id is shown by (a connection label, a message); an unknown id is shown as it is. */
export const agentLabel = (id: string): string => AGENTS.find((agent) => agent.id === id)?.label ?? id;
