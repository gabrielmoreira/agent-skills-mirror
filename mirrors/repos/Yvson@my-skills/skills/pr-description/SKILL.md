---
name: pr-description
description: Write a complete GitHub pull request description (summary, changes, testing, linked issues, checklist) from the branch diff. Use when the user asks to "write the PR description", "draft a PR body", "prepare this PR for review", or is about to open a pull request.
metadata:
  namespace: github
  topic: pr-description
---

# PR Description

Write a paste-ready pull request body from the actual diff (`git diff <base>...HEAD` + commit log). Output **only** the Markdown body, plus a suggested PR title on the first line when asked.

## Title

Conventional-commit style when the repo uses it: `feat(scope): short imperative summary` (≤ 72 chars). Otherwise mirror recent PR titles in the repo.

## Body template

```markdown
## Summary

<2–3 sentences: what this PR does and why. Link the issue: Closes #<n>.>

## Changes

- <user-visible or architectural change, grouped by area>
- <change>

## Testing

- [ ] <command/test run> — <result>
- [ ] <manual check performed>

## Screenshots / recordings

<before/after or "N/A — no UI change">

## Checklist

- [ ] Tests added/updated where behavior changed
- [ ] Docs updated (README/CHANGELOG/ADR) where needed
- [ ] No secrets, debug output, or commented-out code
- [ ] Backward-compatible, or migration noted under Summary
```

## Rules

- **Read the diff first.** Every bullet must trace to a real hunk; never summarize from commit subjects alone.
- **Testing section lists only what was actually run**, with real results. Unrun checks stay unchecked — never fabricate green tests.
- Link issues with closing keywords (`Closes #123`, `Refs #123`) on their own line in Summary.
- Call out breaking changes, migrations, and rollout risks explicitly under Summary — reviewers must not discover them in the diff.
- Omit the Screenshots section for non-UI PRs (or write `N/A`).
- If the repo has a PR template (`.github/pull_request_template.md`), mirror its headings instead.
- No preamble, no "here's a draft" — output the body only.
