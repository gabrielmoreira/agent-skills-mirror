---
name: plugin-authoring
description: "Author and publish portable Agent Plugins 1.0 and multi-harness plugin marketplaces (GitHub Copilot CLI, Copilot app, VS Code, Claude, Codex, and Agent Skills). Use when asked to create a plugin, package skills, add a marketplace, write plugin.json or marketplace.json, or distribute cross-harness agent customizations."
---

# Plugin & Marketplace Authoring

Use these conventions when packaging reusable skills and prompts across
compatible agent harnesses — including **GitHub Copilot CLI**, the **GitHub
Copilot app**, **Visual Studio Code**, **Claude** (Claude Code CLI and Cowork /
desktop), **OpenAI Codex**, and other Agent Skills-compatible clients.

## Agent Plugins 1.0 vs. legacy Copilot manifests

Prefer **Agent Plugins 1.0** for every focused or single-directory plugin. It
declares a closed schema (`https://agent-plugins.org/schemas/1.0.0/plugin.schema.json`)
and discovers portable components from fixed locations rather than custom path
fields:

- **Skills:** `<plugin-root>/skills/<skill-name>/SKILL.md` (automatic discovery;
  do not put a `"skills"` field in an Agent Plugins 1.0 manifest).
- **MCP servers:** `<plugin-root>/mcp.json` (with matching `$schema`).
- **Client-specific components:** reverse-domain namespace directories such as
  `com.github.copilot/` (`agents/`, `commands/`, `rules/`, `hooks/hooks.json`,
  `lsp.json`) and optional `extensions` map in `plugin.json`. Clients ignore
  namespaces they do not support.
- **Allowed top-level `plugin.json` fields:** `$schema`, `name`, `version`,
  `description`, `author`, `homepage`, `repository`, `license`, `keywords`,
  `extensions`. Legacy fields such as `skills` and `readme` are disallowed;
  `README.md` stays at the plugin root by convention.
- **Name constraints:** 1–64 chars, lowercase ASCII letters/digits/hyphens/
  periods, alphanumeric start and end, no `--` or `..`.

Reserve the **legacy Copilot plugin manifest** (omitting `$schema` and keeping
explicit `"skills": [...]` paths) only when a root aggregate plugin must point
to multiple subdirectory skill roots without creating a root `skills/`
directory. Adding an Agent Plugins `$schema` to a legacy multi-path manifest
disables custom `skills` paths and silently drops those skills.

## Single-plugin repository

```text
repository/
├── plugin.json
├── README.md
├── CHANGELOG.md
└── skills/
    └── example-skill/
        ├── SKILL.md
        └── example.prompt.md
```

Example Agent Plugins 1.0 `plugin.json`:

```json
{
  "$schema": "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json",
  "name": "example-plugin",
  "description": "Focused description of the plugin",
  "version": "1.0.0",
  "author": {
    "name": "Example Author",
    "url": "https://github.com/example"
  },
  "homepage": "https://example.github.io/example-plugin/",
  "repository": "https://github.com/example/example-plugin",
  "license": "MIT",
  "keywords": ["copilot", "example"]
}
```

Install directly from GitHub:

```text
copilot plugin install owner/repository
```

## Multi-plugin & cross-harness marketplace

Use a marketplace when one repository contains several independently versioned
plugins:

```text
repository/
├── .github/
│   └── plugin/
│       ├── marketplace.json        # Canonical catalog (Copilot CLI, Copilot app, VS Code)
│       ├── example-copilot/
│       │   ├── plugin.json         # Agent Plugins 1.0 manifest
│       │   ├── README.md
│       │   └── skills/
│       └── example-authoring/
│           ├── plugin.json         # Agent Plugins 1.0 manifest
│           ├── README.md
│           └── skills/
├── .claude-plugin/
│   └── marketplace.json            # Generated cross-harness catalog (Claude, Codex, npx skills)
└── README.md
```

Each focused plugin source directory MUST be self-contained (`skills/<name>/SKILL.md`
inside that plugin root).

### Publishing `.claude-plugin/marketplace.json` without duplicating skills

Keep `.github/plugin/marketplace.json` and each focused `plugin.json` as the
single source of truth, and generate `.claude-plugin/marketplace.json` with a
deterministic sync script:

- List every focused plugin using `./`-prefixed forward-slash relative `source`
  paths (e.g., `"./.github/plugin/example-authoring"`), required by both Claude
  Code and `npx skills`.
- Mirror `name`, `owner`, `metadata`, and each plugin's `name`, `description`,
  `version`, `source`, `author`, `license`, `keywords`, and optional
  `homepage`/`repository`.
- **Omit any legacy root aggregate entry (`source: "."`)** from
  `.claude-plugin/marketplace.json` so `npx skills` does not scan duplicate
  skills and every entry has a clean single `skills/` root.
- **Do not add per-plugin `.claude-plugin/plugin.json` files** when the
  marketplace entry already carries the plugin metadata — omitting them avoids
  conflicting manifests and duplicate-version warnings in `claude plugin validate`.
- Copilot CLI checks `.github/plugin/marketplace.json` before
  `.claude-plugin/marketplace.json`, so publishing both catalogs does not shadow
  Copilot CLI installs.

### Multi-surface installation patterns

- **GitHub Copilot CLI:** `copilot plugin marketplace add owner/repository`,
  `copilot plugin marketplace browse <marketplace>`,
  `copilot plugin install <plugin>@<marketplace>` (or direct subdirectory
  `copilot plugin install owner/repository:.github/plugin/<plugin>`).
- **GitHub Copilot app & VS Code:** register the marketplace repository and
  install focused Agent Plugins 1.0 packages.
