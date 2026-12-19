---
name: debug-notes
description: Structure debugging session notes (symptom, hypotheses, experiments, evidence, conclusion) so the investigation is resumable. Use when the user asks for "debug notes", "document this investigation", "notes on this bug hunt", or wants a resumable record of a debugging session.
metadata:
  namespace: debugging
  topic: debug-notes
---

# Debug Notes

Capture an investigation so anyone (including future-you) can resume it. Output **only** the Markdown notes.

## Format

```markdown
# Debug notes: <symptom title> — <YYYY-MM-DD>

## Symptom
<Observable failure: what, where, when it started, frequency.>

## Environment
- Version/commit: <…> · OS/runtime: <…> · Data/config: <…>

## Hypotheses tried
| # | Hypothesis | Test | Result |
|---|---|---|---|
| 1 | <cause guess> | <what was checked/changed> | <confirmed / ruled out / inconclusive + evidence> |

## Evidence
- <log line, metric, command output — trimmed, verbatim>

## Conclusion
<Root cause if found, or current best explanation + confidence.>

## Next steps
- <concrete next experiment or fix>
```

## Rules

- **Hypotheses are falsifiable:** each row states a cause, the test that could disprove it, and the actual result. "Checked logs" is not a test.
- **Evidence is verbatim and trimmed:** real log lines/command output with `…` for omissions. Never paraphrase errors into vagueness.
- **Ruled-out paths stay recorded** — they are half the value of the notes. Never delete failed hypotheses; mark them ruled out with the evidence.
- **Conclusion distinguishes fact from guess:** confirmed cause vs leading hypothesis vs unknown. Mark confidence honestly.
- **Next steps are experiments or fixes**, each startable without re-reading the whole investigation.
- No invented timestamps, versions, or outputs — `<TODO>`/`<unverified>` markers instead.
- Keep it resumable: a reader with zero context should know exactly where the investigation stands.
