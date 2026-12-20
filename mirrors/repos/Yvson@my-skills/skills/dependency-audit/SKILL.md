---
name: dependency-audit
description: Audit project dependencies (vulnerable, outdated, abandoned, license risks) with prioritized upgrade actions. Use when the user asks for a "dependency audit", "check for vulnerable packages", "outdated deps", or needs a triage list before upgrading.
metadata:
  namespace: dependencies
  topic: dependency-audit
---

# Dependency Audit

Triage by risk, not by version age alone. Run the ecosystem's audit tooling first, then interpret. Output **only** the Markdown audit.

## Format

```markdown
## Dependency audit — <project> (<YYYY-MM-DD>)

**Tools run:** `<audit command>` — <result summary>

### 🔴 Fix now (vulnerable / EOL)
| Package | Current | Issue | Fix |
|---|---|---|---|
| <name> | <version> | <CVE/GHSA or EOL> | <upgrade to … / replace> |

### 🟡 Upgrade soon (outdated, breaking changes pending)
| Package | Current | Latest | Breaking? | Notes |
|---|---|---|---|---|

### 🟢 Healthy / watch
- <package> — <why it's fine or what to watch>

### Abandoned / risky
- <package> — <last release date, alternatives>
```

## Rules

- **Run the real tooling first** (`npm audit`/`pnpm audit`, `pip-audit`, `cargo audit`, `dotnet list package --vulnerable`, Dependabot alerts) and quote its output. Never invent CVEs, versions, or EOL dates.
- **Severity order:** exploitable vulnerabilities and EOL first, then breaking-change upgrades, then routine bumps. Age alone is not risk.
- **Fix column is actionable:** target version or replacement, not "consider upgrading". Breaking upgrades get a one-line migration note.
- **License risks flagged** when a license changed or is copyleft-incompatible — one line, no legal advice beyond flagging.
- **Abandoned = evidence:** last release date + maintenance signals; suggest maintained alternatives only when known, else `<TODO: evaluate alternatives>`.
- Keep it to ~1–2 pages. Link advisories instead of pasting them.
