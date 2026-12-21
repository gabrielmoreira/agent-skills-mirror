---
name: understand-domain
description: Extract business domain knowledge from a codebase and generate an interactive domain flow graph. Works standalone (lightweight scan) or derives from an existing /understand knowledge graph.
argument-hint: "[--full]"
---

# /understand-domain

Extracts business domain knowledge — domains, business flows, and process steps — from a codebase and produces an interactive horizontal flow graph in the dashboard.

## How It Works

- If a knowledge graph already exists (`.ua/knowledge-graph.json`, or the legacy `.understand-anything/knowledge-graph.json` when that directory is present), derives domain knowledge from it (cheap, no file scanning)
- If no knowledge graph exists, performs a lightweight scan: file tree + entry point detection + sampled files
- Use `--full` flag to force a fresh scan even if a knowledge graph exists

## Instructions

### Phase 0: Resolve `PROJECT_ROOT`

Set `PROJECT_ROOT` to the current working directory.

**Preserve the requested source.** Keep `PROJECT_ROOT` at the requested worktree or subdirectory for every source read, graph lookup, Git metadata read, and publication. Do not replace it with the main checkout. After successful publication, export the worktree's artifacts into a separate durable archive using the preservation helper in Phase 5.

Use `$PROJECT_ROOT` (not the bare CWD) for every reference to "the current project" / `<project-root>` in subsequent phases.

**Resolve the data directory `$UA_DIR`.** All Understand-Anything artifacts live in the project's data directory. Resolve it once, now that `$PROJECT_ROOT` is known, and reuse `$UA_DIR` for every read and write in later phases:
```bash
UA_DIR="$PROJECT_ROOT/$([ -d "$PROJECT_ROOT/.understand-anything" ] && echo .understand-anything || echo .ua)"
```
This keeps the legacy `.understand-anything/` directory when it already exists (existing projects keep working with no migration) and uses the new `.ua/` otherwise. Because each phase may run in a fresh shell, carry `$UA_DIR` forward like `$PROJECT_ROOT`, re-resolving it with the line above if a later command block needs it.

**Important:** do **not** assume the plugin root is simply two directories above the skill path string. In many installations `~/.agents/skills/understand-domain` is a symlink into the real plugin checkout. Prefer runtime-provided plugin roots first (for Claude), then fall back to universal symlinks, skill symlink resolution, and common clone-based install paths.

Resolve the plugin root like this. Substitute `<SKILL_DIR>` with this skill's directory (the base directory your platform reported when loading this skill) — this is how plugin installs with no fixed location, such as Devin's, are found:

```bash
SKILL_DIR_RELATIVE=$(cd -P "<SKILL_DIR>" 2>/dev/null && cd ../.. && pwd || echo "")
SKILL_REAL=$(realpath ~/.agents/skills/understand-domain 2>/dev/null || readlink -f ~/.agents/skills/understand-domain 2>/dev/null || echo "")
SELF_RELATIVE=$([ -n "$SKILL_REAL" ] && cd "$SKILL_REAL/../.." 2>/dev/null && pwd || echo "")
COPILOT_SKILL_REAL=$(realpath ~/.copilot/skills/understand-domain 2>/dev/null || readlink -f ~/.copilot/skills/understand-domain 2>/dev/null || echo "")
COPILOT_SELF_RELATIVE=$([ -n "$COPILOT_SKILL_REAL" ] && cd "$COPILOT_SKILL_REAL/../.." 2>/dev/null && pwd || echo "")

PLUGIN_ROOT=""
for candidate in \
  "${CLAUDE_PLUGIN_ROOT}" \
  "${DEVIN_PLUGIN_ROOT}" \
  "$SKILL_DIR_RELATIVE" \
  "$HOME/.understand-anything-plugin" \
  "$SELF_RELATIVE" \
  "$COPILOT_SELF_RELATIVE" \
  "$HOME/.codex/understand-anything/understand-anything-plugin" \
  "$HOME/.opencode/understand-anything/understand-anything-plugin" \
  "$HOME/.pi/understand-anything/understand-anything-plugin" \
  "$HOME/understand-anything/understand-anything-plugin"; do
  if [ -n "$candidate" ] && [ -f "$candidate/package.json" ] && [ -f "$candidate/pnpm-workspace.yaml" ]; then
    PLUGIN_ROOT="$candidate"
    break
  fi
done

if [ -z "$PLUGIN_ROOT" ]; then
  echo "Error: Cannot find the understand-anything plugin root."
  echo "Checked:"
  echo "  - ${CLAUDE_PLUGIN_ROOT:-<unset CLAUDE_PLUGIN_ROOT>}"
  echo "  - ${DEVIN_PLUGIN_ROOT:-<unset DEVIN_PLUGIN_ROOT>}"
  echo "  - ${SKILL_DIR_RELATIVE:-<unresolved path derived from the skill directory>}"
  echo "  - $HOME/.understand-anything-plugin"
  echo "  - ${SELF_RELATIVE:-<unresolved path derived from ~/.agents/skills/understand-domain>}"
  echo "  - ${COPILOT_SELF_RELATIVE:-<unresolved path derived from ~/.copilot/skills/understand-domain>}"
  echo "  - $HOME/.codex/understand-anything/understand-anything-plugin"
  echo "  - $HOME/.opencode/understand-anything/understand-anything-plugin"
  echo "  - $HOME/.pi/understand-anything/understand-anything-plugin"
  echo "  - $HOME/understand-anything/understand-anything-plugin"
  echo "Make sure the plugin is installed correctly."
  exit 1
fi
```

