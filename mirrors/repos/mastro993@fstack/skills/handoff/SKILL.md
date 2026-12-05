---
name: handoff
description: 'Use when pausing work or handing it off so another session, agent, or person can continue it, such as "pause here" or "hand this off", or when resuming paused work or a branch a previous session left, such as "pick up where the last session stopped" or "resume this branch".'
compatibility: Needs git. Uses the workspace skill's Baseline step, the verify skill for claims about the running app, and the logbook skill when the work has a logbook.
---

# Handoff

Pause work at a **safe point** so someone else can pick it up, or resume paused work without redoing it or taking it on faith. The **trail** is what the work left behind: its commits, the resume note, its logbook, its pull request. Every fact in the trail is a **pointer** someone can follow (a commit SHA, a PR number, `file:line`, a command with the commit it ran on, an artifact path), never a paragraph.

The **resume note** lives in the body of a single `wip:` commit at the tip of the branch. `git log` is the first thing a fresh session reads on a branch, the note travels wherever the branch goes (another worktree, another machine), and it needs no extra file or tool. Resume unpacks that commit, so the note stays out of the branch's history.

fstack skills live at `../<name>/SKILL.md` from this file; load the logbook and workspace skills from there. When another skill hands its pause or resume to this one, that skill's rules win for scope and the reply.

## Resume note

The `wip:` commit's subject names the work in a few words; its body holds these sections, each a list of pointers:

```text
wip: stream order export rows

Intent: "export orders as CSV without timeouts" (user); goal: stream rows instead of building the file in memory
Progress:
- Row iterator over the orders query (a1b2c3d)
- CSV writer streams to the response, header row still open (this commit)
Verified:
- `pnpm test src/orders/rows.test.ts` passed on a1b2c3d
- `pnpm typecheck` passed on this commit's tree
Unverified or claimed:
- The Export button downloads the file in the running app (not checked)
Next:
1. Make the header match docs/export-spec.md:12, then `pnpm test src/orders/export.test.ts`
Key files:
- src/orders/export.ts:88 streaming loop
- src/orders/export.test.ts:41 header test, failing
Gotchas:
- The dev server caches exports for 60s (src/server/cache.ts:20); restart it to see a change
Left out: .env.local (ignored)
```

**Verified** holds only checks seen passing in this session, each with its exact command and the commit or tree it ran on. Anything believed but not run this session, and anything about the running app, goes under **Unverified or claimed**. **Next** leads with the very next concrete step. A fact you lack is left out and named ("Verified: none this session"), never written as `TBD`.

## Pause

1. **Settle.** Reach a safe point: let a running command finish, and stop the servers, watchers, and background jobs this session started. Finish or abort a half-done merge, rebase, or cherry-pick, and note which. On the default branch or a detached HEAD, move the work onto its own branch first, named the repo's way (`git switch -c <branch>`). Pausing touches only this checkout and, when there is one, its logbook: the push, pull request, merge, deletion, and messages are the user's call. Done when nothing this session started is still running, git is mid-operation on nothing, and HEAD is on a work branch.

2. **Commit.** Stage every edit and new file the work made, by path from `git status --porcelain`; ignored files and anything that looks like a secret stay out, named under Left out. Commit with the resume note as the message, adding `--allow-empty` when nothing was uncommitted, so the branch tip is always exactly one `wip:` commit. When the tip is already a `wip:` commit a resume kept because it was pushed, the new note replaces its note: carry over what still holds. Done when `git log -1` shows the `wip:` commit with every note section filled or named as missing, and `git status` shows only what Left out names.

3. **Log.** When the work has a logbook (`refs/logbook/<branch>`, or the name the trail gives for a shared one), record the pause as a `decide` entry run as `../logbook/SKILL.md` says: `--logbook <name> --phase pause --what "paused: <wip subject>" --why "<why the work stops here>" --evidence commit:<wip sha>`. Without a logbook, skip this step. Done when the logbook entry cites the `wip:` commit, or there is no logbook.

## Resume

1. **Trail.** Work on the branch the user or a calling skill names, else the current one, and run `git fetch` so the remote branches are current. Read the trail: the tip `wip:` commit's note when there is one, `git log <default>..HEAD` with the commit bodies, the logbook's `show` when the branch has one (the work's decisions live there), and the branch's open pull request when there is one. A branch with no `wip:` commit has a trail of commits alone. The trail is the truth for intent and decisions, over any memory of the work: recorded decisions are settled, and finished work stays finished. Done when you can state the intent, what's done, and the next step, each with its pointer.

2. **Unpack.** When the tip is a `wip:` commit and `git branch -r --contains <sha>` is empty, run `git reset HEAD~1`: its edits come back uncommitted and the note leaves history. A logbook that cited it will show that commit as dropped in `check`, which is expected. When the commit was pushed, or the user wants the note kept for a reviewer, leave it in place and say so: rewriting pushed history is the user's call. Done when the tip `wip:` commit is unpacked or kept with the reason stated, or there was none.

3. **Re-check.** What the trail says about the code (what's done, what passes, what the app does) is a claim until re-checked. Run the project's checks as `../workspace/SKILL.md` step 4 (Baseline) says, and rerun each command under Verified. Mark each inherited claim **holds**, **contradicted** (with the output line that shows it), or **can't be checked here**. With no note, the claims are what the commit messages say is done or passing. A claim about the running app (a page, an endpoint, a CLI's real output) gets its mark by following `../verify/SKILL.md`: verified holds, not verified is contradicted, inconclusive can't be checked here. Done when every inherited claim carries a mark.

4. **Continue.** When no claim is contradicted, carry on from the note's Next step, or the calling skill's starting point, with the skill the note names for the work, else the implement skill for code. When a claim is contradicted, the evidence wins over the note: report the contradiction and stop, with resolving it as the first next step, even with no one to answer. Done when the work is moving from Next, or the reply reports the contradiction.

## Reply

A pause leads with the branch and the `wip:` commit, then what was left out and stopped, the next step, and an offer to push when someone on another machine will pick it up. For example:

**Paused** `feat/order-export` at `wip:` commit `9c41e2a`, not pushed.

- **Left out**: `.env.local` (ignored).
- **Stopped**: the dev server on port 5173 and the test watcher.
- **Next**: make the CSV header match `docs/export-spec.md:12`.
- **Push?** A person on another machine sees this only after a push; say the word and I'll push the branch.

A resume leads with where it picked up, then each inherited claim with its mark, then the next step or the stop. For example:

**Resumed** `feat/order-export` from `wip:` commit `9c41e2a`, unpacked. Baseline: tests fail on `rows.test.ts:17` and the known `export.test.ts:41`, typecheck passes, no lint configured.

- **Holds**: `pnpm typecheck` passes again here.
- **Contradicted**: `pnpm test src/orders/rows.test.ts` passed on `a1b2c3d`, fails here: `rows.test.ts:17 expected 3 rows, got 2`.
- **Holds**: the Export button downloads the file; the verify skill's verdict is verified, with a screenshot in its evidence folder.

**Stopped** before building on the row iterator: fixing `rows.test.ts:17` is the first next step.
