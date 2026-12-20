---
name: commit-and-push
description: Commit staged or unstaged changes and push to the remote branch with a repo-matching message, safety checks, and verification. Use when the user asks to "commit and push", "commit changes and push", "push my changes", or wants the full stage-commit-push flow done in one go.
metadata:
  namespace: git
  topic: commit-and-push
---

# Commit and Push

Stage intentionally, commit with a message matching repo history, push, and verify. Never commit secrets or unrelated changes silently.

## Procedure

1. **Inspect state first**
   ```bash
   git status --short
   git branch --show-current
   git log --oneline -5        # match existing message style
   git diff --stat             # unstaged scope
   git diff --staged --stat    # already-staged scope
   ```

2. **Safety checks (stop and report instead of committing when any fail)**
   - Secrets in the diff (`.env`, keys, tokens, passwords) → flag, do not commit; suggest `.gitignore` + rotation if already tracked.
   - Build artifacts / caches / editor files that should not be tracked → flag.
   - Detached HEAD, merge in progress, or unmerged paths → report state; do not improvise.
   - Unrelated changes mixed in → propose splitting into separate commits; commit only what the user asked for when they confirm scope.

3. **Stage intentionally**
   ```bash
   git add <intended paths>    # prefer explicit paths over `git add .`
   git status --short          # confirm exactly what will be committed
   ```

4. **Write the message** (see `commit-message` skill): match repo style from recent log; default Conventional Commits (`type(scope): imperative summary ≤72`). Body explains *why* when not self-evident. Include the trailer unless told otherwise:
   ```
   Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>
   ```

5. **Commit**
   ```bash
   git commit -m "<subject>" -m "<body>" -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
   ```

6. **Push**
   ```bash
   git push origin <current-branch>          # or: git push -u origin <branch> when no upstream
   ```
   - On rejection (non-fast-forward): `git pull --rebase` only when the user expects it / history is local; otherwise stop and report — never force-push without explicit instruction.

7. **Verify**
   ```bash
   git status -sb            # clean + in sync with origin
   git log --oneline -3      # new commit on top
   ```

## Report format

```markdown
Committed and pushed to `<remote>/<branch>`:

- **Commit:** `<short-sha>` — <subject>
- **Files:** <count> files, +<insertions>/−<deletions>
- **Verified:** working tree clean; `main` in sync with `origin/main`
```

## Rules

- **Explicit paths over `git add .`** — staging everything silently sweeps in unrelated work and secrets.
- **Never force-push, amend published commits, or rewrite history** without explicit user instruction.
- **Never commit secrets** — if found, stop, report the location (redacted), and recommend rotation + history purge.
- **Message matches history:** read recent log first; Conventional Commits only as default when no style is evident.
- **One logical change per commit:** mixed diffs get split proposals, not one vague message.
- **Verify the push landed** (`status -sb` in sync) before reporting success. Report failures honestly with the exact error.
