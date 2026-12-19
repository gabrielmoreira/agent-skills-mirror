---
name: weekly-report
description: Draft a weekly status report (highlights, shipped, in progress, blockers, next week) from commits, merged PRs, and session work. Use when the user asks for a "weekly report", "status update for the week", "what did the team ship", or a manager-facing summary.
metadata:
  namespace: reporting
  topic: weekly-report
---

# Weekly Report

Draft the report from evidence: `git log` for the week, merged PRs/issues, and session summaries. Output **only** the Markdown report, ready to paste into email/Slack/a status doc.

## Format

```markdown
## Weekly update — <YYYY-MM-DD> to <YYYY-MM-DD>

### Highlights
- <most important outcome of the week, one line>

### Shipped
- <merged PR / released item> (#<n>)

### In progress
- <item> — <state: e.g. "in review", "70%">

### Blockers & risks
- <blocker + owner + needed decision> — or "None"

### Next week
- <planned item>
```

## Rules

- **Highlights first, max 3.** Lead with outcomes (shipped, unblocked, decided), not activity.
- **Shipped = merged/released only.** Work in progress belongs under In progress with an honest state — never inflate the shipped list.
- **Blockers name the unblocker** (person/team/decision needed). `None` when empty — never invent risks to look thorough.
- **Quantify when data exists** (PRs merged, incidents, latency/error-rate deltas); otherwise stay qualitative and mark numbers `<TODO>`.
- Keep it to ~15 lines. No preamble, no sign-off. Audience is managers/peers: business impact over implementation detail; link PRs/issues for anyone who wants depth.
- Derive facts from git/session evidence; use `<TODO: ...>` for unknowns instead of guessing.
