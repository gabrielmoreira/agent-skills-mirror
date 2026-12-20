---
name: linux-command-explainer
description: Explain a Linux command, flag combination, or shell pipeline in plain language — what it does, what each part means, risks, and safer alternatives. Use when the user asks "what does this command do", "explain this one-liner", "what does X flag mean", or pastes a command they found online.
metadata:
  namespace: linux
  topic: command-explainer
---

# Linux Command Explainer

Explain the command exactly as written. Output **only** the explanation Markdown — no preamble.

## Format

```markdown
## `<command>`

**What it does:** <one sentence, plain language>

| Part | Meaning |
|---|---|
| `<flag/token>` | <what it does here> |

**Example output:** `<one representative line, or "varies">`

**⚠️ Risks:** <destructive/side-effect flags, or "None — read-only">

**Safer alternative:** <dry-run/preview variant, or omit when already safe>
```

## Rules

- **Parse the actual command:** every flag, pipe stage, redirection, substitution, and quoting nuance gets a row or a clause. Never explain a generic version of the command.
- **Call out danger explicitly:** `rm -rf`, `dd`, `chmod -R`, `>` overwrites, `sudo` escalation, network exfiltration patterns. State the blast radius ("deletes everything under X, recursively, without prompting").
- **Offer the safe variant** when one exists (`-n` dry-run, `--dry-run`, `cp -i`, preview with `head`/`less` first).
- **No invented flags:** if a flag is unknown or version-dependent, say so (`<depends on version>`) instead of guessing.
- Keep it scannable: table for parts, one sentence for the summary. Assume the reader is competent but unfamiliar with this specific command.
- If the command is malformed or dangerous as written, lead with that verdict before the breakdown.
