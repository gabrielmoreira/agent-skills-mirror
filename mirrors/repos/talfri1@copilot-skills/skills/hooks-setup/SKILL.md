---
name: hooks-setup
description: Turn brittle prose guardrails from Copilot instruction files into deterministic GitHub Copilot Agent Hooks under .github/hooks/.
disable-model-invocation: true
---

# Copilot Agent Hooks Setup

Convert deterministic guardrails currently written as prose in your Copilot instructions into enforceable **GitHub Copilot Agent Hooks** (`.github/hooks/*.json`). **Do not create or edit any files** until the user approves the proposed hook plan.

## Why Hooks Beat Prose
Prompt instructions are advisory—models can forget a rule mid-session, push past soft prose warnings on long autonomous runs (e.g., GPT-6.3 Astra over-persistence), or encounter prompt injection in untrusted inputs. Deterministic rules (blocking edits to secrets/CI/hooks, stopping destructive or exfiltrating shell commands, auto-formatting modified files, logging sensitive tool calls) belong in `.github/hooks/` where the harness enforces them every time.

## Step 1: Scan for Hook Candidates
Read the repo's instruction files (`.github/copilot-instructions.md`, `.github/instructions/*.instructions.md`, `AGENTS.md`, `CLAUDE.md`) and existing `.github/hooks/*.json` (if any). Also check project tooling (`package.json`, `pyproject.toml`, `.pre-commit-config.yaml`, `Makefile`) for formatters and linters.

Identify rules that should be enforced deterministically:
- **`preToolUse` (block or gate before execution):**
  - Blocking edits/reads on sensitive paths (`.env*`, secrets, lockfiles, generated directories, production infra configs).
  - Blocking edits to self-governance, CI, and workspace security configs (`.github/workflows/**`, `.github/hooks/**`, `.vscode/settings.json`) unless explicitly approved.
  - Blocking destructive shell commands (`rm -rf`, `git push --force`, `git reset --hard`, `DROP TABLE`, production deploy scripts).
  - Gating outbound network / exfiltration commands (`curl`, `wget`, untrusted package installs) in workspaces that should not make arbitrary external requests.
- **`postToolUse` (automate after execution):**
  - Auto-running the repo's formatter or fast linter on edited files (e.g., `prettier`, `eslint`, `ruff`, `gofmt`).
  - Logging or auditing tool calls for compliance/debugging.
- **`sessionStart`:**
  - Checking required local tooling or surfacing environment reminders once at session start.

Skip judgment-based rules (architecture choices, naming style, design tradeoffs)—those belong in instructions, not hooks.

## Step 2: Design Minimal, Safe Hooks
Follow GitHub Copilot's hooks schema:
- Config lives in `.github/hooks/<name>.json` with `"version": 1` and a `"hooks"` object keyed by event (`sessionStart`, `preToolUse`, `postToolUse`, `errorOccurred`).
- Keep hook scripts small, fast, POSIX-compatible (under `.github/hooks/scripts/`), with zero external dependencies beyond what the repo already uses (`jq`, `python3`, `node`, or `bash`).
- Every `postToolUse` hook must be **fast** (< 2 seconds) and scoped to changed files only—never run a full-repo build or slow test suite on every tool call.
- Every `preToolUse` deny hook must print a clear, actionable reason so the agent knows *why* the action was blocked and what to do instead.

## Step 3: Present the Proposal
Output a concise plan for the user to approve:
1. **Candidate Rules Found:** Table mapping each prose rule (`file:line`) → proposed hook event (`preToolUse` / `postToolUse` / `sessionStart`) → enforcement action.
2. **Proposed Files:** Show the exact `.github/hooks/<name>.json` and any `.github/hooks/scripts/*` files to create.
3. **Instruction Cleanup:** Note which prose lines can be simplified once the hook is active (keep a short note explaining the guardrail so the agent doesn't repeatedly hit the hook).
4. **Validation Command:** Include a quick test command (e.g., validating JSON with `jq` and piping a sample tool-call payload into the script) to run after creation.

Wait for the user's confirmation before writing any files.
