---
name: commit-message
description: Generate a commit message (Conventional Commits by default) from the staged or unstaged diff, matching the repository's existing style. Use when the user asks to "commit", "write a commit message", "commit these changes", or wants a message for the current diff.
metadata:
  namespace: git
  topic: commit-message
---

# Commit Message

Generate the commit message from the actual diff (`git diff --staged`, or `git diff` when nothing is staged). Match the repo's existing style first (`git log --oneline -10`); default to Conventional Commits when no style is evident.

## Format

```
<type>(<scope>): <imperative summary ≤ 72 chars>

<body: what changed and why, wrapped at ~72 cols, only when the summary is not self-evident>

<footer: BREAKING CHANGE / issue refs when applicable>
```

Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`.

## Rules

- **Read the diff.** The type and scope must reflect the real change — a refactor that also fixes a bug is two commits or a `fix` with a note, never a vague `chore`.
- **Imperative mood** ("add", not "added"/"adds"). Summary ≤ 72 chars; scope is the affected area (`api`, `auth`, `ui`), omitted when the change is repo-wide.
- **Body explains why**, not what (the diff shows what). Include motivation, trade-offs, and migration notes for breaking changes.
- **Footer:** `BREAKING CHANGE: <what breaks + migration>` when applicable; `Closes #123` / `Refs #123` for linked issues.
- One logical change per commit. If the diff mixes unrelated changes, say so and propose splitting — do not paper over it with one message.
- Output **only** the message (ready to paste or commit). When asked to commit, stage the intended files, commit with the message, and include the `Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>` trailer unless told otherwise.
- Never commit secrets, `.env` files, or build artifacts — flag them instead of committing.
