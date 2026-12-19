---
name: code-review-comment
description: Draft a constructive code-review comment (or review summary) on a diff — findings ordered by severity with file/line references and concrete suggestions. Use when the user asks to "review this PR", "write review comments", "leave feedback on this diff", or wants review notes for a pull request.
metadata:
  namespace: review
  topic: code-review-comment
---

# Code Review Comment

Write review feedback a maintainer can paste into GitHub. Ground every finding in the actual diff (`git diff`, PR files, or pasted code) with `path:line` references. Output **only** the comment Markdown.

## Format

```markdown
## Review summary

<1–2 sentences: overall verdict — approve / approve with nits / request changes — and the main reason.>

### 🔴 Blocking

- **`path/to/file.ts:42`** — <problem>. <concrete fix or alternative>.

### 🟡 Should fix

- **`path/to/file.ts:87`** — <problem>. <suggestion>.

### 💬 Nit / suggestion

- **`path/to/file.ts:12`** — <minor point>. Optional: <alternative>.

### ✅ Good

- <specific thing done well, worth keeping>
```

## Rules

- **Severity first.** Blocking = correctness, security, data loss, broken contract. Should-fix = bugs likely in edge cases, missing tests for changed behavior. Nit = style/naming — never block on nits.
- **Every finding cites `path:line`** and states the *why* (failure mode), then a concrete fix. No vague "consider refactoring".
- **Suggest, don't rewrite.** Offer the smallest correct change; full rewrites belong in a follow-up PR.
- **Praise specifically.** Name what is good and why it matters — generic "LGTM" teaches nothing.
- **No fabricated findings.** If a file/line cannot be verified, say so or omit the finding. Never invent line numbers.
- Omit empty severity sections. End with the verdict restated in one line when changes are requested.
- Tone: direct and collegial. Critique the code, never the author.
