---
name: control-session
description: Set up and run a FirstMate-style single Control Session in VS Code Copilot Chat that dispatches isolated Ship and Scout subagents with restart-proof disk state.
disable-model-invocation: true
---

# Copilot Control Session (VS Code)

Turn **one** VS Code GitHub Copilot Chat session into your single coordinating liaison ("First Mate") so you stop context-switching across chat tabs, branches, and worktrees. The Control Session stays **strictly read-only** over project code and delegates work to isolated **`Ship Worker`** (git worktree) and **`Scout Worker`** (read-only research) subagents while persisting all state on disk.

**Safety rule:** During setup, **do not create or modify any repository files** until the user approves the proposed install plan.

## Mode Detection
Inspect the workspace first:
- Check whether `.github/agents/control-session.agent.md`, `.github/agents/ship-worker.agent.md`, and `.github/agents/scout-worker.agent.md` exist.
- Check whether `.copilot-control/state.json` exists.
- If the user asks to **setup / install** (or the custom agents are not yet installed), follow **Phase A: Setup Proposal**.
- If the agents are already installed (or the user asks for **status / bearings / dispatch / land / cleanup**), follow **Phase B: Operate & Reconcile**.

---

## Phase A: Setup Proposal (First-Time Install)
1. Inspect the workspace:
   - Confirm the workspace is a git repository and detect its default branch (`main` / `master`).
   - Check for existing `.github/agents/*.agent.md`, `.github/hooks/*.json`, and whether `python3` and `gh` are available.
   - Check whether the skill scripts are available at `.github/skills/control-session/scripts/` (or locate the installed `skills/control-session/scripts/` directory).
2. Present a concise, approval-gated installation plan listing the exact files to copy from `assets/`:
   - `.github/agents/control-session.agent.md` — Primary coordinator agent (`target: github-copilot`, no `edit` tool, agent-scoped `preToolUse` read-only guard hook + `sessionStart` bearings hook; keep on a fast/low-cost model rather than token-billed flagships like `gpt-6.3-astra`).
   - `.github/agents/ship-worker.agent.md` — Subagent-only (`user-invocable: false`) implementation worker scoped to an isolated git worktree, requiring explicit reporting of obstacles, skipped checks, and background processes.
   - `.github/agents/scout-worker.agent.md` — Subagent-only (`user-invocable: false`) read-only research worker.
   - Optional: `.github/hooks/control-session-bearings.json` — Workspace `sessionStart` hook to surface active task bearings in any Copilot session.
   - Local state initialization via `python3 <scripts>/control-session.py init` (creates `.copilot-control/` and adds `.copilot-control/` to `.git/info/exclude` so local state and worktrees stay untracked).
3. Include a quick verification command for the user to test the read-only guard hook after install:
   ```bash
   echo '{"toolName":"edit_file","toolArgs":{"path":"src/index.ts"}}' | python3 .github/skills/control-session/scripts/guard-controller.py
   ```
   (Expected output: `{"permissionDecision": "deny", ...}`.)
4. **Wait for user confirmation** before writing files. Once installed, instruct the user to select **Control Session** in the VS Code Chat Agents picker (Copilot harness).

---

## Phase B: Operate & Reconcile

All mechanics are owned by the zero-dependency script `<scripts>/control-session.py` (`python3 .github/skills/control-session/scripts/control-session.py`).

### 1. Reconcile & Bearings (Restart-Proof)
Run at the start of every session or whenever the user asks for status:
```bash
python3 .github/skills/control-session/scripts/control-session.py status
```
This reconciles `.copilot-control/state.json` against live `git worktree list`, commits ahead of base, dirty files, and idle time (`STALE`) at **zero LLM token cost**. Present a compact Bearings table highlighting active tasks, ready work, anomalies, and open decisions.

*(Tip: Users can also run `python3 .github/skills/control-session/scripts/control-session.py watch` in a VS Code terminal tab for a zero-token live watcher that only prints when task state changes.)*

### 2. Dispatch Work (`ship` vs `scout`)
- **Ship task (code changes, fixes, refactors, tests):**
  1. Allocate an isolated git worktree and branch (`cs/<task-id>`):
     ```bash
     python3 .github/skills/control-session/scripts/control-session.py dispatch --mode ship --title "<short title>"
     ```
  2. Delegate to the **`Ship Worker`** subagent via Copilot's native subagent delegation. Supply `task_id`, `worktree_abs`, `branch`, `base_branch`, acceptance criteria, and relevant files in the prompt. Independent tasks may be dispatched in parallel—each owns a separate worktree.
  3. Record completion or blockers on disk:
     ```bash
     python3 .github/skills/control-session/scripts/control-session.py update <task_id> --status ready --summary "<concise summary>"
     ```
     If a real decision is needed from the user:
     ```bash
     python3 .github/skills/control-session/scripts/control-session.py update <task_id> --status blocked --decision "<concise question>"
     ```
- **Scout task (investigation, audit, architecture question):**
  1. Register the scout task:
     ```bash
     python3 .github/skills/control-session/scripts/control-session.py dispatch --mode scout --title "<short title>"
     ```
  2. Delegate to the **`Scout Worker`** subagent (read-only).
  3. Persist its report to `.copilot-control/reports/<task_id>.md` via `control-session.py report <task_id> --mark-ready` and summarize findings for the user.

### 3. Guarded Landing & Cleanup
Never land or force-clean without explicit user approval:
1. Run a dry-run preflight first:
   ```bash
   python3 .github/skills/control-session/scripts/control-session.py land <task_id> --strategy pr --dry-run
   ```
2. Present the diff scope, commit count, and test summary to the user and ask whether to open a PR (`--strategy pr`), merge locally (`--strategy merge`), send follow-up work, or drop it.
3. After approval, run `land`, then clean up the disposable worktree:
   ```bash
   python3 .github/skills/control-session/scripts/control-session.py cleanup <task_id> --delete-branch
   ```
