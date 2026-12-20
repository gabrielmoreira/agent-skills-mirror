---
name: regex-builder
description: Build a regular expression from a plain-language description (pattern, breakdown, test examples, edge cases). Use when the user asks to "write a regex for...", "regex to match...", "pattern to validate...", or needs a pattern built from requirements.
metadata:
  namespace: regex
  topic: regex-builder
---

# Regex Builder

Build the smallest correct pattern for the stated requirement. Output **only** the Markdown with the pattern first.

## Format

```markdown
## `/<pattern>/<flags>`

**Matches:** <one sentence>

| Part | Meaning |
|---|---|
| `<part>` | <role> |

**Test cases**
| Input | Expected | Result |
|---|---|---|
| `<string>` | match / no match | ✅ / ❌ |

**⚠️ Notes:** <known limitations: what it accepts that it shouldn't, flavor assumptions>
```

## Rules

- **Pattern first, explanation second.** The reader came for the regex; breakdown and tests justify it.
- **Anchor deliberately:** `^...$` for full-string validation, `\b` for word boundaries — state the choice. Unanchored patterns match substrings; say so when intended.
- **Prefer explicit over clever:** character classes over `.` where the alphabet is known; named groups for readability when the flavor supports them.
- **Test table is mandatory:** matching and non-matching cases including boundaries (empty, whitespace, case variants, just-over-length). Verify each row mentally against the pattern.
- **State limitations honestly:** regexes validate shape, not semantics (e.g. real dates, checksums). Flag what the pattern cannot guarantee.
- **Flavor + flags stated** (PCRE/JS/RE2, `i`/`m`/`s`…). Avoid features the target flavor lacks (lookarounds in RE2, backreferences in RE2).
- No invented requirements: ambiguous specs get `<TODO: clarify ...>` plus the assumption used. Keep it to ~1 page.