Use `$PLUGIN_ROOT` for every reference to agent definitions in subsequent phases.

Run `node "$PLUGIN_ROOT/scripts/check-core-build.mjs"` before reading or generating analysis artifacts. A failed check stops this invocation; follow its rebuild diagnostic and require a successful check before restarting. Existing compiled files alone do not establish that the installed core matches the source.

### Phase 1: Detect Existing Graph

1. Check if `$UA_DIR/knowledge-graph.json` exists
2. If it exists AND `--full` was NOT passed, check freshness before deriving from it:
   - Read `project.gitCommitHash` from the graph metadata as `GRAPH_COMMIT_RAW`. Change to `$PROJECT_ROOT`, resolve it as a commit before using it in any Git diff, compare the resolved commit with `git rev-parse HEAD`, and inspect project-scoped committed and working-tree changes:
     ```bash
     GRAPH_COMMIT=$(git rev-parse --verify --end-of-options "${GRAPH_COMMIT_RAW}^{commit}" 2>/dev/null)
     git rev-parse HEAD
     git diff --name-only "$GRAPH_COMMIT" HEAD -- .
     git diff --cached --name-only -- .
     git diff --name-only -- .
     git ls-files --others --exclude-standard -- .
     ```
   - The `-- .` pathspec is required: commits that only touch a sibling monorepo project must not make this graph stale. A hash mismatch alone is not stale when the project diff is empty.
   - Ignore the selected data directory (`.ua/` or legacy `.understand-anything/`) in every command's output because it contains generated graph artifacts, not project source drift.
   - If the committed diff or any working-tree command reports project files, warn that domain extraction may omit those changes. Suggest: Run `/understand` to refresh the knowledge graph.
   - Run the commit diff only when `GRAPH_COMMIT_RAW` resolves successfully. If the graph commit or Git metadata is missing, invalid, or unavailable, give a brief best-effort warning and continue instead of blocking.
3. After that preflight, proceed to Phase 3 (derive from graph).
4. Otherwise, proceed to Phase 2 (lightweight scan). When `--full` is used, skip this preflight because the command performs a fresh scan instead of consuming the existing graph.

### Phase 2: Lightweight Scan (Path 1)

The preprocessing script does NOT produce a domain graph — it produces **raw material** (file tree, entry points, exports/imports) so the domain-analyzer agent can focus on the actual domain analysis instead of spending dozens of tool calls exploring the codebase. Think of it as a cheat sheet: cheap Python preprocessing → expensive LLM gets a clean, small input → better results for less cost.

1. Run the preprocessing script bundled with this skill, passing `$PROJECT_ROOT` from Phase 0:
   ```
   python ./extract-domain-context.py "$PROJECT_ROOT"
   ```
   This outputs `$UA_DIR/intermediate/domain-context.json` containing:
   - File tree (respecting `.gitignore`)
   - Detected entry points (HTTP routes, CLI commands, event handlers, cron jobs, exported handlers)
   - File signatures (exports, imports per file)
   - Code snippets for each entry point (signature + first few lines)
   - Project metadata (package.json, README, etc.)
2. Read the generated `domain-context.json` as context for Phase 4
3. Proceed to Phase 4

### Phase 3: Derive from Existing Graph (Path 2)

Read `$PLUGIN_ROOT/skills/graph-retrieval.md`. For focused questions about an
entry point, entity, or business rule while deriving domains, run
`node "$PLUGIN_ROOT/scripts/query-graph.mjs" --project "$PROJECT_ROOT" --
"<question>"`. Include freshness warnings and pass relevant retrieved evidence,
`PROJECT_ROOT`, and `PLUGIN_ROOT` to the domain analyzer along with the complete
graph context below. A ranked query does not establish domain coverage.

1. Read `$UA_DIR/knowledge-graph.json`
2. Format the graph data as structured context:
   - All nodes with their types, names, summaries, and tags
   - All edges with their types (especially `calls`, `imports`, `contains`)
   - All layers with their descriptions
   - Tour steps if available
3. This is the context for the domain analyzer — no file reading needed
4. Proceed to Phase 4

### Phase 4: Domain Analysis

1. Read the domain-analyzer agent prompt from `$PLUGIN_ROOT/agents/domain-analyzer.md`
2. Dispatch a subagent with the domain-analyzer prompt + the context from Phase 2 or 3
3. The agent writes its output to `$UA_DIR/intermediate/domain-analysis.json`

### Phase 5: Validate and Save

