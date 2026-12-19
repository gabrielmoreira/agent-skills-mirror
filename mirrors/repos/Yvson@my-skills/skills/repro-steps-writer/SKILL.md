---
name: repro-steps-writer
description: Write minimal, deterministic steps to reproduce a bug (preconditions, numbered actions, expected vs actual) from a vague symptom description. Use when the user asks for "repro steps", "how to reproduce", "steps to trigger this bug", or a bug report needs a reliable reproduction.
metadata:
  namespace: bugs
  topic: repro-steps-writer
---

# Repro Steps Writer

Turn a vague symptom ("sometimes it crashes") into the shortest deterministic path that triggers it. Output **only** the Markdown steps.

## Format

```markdown
## Reproduction steps

**Preconditions**
- <required state: version, data, config, account role>

**Steps**
1. <single action>
2. <single action>
3. <action that triggers the failure>

**Expected:** <observable correct result>
**Actual:** <observable failure, verbatim error if any>

**Reproducibility:** <always / intermittent (conditions) / once>
```

## Rules

- **Minimal path:** remove every step that does not change the outcome. If step 2 can be deleted and the bug still fires, delete it.
- **One action per step**, imperative, with concrete values ("Enter `foo@bar` in Email", not "fill the form").
- **Preconditions are explicit:** version/commit, seed data, feature flags, browser/OS when relevant. Unknowns → `<TODO: ...>`, never guesses.
- **Expected vs Actual** describe observables only — no suspected causes.
- **Intermittent bugs** need the trigger conditions (timing, concurrency, data shape, environment) and an honest rate; if no deterministic path exists, say so and give the closest known conditions instead of inventing steps.
- **Verify mentally against the code/UI** when available: steps must reference real screens, endpoints, and controls. Flag steps you could not verify.
- No preamble. Keep the whole thing under ~15 lines.
