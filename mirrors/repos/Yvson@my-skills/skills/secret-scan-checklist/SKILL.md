---
name: secret-scan-checklist
description: Scan a repo/history for committed secrets (keys, tokens, passwords) with gitleaks/trufflehog/manual patterns and remediation steps. Use when the user asks to "check for secrets", "secret scan", "did we commit credentials", or needs a pre-release secrets audit.
metadata:
  namespace: security
  topic: secret-scan-checklist
---

# Secret Scan Checklist

Find it, classify it, rotate it — in that order. Output **only** the Markdown findings with exact commands.

## Format

```markdown
## Secret scan — <repo> (<YYYY-MM-DD>)

**Tools run**
```bash
gitleaks detect --source . -v          # or: trufflehog filesystem .
git log --all -p -S 'password' | head  # history spot-check (supplement, not substitute)
```

### 🔴 Confirmed secrets (rotate immediately)
| Location | Type | Action |
|---|---|---|
| `<path>:<line>` | <AWS key / JWT / password> | <rotate + revoke steps> |

### 🟡 Suspected (verify)
- `<path>:<line>` — <why flagged> → <how to confirm>

### ✅ Clean areas
- <what was scanned with no findings>

**Remediation**
1. Rotate/revoke every confirmed secret (assume compromised once committed)
2. Purge from history (`git filter-repo`) + force-push coordination
3. Add pre-commit/CI scanning (gitleaks) so it cannot recur
```

## Rules

- **Run real tooling first** (`gitleaks`, `trufflehog`) and quote its findings. Manual grep alone misses encoded/rotated secrets — say so when only manual checks were possible.
- **Never print full secrets** in the report: redact to type + last 4 chars max (`AKIA…WXYZ`). Locations and types only.
- **Committed = compromised:** every confirmed secret gets rotate/revoke as step one, before history rewriting. History purge without rotation is theater.
- **History matters:** scan `--all` refs, not just HEAD. Flag force-push coordination needs for shared branches.
- **False positives labeled:** example keys, test fixtures, and docs placeholders go to Suspected with the verification step — never silently dropped or inflated to confirmed.
- No invented findings, CVEs, or tool outputs — `<TODO: run ...>` when tools are unavailable.
