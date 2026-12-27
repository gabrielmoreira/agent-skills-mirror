---
name: deslop
description: Clean up the code and comments an agent wrote on your branch so they match the rest of the codebase before review, or report what could go from the whole repository.
disable-model-invocation: true
compatibility: Needs git, and the project's own checks. A whole-repository report uses read-only subagents when the harness has them, else runs as one agent.
---

# Deslop

**Goal:** a branch that reads like the code around it, with the same behavior and no larger diff. Changing nothing is a valid result.

For the whole repository, follow [references/audit.md](references/audit.md) instead: it reports and changes nothing.

1. Take the lines the branch added or changed since its merge-base, uncommitted work included, or the paths the user names. Leave everything else, and generated, vendored, lock, and migration files, byte-identical.
2. Remove what this codebase wouldn't have, after looking for its users:
   - helpers the repo already has, near-copies, wrappers and options with one use, shims for APIs this branch introduced, guards for impossible states, casts that quiet a tool, debug output, dead code, unneeded reformatting;
   - comments that restate the code, narrate the edit, or talk to the reviewer, commented-out code, and TODOs already done.
3. Keep guards where outside input enters, authorization, transactions, retries, timeouts, concurrency control, comments a tool reads, and comments that give a reason or constraint. When you can't tell what something is for, keep it and report it.
4. Report instead of fixing anything that changes what a caller, user, or operator sees: a swallowed error, a bug, a weakened test, a comment that contradicts the code, an open TODO.
5. Run the project's checks. Leave the edits uncommitted unless the caller says otherwise.

**Reply:** what went, grouped, with what each cost; what was left and why; the checks run.
