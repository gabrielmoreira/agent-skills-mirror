---
name: copilot-doctor
description: Run a full GitHub Copilot workspace checkup covering instruction footprint, skill/agent frontmatter, applyTo globs, hooks, MCP config, and AI-Credit waste.
disable-model-invocation: true
---

# Copilot Doctor

Diagnose the repository's GitHub Copilot setup for configuration errors, always-on context bloat, AI-Credit waste, and migration gaps. **Do not edit any files**—output a diagnostic report with concrete proposed fixes.

## Step 1: Inventory All Copilot Surfaces
Scan the repository (and user-level config if the user asked to include global) for:
- **Always-on instructions & memory:** `.github/copilot-instructions.md`, root `AGENTS.md`, any `.github/instructions/*.instructions.md` with `applyTo: "**/*"` or `applyTo: "**"`, plus `CLAUDE.md` and saved memory files (`MEMORY.md`, `.claude/memory/**`, Copilot memory files) if present.
- **Path-scoped instructions:** `.github/instructions/**/*.instructions.md` and nested `**/AGENTS.md`.
- **Agent skills:** `.github/skills/**/SKILL.md` and `.claude/skills/**/SKILL.md`.
- **Legacy prompt files:** `.github/prompts/**/*.prompt.md` (note: deprecated in VS Code's Copilot harness in favor of `SKILL.md`).
- **Custom agents:** `.github/agents/**/*.agent.md`.
- **Hooks:** `.github/hooks/*.json` and referenced scripts.
- **MCP config:** `.vscode/mcp.json` or repo-level MCP configuration files (inspect server names/structure only—never print tokens, headers, or `env` secret values).
- **Cloud agent setup:** `.github/workflows/copilot-setup-steps.yml` (if present).

## Step 2: Run Diagnostic Checks

### 1. Always-On Context & AI-Credit Footprint
- Measure total lines, bytes, and approximate words/tokens loaded on **every turn** (`copilot-instructions.md` + root `AGENTS.md` + any global-glob `.instructions.md` + always-loaded memory files + all `SKILL.md` frontmatter names/descriptions), including a **per-skill context cost breakdown** so oversized descriptions stand out.
- Flag always-on instruction or memory files that exceed **~200 lines or 25 KB**, or that are bloated with stack-specific rules that should move to path-scoped `.instructions.md` or on-demand skills.
- Flag `SKILL.md` files missing `disable-model-invocation: true` when they are clearly manual workflows (audits, releases, migrations) that shouldn't auto-trigger.

### 2. Frontmatter & Schema Validity
- **`SKILL.md`:** Verify valid YAML frontmatter, `name` matches the parent directory name, and `description` is concise (not a multi-paragraph dump or long list of synonym phrases).
- **`.instructions.md`:** Verify `applyTo` is present and valid glob syntax. Test whether each glob matches **at least one file** in the repo; flag dead globs and ambiguous overlaps between two `.instructions.md` files.
- **`.agent.md`:** Verify `name`, `description`, `tools`, and `model` fields. Flag overly broad tool access on read-only agents (e.g., edit/terminal tools on a reviewer) and expensive token-billed flagship model pins (e.g., `gpt-6.3-astra`, `claude-opus-5-6`) on simple search/read subagents.
- **`.github/hooks/*.json`:** Verify valid JSON, `"version": 1`, recognized hook events (`sessionStart`, `preToolUse`, `postToolUse`, `errorOccurred`), and that referenced script paths exist and are executable.

### 3. Harness & Multi-Tool Hygiene
- **Local → Copilot harness migration:** List any `.github/prompts/*.prompt.md` files that don't have a corresponding `.github/skills/<name>/SKILL.md` (or that duplicate one).
- **Duplicate/competing configs:** Check if both `copilot-instructions.md` and `AGENTS.md` (or `CLAUDE.md`) exist and whether they duplicate or diverge on core repo facts.
- **Deprecated model/runtime settings:** If the repo includes OpenAI/Codex or agent runtime configs targeting `gpt-6.3-astra`, flag unsupported legacy settings (`reasoning.mode: "pro"`, `service_tier: "ultrafast"`, or combining `persistent` mode with a fixed `reasoning.effort`) and stale `gpt-6.2-astra` pins.
- **MCP server bloat:** If `.vscode/mcp.json` configures many always-on MCP servers, note which ones look unused or could be scoped to specific custom agents to save AI Credits.

### 4. Cloud Agent Readiness (Quick Check)
- If the repo uses GitHub Copilot Cloud Agent (or has `.github/workflows/copilot-setup-steps.yml`), check that the setup workflow installs dependencies and matches the repo's actual package manager/runtime versions.

## Step 3: Output the Checkup Report
Present a scannable report:
1. **Health Summary:** Table of discovered surfaces, counts, and estimated always-on token footprint.
2. **Issues by Severity:**
   - **Errors** (broken YAML/JSON, mismatched skill folder name, missing hook script, dead `applyTo` glob)
   - **Warnings** (always-on bloat, legacy `.prompt.md` files, over-broad agent tools, expensive subagent model pins, competing instruction files)
   - **Info** (clean areas, optional optimizations)
3. **Recommended Next Steps:** Prioritized list of fixes, noting when `/prompt-audit` (for line-by-line instruction quality) or `/hooks-setup` (for deterministic guardrails) should be run next.

Wait for the user's confirmation before applying any fixes.
