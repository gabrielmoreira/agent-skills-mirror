---
name: regex-explainer
description: Explain a regular expression token by token (groups, quantifiers, anchors, flags) with match examples and pitfalls. Use when the user asks "explain this regex", "what does this pattern match", "decode this regexp", or pastes a pattern they need understood.
metadata:
  namespace: regex
  topic: regex-explainer
---

# Regex Explainer

Decode the pattern left to right. Output **only** the Markdown explanation.

## Format

```markdown
## `/<pattern>/<flags>`

**Matches:** <one sentence: what strings it accepts>

| Token | Meaning |
|---|---|
| `<token>` | <what it matches/does here> |

**Examples**
- ✅ `<matching string>` — <why it matches>
- ❌ `<non-matching string>` — <why it fails>

**⚠️ Pitfalls:** <greediness, catastrophic backtracking, anchor/flag traps — or "None notable">
```

## Rules

- **Token-by-token table in order:** character classes, quantifiers (`* + ? {n,m}` greedy vs lazy), groups (capturing/non-capturing/named), alternation, anchors (`^ $ \b \A \z`), escapes, backreferences, lookarounds. Every token gets a row.
- **Flags explained** (`i m s x g y u`…) with their effect on *this* pattern.
- **Examples prove it:** at least one match and one non-match, each with the reason. Prefer strings that expose greediness/boundary behavior.
- **Pitfalls called out:** greedy `.*` swallowing, nested quantifiers (ReDoS risk), missing anchors, `.` not matching newline without `s`, `$` matching before trailing newline in some flavors.
- **Flavor matters:** note engine differences (PCRE vs RE2 vs JavaScript) when behavior differs — never assume one flavor silently.
- No invented matches: verify examples mentally against the pattern. Keep it to ~1 page.
