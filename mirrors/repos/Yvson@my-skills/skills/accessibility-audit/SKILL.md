---
name: accessibility-audit
description: Audit a page/component/app against WCAG 2.2 AA (keyboard, focus, contrast, semantics, screen readers) with prioritized fixes. Use when the user asks for an "accessibility audit", "a11y check", "WCAG review", or needs barriers found before release.
metadata:
  namespace: accessibility
  topic: accessibility-audit
---

# Accessibility Audit

WCAG 2.2 AA as the bar. Automated checks first, manual keyboard/screen-reader passes second — automation catches ~30%, the rest is manual. Output **only** the Markdown audit.

## Format

```markdown
## Accessibility audit — <page/app> (<YYYY-MM-DD>)

**Tools/checks run:** `<axe/Lighthouse command>` — <result summary>

### 🔴 Blocking (WCAG A/AA failures)
| # | Issue | WCAG | Location | Fix |
|---|---|---|---|---|
| 1 | <barrier> | <criterion> | `<file/component>` | <concrete fix> |

### 🟡 Should fix
- <issue> — <criterion> — <fix>

### ✅ Passing
- <checked area with no issues>

**Manual checks still needed:** <keyboard-only pass, screen-reader pass — what automation cannot cover>
```

## Rules

- **Criterion per finding:** cite the WCAG criterion (e.g. 2.1.1 Keyboard, 1.4.3 Contrast) — "not accessible" without a criterion is unactionable.
- **Location is concrete:** component/file/element a developer can open. No invented selectors or line numbers.
- **Fixes are specific:** "add `aria-label` to icon button" / "move focus to `<main>` on route change" — not "improve accessibility".
- **Automation limits stated:** axe/Lighthouse results quoted honestly; keyboard-only and screen-reader passes listed as still-needed when not performed. Never claim full WCAG conformance from automation alone.
- **Severity by barrier:** blocks task completion (keyboard trap, missing label) = blocking; degraded experience = should-fix.
- No invented violations or tool scores — `<TODO: run ...>` when checks weren't executed.
