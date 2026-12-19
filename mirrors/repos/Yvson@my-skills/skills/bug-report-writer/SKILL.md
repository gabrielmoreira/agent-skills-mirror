---
name: bug-report-writer
description: Write a complete bug report (summary, environment, steps to reproduce, expected vs actual, logs) from a bug description or session. Use when the user asks to "write a bug report", "file a bug", "report this issue", or needs a structured defect report for QA/tracker.
metadata:
  namespace: bugs
  topic: bug-report-writer
---

# Bug Report Writer

Write a bug report a developer can act on without asking follow-ups. Output **only** the Markdown report (plus a one-line suggested title).

## Title

`<area>: <observable symptom>` — no "bug in X", no severity words in the title.

## Template

```markdown
## Summary

<1–2 sentences: what is broken, where, and the user impact.>

## Environment

- Version/commit: <version or `<TODO>`>
- OS/browser/runtime: <…>
- Environment: <dev/staging/prod>

## Steps to reproduce

1. <action>
2. <action>
3. <action that triggers the bug>

## Expected behavior

<What should happen.>

## Actual behavior

<What happens instead, including error messages verbatim.>

## Evidence

- Logs: <excerpt or link>
- Screenshots/video: <link or "none">
- Frequency: <always / intermittent — rate if known>

## Workaround

<None known / steps that avoid the bug.>
```

## Rules

- **Steps are numbered, minimal, and ordered** — the shortest path to the failure. Each step is one action ("Click Save", not "Use the form").
- **Expected vs Actual are separate sections** and describe observable behavior, not suspected causes. Root-cause guesses go in one `Suspected cause:` line at most — never present guesses as facts.
- **Verbatim errors** in code formatting; trim logs to the relevant lines with `…` for omissions.
- **No invented facts:** unknown version/environment/frequency → `<TODO: ...>`, never plausible-sounding guesses.
- Frequency matters: always / intermittent (with rate) / once. Intermittent bugs need the conditions that make them appear.
- Omit Workaround when none is known (write `None known` only if that was checked).
- If the repo has a bug template (`.github/ISSUE_TEMPLATE/`), mirror its headings instead.
