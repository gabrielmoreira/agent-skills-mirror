---
name: contributing-guide-writer
description: Write a CONTRIBUTING.md (setup, branch/PR flow, code style, testing, review expectations) grounded in the actual repo tooling. Use when the user asks for a "contributing guide", "CONTRIBUTING.md", "how to contribute", or a repo needs contributor onboarding beyond the README.
metadata:
  namespace: docs
  topic: contributing-guide-writer
---

# Contributing Guide Writer

The contributor path from clone to merged PR, grounded in real commands. Output **only** the Markdown guide.

## Template

```markdown
# Contributing to <project>

## Setup

<Prerequisites + install/run commands — verified against manifests.>

## Workflow

1. Fork/branch: `<branch naming>`
2. Make changes; keep PRs focused (one logical change)
3. Run checks: `<lint/test commands>`
4. Open PR with the template; link the issue

## Code style

- <formatter/linter command + config>
- <naming/structure conventions that reviewers enforce>

## Testing

- <how to run tests> · <where new tests go> · <coverage expectations>

## Review expectations

- <response time, approvals needed, CI must pass>

## Reporting issues

- Bugs: <template/link> · Features: <template/link>
```

## Rules

- **Verify every command** against manifests/scripts (same rule as `readme-writer`). Invented commands are worse than missing ones — `<TODO: verify>`.
- **Don't duplicate the README:** link setup sections instead of restating them; CONTRIBUTING owns workflow/style/review, README owns what/how-to-run.
- **Review expectations are explicit:** approvals, CI gates, response norms — vague "be patient" helps nobody.
- **Style rules are enforceable ones** (formatter command, linter config) plus the 2–3 conventions reviewers actually block on. No style essays.
- **Issue templates linked**, not described. Code of conduct linked when present.
- Keep it to ~1–2 pages. No invented tooling, branches, or SLAs.
