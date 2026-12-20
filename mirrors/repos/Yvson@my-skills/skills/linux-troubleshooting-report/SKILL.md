---
name: linux-troubleshooting-report
description: Write a structured Linux troubleshooting report (symptom, environment, checks performed, findings, root cause, fix, prevention) for tickets or post-incident records. Use when the user asks for a "troubleshooting report", "incident write-up", "document the fix", or needs a ticket-ready diagnosis record.
metadata:
  namespace: linux
  topic: troubleshooting-report
---

# Linux Troubleshooting Report

A ticket-ready record: what broke, how it was diagnosed, what fixed it, and how to prevent recurrence. Output **only** the Markdown report.

## Template

```markdown
# Troubleshooting report: <title> — <YYYY-MM-DD>

- **Host/service:** <…> · **Severity:** <impact> · **Status:** <resolved/monitoring>

## Symptom
<Observable failure: what, when it started, who/what affected.>

## Environment
- OS/kernel: <…> · Version/commit: <…> · Recent changes: <deploys, updates, config>

## Checks performed
| Check | Command | Result |
|---|---|---|
| <what was verified> | `<exact command>` | <finding> |

## Root cause
<Confirmed cause with evidence — or "leading hypothesis" labeled as such.>

## Fix applied
```bash
<exact commands/config changes>
```

## Verification
- <Observable check> — <result>

## Prevention / follow-ups
- <monitoring, guardrail, or doc action + owner>
```

## Rules

- **Evidence table is the spine:** every check lists the exact command and its result. No command, no claim.
- **Root cause vs hypothesis labeled honestly:** confirmed (with evidence) or leading hypothesis (with confidence). Never present guesses as causes.
- **Fix is reproducible:** exact commands/config diffs a reader could re-apply. No "fixed the config" without showing what changed.
- **Verification is observable** and post-fix (health check, metric, user-visible behavior) — not "seems fine now".
- **Prevention actions are owned** (monitoring alert, runbook link, guardrail) with `<TODO>` owners when unknown.
- Redact secrets/tokens/PII from commands and outputs. No invented timestamps, versions, or metrics.
- Keep it to ~1–2 pages. Link logs/dashboards/PRs instead of pasting raw dumps.
