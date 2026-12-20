---
name: error-message-writer
description: Write user-facing error messages (what happened, why, what to do next) without leaking stack traces or jargon. Use when the user asks to "write error messages", "improve this error text", "user-friendly errors", or needs validation/API error copy.
metadata:
  namespace: ux
  topic: error-message-writer
---

# Error Message Writer

Every error answers three questions: what happened, why, what next. Output **only** the Markdown messages (table or list).

## Format

```markdown
| Situation | Message | Action |
|---|---|---|
| <trigger> | <what happened + why, plain language> | <what the user should do> |
```

Or per-message:

```markdown
### <situation slug>
**Message:** "<what happened>. <why, if known>. <what to do next>."
**Internal log (not shown):** <technical detail for developers>
```

## Rules

- **Three-part structure:** what happened → why (when known) → what to do next. Messages missing the action are dead ends.
- **No leaks:** never expose stack traces, SQL, file paths, internal IDs, or library names to users. Technical detail goes in the internal-log line only.
- **Blame-free language:** describe the state, not the user's mistake ("Email is required" not "You forgot your email"). No apologies-as-content ("Sorry!"), no exclamation spam.
- **Specific over generic:** "Password must be at least 12 characters" beats "Invalid password". Include the constraint and the fix.
- **Consistent voice:** same tone/terms across messages (match the product's existing copy when provided). One term per concept.
- **No invented constraints:** lengths, limits, and rules must come from the actual validation/code — `<TODO>` placeholders otherwise.
- Keep each message ≤ ~2 sentences. Group by surface (form field, API response, CLI) when there are several.
