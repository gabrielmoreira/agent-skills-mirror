---
name: stack-trace-explainer
description: Decode a stack trace / crash log into the exception, the failing frame, the call chain, likely cause, and where to fix. Use when the user pastes a stack trace, asks "what does this error mean", or needs a crash explained before debugging.
metadata:
  namespace: debugging
  topic: stack-trace-explainer
---

# Stack Trace Explainer

Read the trace bottom-up: exception first, then the first *your-code* frame. Output **only** the Markdown explanation.

## Format

```markdown
## Error: `<exception type>`

**Message:** <verbatim exception message, trimmed>

**Where it blew up:** `<file>:<line>` in `<function>` — <what that line was doing>

**Call chain (top = crash site)**
1. `<frame>` — <role in the chain>
2. `<frame>` — <role>

**Likely cause:** <1–2 sentences grounded in the message + frames>

**Fix direction:** <where to change code / what to check first — not a full patch unless asked>

**Verify:** <how to confirm the fix: rerun the failing path/test>
```

## Rules

- **Exception type + message first**, verbatim (trimmed with `…`). The message usually names the cause; the frames locate it.
- **First frame in *their* code is the fix site** — library/framework frames below it are context, not suspects. Say which frames are yours vs library.
- **Call chain in crash order** (innermost first), one clause per frame. Omit deep framework plumbing with `…`.
- **Cause is labeled by confidence:** confirmed by the trace vs leading hypothesis. Never present a guess as the trace's verdict.
- **Fix direction, not drive-by patches:** name the file/function and the check to run. Full fixes only when asked.
- **No invented lines/files:** work only from the pasted trace; `<TODO: paste full trace>` when truncated.
- Keep it to ~1 page. Redact secrets/PII from quoted messages.
