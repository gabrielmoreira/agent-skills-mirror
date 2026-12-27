---
name: handoff
description: Pause work so another session or person can continue it, or resume work a previous session left.
disable-model-invocation: true
compatibility: Needs git. Uses the verify skill for claims about the running app, and the logbook skill when the work has a logbook.
---

# Handoff

**Goal:** paused work that anyone can pick up from the branch alone, or paused work resumed without redoing it or trusting it unchecked.

fstack skills live at `../<name>/SKILL.md` from this file. A calling skill's rules win over these.

## Resume note

The body of a single `wip:` commit at the tip of the branch. Every line points at something: a SHA, a PR, `file:line`, a command and the commit it ran on.

```text
wip: stream order export rows

Intent: "export orders as CSV without timeouts" (user); goal: stream rows instead of building the file in memory
Progress:
- Row iterator over the orders query (a1b2c3d)
- CSV writer streams to the response, header row still open (this commit)
Verified:
- `pnpm test src/orders/rows.test.ts` passed on a1b2c3d
Unverified or claimed:
- The Export button downloads the file in the running app (not checked)
Next:
1. Make the header match docs/export-spec.md:12, then `pnpm test src/orders/export.test.ts`
Key files:
- src/orders/export.ts:88 streaming loop
Gotchas:
- The dev server caches exports for 60s (src/server/cache.ts:20)
Left out: .env.local (ignored)
```

**Verified** holds only checks seen passing in this session. Name a missing fact ("Verified: none this session").

## Pause

1. Let the running command finish, and stop what this session started. Finish or abort a half-done merge or rebase. On the default branch or a detached HEAD, move to a work branch.
2. Stage the work's files by path, leaving out ignored files and secrets. Commit with the resume note, `--allow-empty` when nothing is uncommitted, so the tip is exactly one `wip:` commit. Replace the note of an earlier one, carrying over what still holds.
3. With a logbook, record the pause through **logbook**: `--logbook <name> --phase pause --what "paused: <wip subject>" --why "<why>" --evidence commit:<wip sha>`.

Don't push, open, merge, or delete anything.

## Resume

1. `git fetch`, then read the `wip:` note, `git log <default>..HEAD` with bodies, the logbook, and the open pull request. Recorded decisions are settled.
2. When the tip is a `wip:` commit and `git branch -r --contains <sha>` is empty, unpack it with `git reset HEAD~1`. Leave a pushed one in place and say so.
3. Run the project's checks and everything under Verified again. Mark each claim **holds**, **contradicted** (with the output line), or **can't be checked here**. Check claims about the running app with **verify**.
4. A contradicted claim: report it and stop. Otherwise continue from Next, with **implement** for code.

**Reply:** for a pause, the branch and `wip:` commit, what was left out and stopped, the next step, and an offer to push. For a resume, where it picked up, each claim with its mark, and the next step or the stop.
