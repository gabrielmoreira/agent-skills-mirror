---
name: github-issue-markdown
description: Create a ready-to-paste GitHub issue body in Markdown (## Problem / ## Solution structure) from a bug, feature request, or task description. Use when the user asks to "create an issue", "write a GitHub issue", "draft an issue for...", or wants structured Markdown for a new GitHub issue.
metadata:
  namespace: github
  topic: issue-markdown
---

# GitHub Issue Markdown

Produce a complete, paste-ready GitHub issue body. Output **only** the Markdown (plus a one-line suggested title above it) — no preamble, no explanation of the template.

## Title

One line, imperative, ≤ 72 chars: `<area>: <what is wrong/missing>`. Examples: `auth: session expires after 5 min instead of 30`, `feat(api): add cursor pagination to /posts`.

## Body template

```markdown
## Problem

<2–4 sentences: what happens today, who is affected, and the concrete impact.
Name the surface (endpoint, screen, command) and the observable symptom.>

## Solution

<2–4 sentences: the desired outcome and the approach at a level a reviewer can
approve without reading code. State what "done" looks like.>

## Acceptance criteria

- [ ] <observable, testable outcome>
- [ ] <observable, testable outcome>

## Context

- Repro / evidence: <link, log excerpt, screenshot, or "steps to reproduce" list>
- Related: #<issue-or-pr> (omit if none)

## Notes

<optional: constraints, out-of-scope items, open questions — omit section if empty>
```

## Rules

- **Problem before Solution.** Never propose a fix before the problem is stated in observable terms.
- **No invented facts.** If repro steps, links, or numbers are unknown, write `<TODO: ...>` placeholders instead of fabricating them.
- **Acceptance criteria are checkboxes** and must be verifiable by a human or a test — no "improve performance" without a threshold.
- Keep the whole body scannable: short paragraphs, bullets over prose, code formatting for identifiers/paths/commands.
- For bugs, put numbered repro steps under Context. For features, put user-visible behavior under Solution.
- Omit empty optional sections (Context/Notes) rather than leaving placeholders, except `<TODO>` items the user must fill.
- If the repo has an issue template (`.github/ISSUE_TEMPLATE/`), mirror its headings instead of this template.
