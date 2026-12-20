---
name: git-conflict-resolver
description: Resolve Git merge/rebase conflicts step by step (identify conflicted files, understand both sides, edit markers, verify, continue/abort). Use when the user asks to "resolve this conflict", "merge conflict help", "rebase stuck", or pastes conflict markers.
metadata:
  namespace: git
  topic: conflict-resolver
---

# Git Conflict Resolver

Understand both sides before touching markers. Output **only** the Markdown resolution steps (plus resolved content when the user pastes conflicted files).

## Format

```markdown
## Conflict: `<file>`

**Ours (HEAD/current):** <what this side changed and why>
**Theirs (incoming):** <what that side changed and why>

**Resolution:** <merged result and the reasoning — keep both / take one / combine>

```<lang>
<resolved content without markers>
```

**Commands**
```bash
git add <file>
git status                 # confirm no unmerged paths remain
git merge --continue       # or: git rebase --continue
<run tests>
```

**Abort instead:** `git merge --abort` (or `git rebase --abort`) — <when to prefer this>
```

## Rules

- **Explain both sides first:** what each branch changed and why (from the diff/log when available). Blind marker deletion loses work.
- **Resolved content has no markers** (`<<<<<<<`, `=======`, `>>>>>>>`) and is syntactically complete. When both sides changed the same logic incompatibly, say so and propose the combined semantics instead of picking silently.
- **Verify before continue:** `git status` clean of unmerged paths + relevant tests run. Never claim tests passed unless run.
- **Abort is always an option:** show `merge --abort`/`rebase --abort` and when to use it (wrong direction, too tangled, need to rethink).
- **Rebase vs merge stated:** `continue`/`skip`/`abort` semantics differ — use the right verb for the operation in progress.
- No invented file contents: work from pasted markers/diffs; `<TODO>` placeholders for missing context.
