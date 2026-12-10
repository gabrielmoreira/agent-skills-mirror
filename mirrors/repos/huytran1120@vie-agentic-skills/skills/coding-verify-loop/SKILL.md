---
name: coding-verify-loop
description: Fix failures with a tight edit-verify loop. Use when tests fail, builds break, or a bug loops.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---
## Cycle

1. Read the failure output. Name the file and assertion that failed.
2. Edit only the causal site (or the one dependency that made it fail).
3. Re-run the same check.
4. If still failing, collect new evidence (log line, stack frame, repro input). Do not repeat the identical edit.
5. After two failed repair attempts on the same hypothesis, switch hypothesis or ask.

## Do not

- Do not claim done when the check failed.
- Do not use the harness test suite as proof of a different program.
- Do not spray unrelated refactors while fixing.
