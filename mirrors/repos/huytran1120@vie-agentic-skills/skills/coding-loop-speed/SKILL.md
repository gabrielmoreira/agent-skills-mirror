---
name: coding-loop-speed
description: Optimize the agent coding loop for logic, parallel work, and turn speed. Use when coding feels slow, thrashing, or over-serial.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---
## Goal

Cut wasted agent turns. The model only predicts text; the harness (prompt, tools, stop rule) decides speed.

## Loop rules

1. **Plan once.** Name the files, the check, and the done condition before editing.
2. **Parallel reads.** Independent searches, file reads, and listings run in one step.
3. **Serial writes only when needed.** Create or edit after the read batch; avoid rewrite loops.
4. **One verify path.** Name the test, typecheck, build, or smoke command. Run it after the change.
5. **Stop.** Plain answer when checks pass or when a blocker needs the user. Do not burn steps restating the plan.
6. **Cap thrash.** Same failing tool call twice without new evidence → change approach or ask.

## Speed levers

| Lever | Do |
|---|---|
| Context | Load one skill + the files you will touch |
| Tools | Batch independent reads; do not serialize them |
| Edits | Smallest diff that satisfies the check |
| Verify | Prefer project scripts already in package.json / Makefile / pytest |
| Parallel agents | Split independent owned_paths only; never two writers on one file |

## Related

- Superpowers: `writing-plans`, `dispatching-parallel-agents`, `verification-before-completion`, `systematic-debugging`
- This domain: `coding-verify-loop`, `language-optimization`