- **Claude (Claude Code CLI & Cowork / desktop):**
  `claude plugin marketplace add owner/repository` and
  `claude plugin install <plugin>@<marketplace>` (or **Add → Add marketplace**
  in Cowork).
- **OpenAI Codex & Agent Skills installers:** `.claude-plugin/marketplace.json`
  enables Codex legacy marketplace discovery and structured
  `npx skills add owner/repository` listing without duplicating `SKILL.md`.

Example canonical `.github/plugin/marketplace.json`:

```json
{
  "name": "example-skills",
  "owner": { "name": "Example Author" },
  "metadata": {
    "description": "Example public agent skills plugins",
    "version": "1.0.0"
  },
  "plugins": [
    {
      "name": "example-copilot",
      "description": "Copilot workflow skills",
      "version": "1.0.0",
      "source": ".github/plugin/example-copilot"
    }
  ]
}
```

## Skills

Every `SKILL.md` begins with valid YAML frontmatter:

```markdown
---
name: example-skill
description: "Specific capability and trigger phrases. Use when asked to..."
---
```

Rules:

- Use lowercase kebab-case skill names (1–64 chars, `^[a-z0-9]+(?:-[a-z0-9]+)*$`)
  matching the parent directory name.
- Keep `description` non-empty, ≤ 1,024 characters, and specific enough for
  automatic discovery across harnesses.
- Include executable patterns, failure modes, and examples.
- Keep organization-specific endpoints, credentials, and private tooling out of
  public skills.
- Prompt templates use `.prompt.md` with a frontmatter `description`; harnesses
  that do not load `.prompt.md` safely ignore them.

## In-repository discovery (optional)

Copilot CLI automatically discovers workspace-local skills under `.github/skills/`.
In a multi-plugin marketplace repository, this directory is **optional**:

- **With symlinks:** create `.github/skills/<skill>` symlinks pointing to each
  skill's owning plugin when contributors want automatic in-repo skill loading
  without installing the marketplace, and validate symlink targets in CI.
- **Windows tradeoff:** on Windows clones without Developer Mode enabled or
  `git config core.symlinks true`, Git symlinks check out as plain-text pointer
  files rather than working directory links.
- **Symlink-free alternative:** omit `.github/skills/` and test or consume local
  changes with `copilot plugin marketplace add .` and
  `copilot plugin marketplace browse <marketplace>` (or
  `copilot plugin install .:.github/plugin/<plugin>`), which works identically
  across Windows, macOS, and Linux without symlink prerequisites.

## Versioning

- Version each focused plugin independently.
- Keep a plugin's `plugin.json` version synchronized with its marketplace entry.
- Change marketplace `metadata.version` only when the catalog structure changes.
- Update the owning plugin README and repository changelog for every release.
- Use semantic versioning and immutable release tags.

## Hooks (lifecycle plugins)

Plugins can ship lifecycle **hooks** that run a command on agent events
(session start/end, prompt submitted, pre/post tool use, error). These are
distinct from skills and have non-obvious loading rules:

- The Copilot CLI **plugin loader drops any `hooks` field in `plugin.json`**. A
  plain `copilot plugin install` (including a `_direct/` install) does **not**
  load hooks.
- File-based hooks live in `copilot-hooks.json` at the plugin root (Copilot CLI,
  camelCase events like `sessionStart`, `errorOccurred`). They load only when the
  CLI is started with `--plugin-dir` pointing at the plugin — i.e. via an
  **Agency-managed install**, or an in-repo workspace `<gitRoot>/.github/hooks/`.
- `${PLUGIN_ROOT}` (Copilot) / `${CLAUDE_PLUGIN_ROOT}` (Claude/VS Code) resolve to
  the installed plugin directory inside hook commands.
- Copilot CLI exposes no "your turn / done" hook event — `errorOccurred` is the
  only attention signal on that engine. Do not assume a completion hook exists.
- Keep hook launchers **fire-and-forget** so they never block the session; a
  hook must never surface a failure to the agent. `preToolUse` is awaited (it can
  carry a permission decision), so return immediately if you do not set one.

A hook plugin that "does nothing" is almost always a **loading** problem (installed
directly instead of via Agency / workspace hooks), not a bug in the hook script.

## Copilot CLI Extensions (`1.0.128+`, `joinSession()`)

Copilot CLI `1.0.128+` supports JavaScript **extensions** loaded from
`~/.copilot/extensions/<name>/extension.mjs` for local interactive sessions —
replacing fragile `--ui-server` scraping and external daemon dependencies for
companion tools (notifications, status indicators, local telemetry):

- **Automatic session attachment**: call `joinSession()` to attach to the
  active interactive session without launching a separate runtime or requiring
  `--ui-server` flags.
- **Live UI state & structured progress events**:
  - Call `session.rpc.ui.snapshot()` when a live snapshot of current UI state
    is needed.
  - Subscribe to `assistant.idle` and structured tool/subagent/compaction
    events using fields such as `toolCallId`, `toolName`, `toolTitle`,
    `agentDisplayName`, `agentName`, and `compactionAttemptId`.
- **Safe passive observation**: `joinSession()` defaults its permission handler
  to `no-result`, so passive companion extensions observe events without
  stealing permission prompts or interfering with the interactive TUI.
- **Privacy hygiene**: never read, log, or forward raw tool arguments in a
  companion extension, and scrub session titles, tool names, and intent text
  whenever message previews are disabled by the user.

## Validation checklist

1. Parse every JSON manifest.
2. Validate YAML frontmatter for every skill and prompt.
3. Confirm every marketplace source contains its own `plugin.json`.
4. Confirm manifest and marketplace versions match.
5. Scan the repository for secrets, private URLs, and internal-only tooling.
6. Install from a clean environment using both marketplace and direct-subdirectory syntax.
