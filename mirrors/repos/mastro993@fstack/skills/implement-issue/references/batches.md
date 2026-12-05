# Several issues or a parent

You own the **plan**: which issues run, grouped into **batches**, and the **gate** before each next batch. Each issue belongs to its **runner**, one single-issue run of this skill in its own thread or subagent, which reads the issue, asks its questions, and builds it on its own branch. Route every change to an issue or its code through its runner, so one set of rules governs each issue. Pushing, pull requests, and merging belong to the user; the plan waits on them.

Reach the tracker with the commands in [trackers.md](trackers.md) (Read, Blocked by, Parent or children, Existing PR); a plan file the user points at, or one of its task IDs, is the tracker, through its Plan file section. The tracker is the state: re-derive it every run, including "carry on" in a new session. With neither a tracker nor a plan file, say so before planning and offer the paths that work: file the issues on a tracker, or write a plan file in the repository, both with the create-issues skill, then plan from them; or run the tasks one at a time, each pasted into its own single-issue run.

## 1. Collect

Expand the goal into issues: a parent stands for its open children, recursively. A parent with one open child left is still a goal here, a one-issue batch followed by step 5.

For each issue, record what the plan needs, from its text and a glance at the code:

- **State**: done (its work merged, and closed where the tracker closes issues), in flight (a branch or open PR carrying its reference), or to do.
- **Blockers**: native links, plus "after #n" or "depends on" in the text.
- **Footprint**: the files and modules it names or will clearly touch, plus any shared state it changes: a schema or migration, config, generated files, a lockfile, a fixture.

Done when every issue has all three.

## 2. Plan

Pick the mode yourself: the first one below that the harness supports. The plan names it; the go covers it.

1. **Threads**: the harness can start top-level threads the user can open and talk to. One thread per issue, so a batch may hold several issues.
2. **Subagents**: otherwise. One subagent per issue, one at a time, so each batch is one issue.
3. **Inline**: no subagents either. Run the skill's single-issue steps yourself, one issue per batch.

Order the batches: an issue goes after every batch holding one of its blockers, since runners build on merged code. Issues share a batch only when neither blocks the other and their footprints are disjoint; overlapping branches conflict at merge, so when unsure, split. Each plan line names what puts an issue after another: a blocker, or the overlap. In-flight issues go first; otherwise keep the tracker's order.

Show the plan as markdown the harness renders, shaped like this example:

**Plan for #8 Loan reminders** (threads)

- **Batch 1**: #12 Due-date email, #15 Reminder settings page. No shared files or state, neither blocks the other
- **Batch 2**: #19 Weekly digest, after #12, and after #15 since both change the `reminders` table migration

Done: #10 · Waiting outside the goal: #21 (blocked by #30)

Each batch starts once the work of the one before is merged into the default branch and you say go.

Done when the user gives the **go**: their answer to the plan, or an explicit "just start" in the request. Naming the issues alone is not a go. With no one to answer, stop at the plan.

## 3. Run a batch

Start every runner of the batch at once, each with this brief and nothing more (a rerun adds what step 3's check found); its own run does the reading:

```text
Use the implement-issue skill on <issue link, or plan file path and task ID>, this issue alone.
Part of <goal>, planned by another run. Decisions already made for it: <each, or none>.
Work in your own worktree; leave other issues' branches alone.
```

- **Threads**: create each thread on its own worktree from the up-to-date default branch. The user answers a runner's questions in its thread. Wait with the harness's wait tool.
- **Subagents**: a subagent can't reach the user, so its questions come back with `NEEDS_CONTEXT`. Put them to the user in one round, then start a fresh runner with the answers as decisions; it resumes from its branch.

**Check** every `DONE` against the repository before reporting it. Read what is there; the full verification stays the runner's:

- Its branch exists, and `git log <default>..<branch>` has commits whose subjects name the issue's criteria.
- Its tests ran on the branch's tip: the branch's logbook (`show`) has a passing `run` at the tip commit with no uncommitted changes. Without one, rerun on the branch the narrowest check covering the criteria (the test file its report names).

A `DONE` that fails the check goes, once, to a fresh runner briefed with the original brief and every decision added since, plus the first runner's report and branch. A second miss is **unverified**: report it with what the check found.

Done when every runner has ended with its STATUS and every `DONE` is checked or reported as unverified.

## 4. Gate

Report in the plan's markdown, then end your turn:

**Batch 1 of 2 for #8 Loan reminders**

- #12 Due-date email: `DONE`, checked: branch `12-due-date-email`, 2 commits naming its criteria, tests passing at its tip
- #15 Reminder settings page: `NEEDS_CONTEXT`, should snoozing be per loan or per member?

Next: batch 2 (#19) once #15 is answered, both branches are merged into main, and you say go.

The gate opens when every issue of the batch has its work merged into the default branch, checked on the code host and the default branch (a merged PR, or commits carrying its reference), and the user says go. Until then, name what's missing and wait.

- An issue that ended `NEEDS_CONTEXT`, `BLOCKED`, or unverified keeps the gate shut; rerun its runner once the user answers, the blocker clears, or the user gives a decision after looking at the branch.
- Review feedback or more work on an issue goes to its runner: its thread, or a fresh runner with the request as a decision.
- If the user drops an issue, name the later issues it blocks; they wait for the user's call.

Once the gate opens, collect again, and show the plan again only if it changed.

## 5. Check the parent

When every child of a parent is done (the goal's parent, a plan file included, or a nested parent found while expanding it, innermost first), check each of that parent's own criteria against the merged work, citing the PR or file:line, and report the verdict:

- **All met**: say so.
- **Gaps**: list each unmet criterion.

What happens to the parent next (closing it, filing the gaps) is the user's call. Done when each such parent's verdict is in front of the user.