1. Keep the generated candidate at `$UA_DIR/intermediate/domain-analysis.json`. The compiled-core preflight in Phase 0 must have succeeded; a missing or stale build stops publication without changing the candidate or baseline.
2. Publish through the bundled helper:
   ```bash
   node "$PLUGIN_ROOT/skills/understand-domain/domain-curation.mjs" apply \
     --dir "$UA_DIR" --root "$PROJECT_ROOT" \
     --input "$UA_DIR/intermediate/domain-analysis.json" \
     --note "capture before /understand-domain"
   ```
   The helper validates the candidate and the current saved files using the core schema, checks hierarchy and reference integrity, captures pending manual edits, and merges them with the candidate. Only the helper writes `domain-graph.json`, `domain-graph.generated.json`, and `domain-curated.json`. Keep the live graph intact until this command succeeds.
3. If the command fails, stop publication and keep the candidate and all existing files. Correct the reported input or reference problem before retrying. A pending transaction requires the recovery procedure below. Do not continue to cleanup or dashboard launch after failure.
4. Report the successful result, including:
   - `adoptedLegacy`: an existing graph had no generated baseline. Its complete contents are protected as curated analysis, including existing project metadata. The fresh generated baseline is saved separately for review.
   - `possibleDuplicates`: generated flows or domains may describe a curated node under another ID. Keep both until a person reconciles their identities.
   - `needsReview`: a protected code location is missing, outside the project, or beyond the current file length. Preserve the node and its `needs-review` tag.
   - `backup`: a durable transaction record containing the exact previous and newly published files.
5. After successful publication, run `node "$PLUGIN_ROOT/scripts/preserve-worktree-artifacts.mjs" "$PROJECT_ROOT"`. For a linked worktree, report the immutable archive path under Git's common directory. It survives worktree removal without replacing the main checkout's graph. If preservation fails, report the error and keep the worktree and published files intact. Then clean up `$UA_DIR/intermediate/domain-analysis.json` and `$UA_DIR/intermediate/domain-context.json`.

### Curated analysis (manual deep dives)

Locate the relevant domain, flow, or step with
`node "$PLUGIN_ROOT/scripts/query-graph.mjs" --project "$PROJECT_ROOT" --graph domain -- "<question>"`.
Then run the same helper with `--mode explain -- "<node-id>"` for its complete
neighborhood. Use these IDs and relationships as evidence when editing, and
apply the curation commands below to preserve ownership.

Manual improvements are stored in `$UA_DIR/domain-curated.json` together with the generated baseline, the last published graph, field edits, deletions, and ownership information:

- After editing `domain-graph.json`, run `node "$PLUGIN_ROOT/skills/understand-domain/domain-curation.mjs" capture --dir "$UA_DIR" --root "$PROJECT_ROOT" --note "<what changed>"`. Phase 5 also captures pending edits automatically. The first capture can adopt a graph without a baseline.
- A capture records changes since the last published graph. Repeated captures leave generated fields under generator control. Curated fields, nested metadata, removed fields, deleted nodes, and deleted edges survive later regenerations. Restoring an edited value to the current generated baseline releases that edit.
- List fields retain manual additions, removals, and ordering while accepting new generated items. Removal records survive a generator temporarily omitting an item.
- Editing a flow or its step membership protects its full ordered step list and step contents. Editing an individual step protects its parent flow, domain, and connecting edges. Curated edges retain their endpoints. Generation cannot silently discard these references.
- `node "$PLUGIN_ROOT/skills/understand-domain/domain-curation.mjs" status --dir "$UA_DIR"` reports ownership and whether the live graph matches the last publication. Repeating `apply` without a candidate is a no-op when it is already published; new generated output must use `--input`.
- Commit `domain-graph.json`, `domain-graph.generated.json`, and `domain-curated.json` together. The baseline copy must match the baseline stored in curated state. Keep `.domain-curation-history/` while its backups are needed; the helper does not automatically delete history.

### Interrupted publication

The helper stages all three files in `.domain-curation-transaction/`, writes each through a synced temporary file and rename, and publishes `domain-graph.json` last. Dashboard and viewer readers consume this complete graph file and see either the previous graph or the new graph. Commands that require the full curation state refuse to run while a transaction is pending.

After the original publication process has stopped, complete a pending transaction with:

```bash
node "$PLUGIN_ROOT/skills/understand-domain/domain-curation.mjs" recover --dir "$UA_DIR"
```

Recovery accepts files matching the recorded previous or next contents. If a person has edited a file since staging, recovery stops and preserves that edit and the transaction record. Preserve and reconcile the edit before retrying recovery. A successful transaction moves into `.domain-curation-history/` with its complete before and after contents. Corrupt JSON, unsupported state versions, and inconsistent baselines require repair of the saved files; they are never treated as absent curation.

### Phase 6: Launch Dashboard

1. Auto-trigger `/understand-dashboard` to visualize the domain graph
2. The dashboard will detect `domain-graph.json` and show the domain view by default
3. Answer domain follow-up questions using `scripts/query-graph.mjs --graph domain`
   as described in `skills/graph-retrieval.md`; the domain query works even when
   no structural graph exists.
