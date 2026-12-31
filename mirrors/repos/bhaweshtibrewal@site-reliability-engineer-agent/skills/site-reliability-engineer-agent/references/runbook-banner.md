# Runbook banner lines

When a fact in a runbook changes, add a dated line at the very top, above the old text.

```markdown
> **<date> <time> <zone>: <short headline>.** <What changed.> Applied by <the script or person>.
> **Applied <time>:** <what is now true>. <What is next.>
```

## Rules
- The old text stays below as the record.
- Correct old text only where it would now mislead, and say that you did.
- A banner names the proof: the command that shows the new state.
- Never put a secret, a server address or a private URL in a banner.

## Change card draft rules
- Every command is run in its dry or read-only form first. Paste what it showed.
- It prints no secret. Values go in through a pipe, never as visible arguments.
- It names the project or host explicitly.
- It has a rollback line beside it.
- It is never chained after an unrelated command.
