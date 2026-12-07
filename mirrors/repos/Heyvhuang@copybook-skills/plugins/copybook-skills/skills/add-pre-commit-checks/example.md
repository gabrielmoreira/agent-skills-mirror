# Pre-commit checks with a referenced TypeScript config

Run on 2 December 2026 with Codex CLI and `gpt-6.2-sol` at default effort in an isolated fixture checkout. The skill loaded automatically. The transcript records Codex reading its installed `SKILL.md` in response to the task below.

This harder fixture used a root TypeScript config that referenced an app config. The run used the draft before the later example-line correction.

## Task

```text
Add pre-commit checks to this project so code is formatted, type-checked and tested on commit. Keep the existing commit workflow and make documentation edits fast. Set this up and verify it.
```

## What the agent did

1. Inspected the existing project configuration and preserved the commit-message hook.
2. Set up staged formatting with Prettier and lint-staged, and ran the existing project type check and tests for code changes.
3. Exercised the hooks using real commits in a temporary clone.

## Result

Independent checks blocked an invalid `@/lib` consumer with TS2322 and allowed the corrected consumer. The existing commit-message hook matched byte for byte. A README-only commit passed in **0.791 seconds** in the independent run.
