---
name: linux-troubleshooting
description: Diagnose a Linux problem step by step (symptom, checks, likely causes, fixes) for boot, network, disk, permission, or service failures. Use when the user asks "Linux won't boot", "why is X failing", "debug this error", or describes a system problem.
metadata:
  namespace: linux
  topic: troubleshooting
---

# Linux Troubleshooting

Work from symptom to cause with ordered, verifiable checks. Output **only** the Markdown diagnosis plan.

## Format

```markdown
## Problem: <symptom in one line>

**First checks (read-only, safe):**
1. `<command>` — <what to look for>
2. `<command>` — <what to look for>

**Likely causes, in order:**
1. **<cause>** — <how to confirm> → <fix>
2. **<cause>** — <how to confirm> → <fix>

**Fix (once confirmed):**
```bash
<exact commands>
```

**Verify:** <observable success check>
**Rollback:** <how to undo, or "read-only — nothing to undo">
```

## Rules

- **Read-only checks first.** Never start with destructive fixes (`rm`, reinstall, `fsck` on mounted fs). Order: observe → confirm → fix → verify.
- **Every check states what to look for** — a command without an expected result is noise.
- **Causes ranked by likelihood** for the stated symptom/environment; each cause has a confirmation test before its fix.
- **Exact commands only**, distro-aware when it matters (apt/dnf/pacman, systemd vs SysV). Flag distro assumptions explicitly.
- **Verify + rollback are mandatory** for any mutating fix. State the point of no return when one exists (repartitioning, `dd`, firmware).
- No invented log lines, error texts, or version behaviors — `<TODO: paste output of ...>` when evidence is missing.
- Keep it to ~1 page. Link deeper runbooks instead of expanding.
