---
name: runbook-writer
description: Write an operational runbook (when to use, prerequisites, step-by-step procedure, verification, rollback, escalation) for a service, alert, or recurring task. Use when the user asks for a "runbook", "operational procedure", "how to handle alert X", or needs steps an on-call engineer can follow at 3am.
metadata:
  namespace: ops
  topic: runbook-writer
---

# Runbook Writer

Write a runbook an on-call engineer can execute under pressure: copy-paste commands, explicit verification, and a rollback path. Output **only** the Markdown document.

## Template

```markdown
# Runbook: <procedure title>

- **Service:** <name> · **Owner:** <team> · **Last verified:** <YYYY-MM-DD>

## When to use this runbook

<Trigger: alert name, symptom, or schedule. When NOT to use it.>

## Prerequisites

- Access: <roles, VPN, consoles>
- Tools: <CLIs, dashboards — with links>

## Procedure

1. <Step with exact command/action>
   ```bash
   <command>
   ```
2. <Step …>

## Verification

- <Observable check that it worked: metric, log line, health endpoint>

## Rollback

1. <How to undo, step by step>

## Escalation

- <Who to page/ask when stuck, with links>
- <Related runbooks / dashboards>
```

## Rules

- **Copy-paste ready:** every command is complete (no `<placeholder>` left ambiguous — where a value varies, show the pattern once and name the source). No interactive steps without saying what to type.
- **Verify after each risky step**, not just at the end. State the expected output so the operator knows it worked.
- **Rollback is mandatory** for any mutating procedure. If rollback is impossible, say so explicitly and add a confirmation gate before the destructive step.
- **Trigger conditions are precise:** alert name + threshold, or symptom + check. "When things break" is not a trigger.
- **Blast-radius warnings** on steps that affect production data/traffic, placed *before* the step.
- Keep it to ~1 page. Link dashboards and related runbooks; never paste secrets or credentials.
- Mark the runbook `Last verified` with today's date only when the steps were actually checked; otherwise `<TODO: verify>`.
