---
name: deslop
description: Clean the slop agents left in the whole repository, and in your branch, so every line is needed and reads like the code around it.
disable-model-invocation: true
compatibility: Needs git, and the project's own checks. Uses the workspace skill from the same plugin, and read-only subagents to read a large repository when the harness has them, else runs as one agent.
---

# Deslop

**Goal:** a codebase where every line is needed and reads like the code around it, with the same behavior. Changing nothing is a valid result.

fstack skills live at `../<name>/SKILL.md` from this file.

1. Take the whole repository. When the user or the calling skill names a branch, a diff, or paths, take only that: for a branch, the lines it added or changed since its merge-base, uncommitted work included. Leave everything else, and generated, vendored, lock, and migration files, byte-identical.
2. Read all of it in full, and list what this codebase wouldn't have, after looking for its users, on the default branch and the current one. When it is too much for one agent, give each batch of files to a read-only agent, then look for logic repeated across batches yourself.
   - helpers the repo already has, near-copies, wrappers and options with one use, shims for APIs this branch introduced, support for old versions, formats, or flags nothing uses any more, guards for impossible states, casts that quiet a tool, debug output, dead code, unneeded reformatting;
   - tests that can't fail, repeat what the types prove, or test the framework;
   - comments that restate the code, narrate the edit, or talk to the reviewer, commented-out code, and TODOs already done.
3. Keep guards where outside input enters, authorization, transactions, retries, timeouts, concurrency control, comments a tool reads, and comments that give a reason or constraint. When you can't tell what something is for, keep it and report it.
4. For code already on the default branch, have a fresh read-only subagent try to prove each finding is needed: callers, config, entry points, build scripts, dynamic loading, anything other people install or fork, and the commit that added it. Without subagents, do it yourself and say so. What it proves needed stays, and what it can't settle is reported.
5. Report instead of fixing anything that changes what a caller, user, or operator sees: a swallowed error, a bug, a weakened test, a comment that contradicts the code, an open TODO.
6. Remove the rest. A branch's own lines, and paths the user named, are edited in place and left uncommitted unless the caller says otherwise. Everything else goes on a new branch from the default branch, set up with **workspace**, one commit per kind of slop.
7. Run the project's checks, after each commit when there are several.

**Reply:** what went, grouped, with where it is, how many lines, and why it could go; what was left and why; the bugs found; files nobody read; the checks run.
