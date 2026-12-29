---
name: status
description: Use when the user asks where work stands, what waits on them, or what changed since they last looked.
compatibility: Needs git, python3, and gh or the project's tracker CLI. Reads the handoff, pr-babysit, workspace, and writing skills from the same plugin, and offers the verify skill for claims nobody checked.
---

# Status

**Goal:** a report read in two minutes: what waits on the person, what changed, what is blocked, and what nobody checked, each claim linked to its evidence.

A calling skill's rules win over these.

This skill only reads. The tree, commits, branches, pull requests, and a `wip:` note stay as they are, and no app or check is run.

1. List the units: each branch with its pull request, `wip:` note, and issue, and each issue without a branch. The scope is what the user named, else the current branch; on the default branch, everything open. Run `git fetch` first.
2. Read each unit:
   - its commits with bodies, and the `wip:` note, laid out as the **handoff** skill says;
   - its issue and blockers, with the commands in [references/trackers.md](references/trackers.md);
   - its checks and reviews, with `pr_watch.py peek <PR>` of the **pr-babysit** skill, never `snapshot` or `wait`;
   - its worktree, with `worktrees.py list` of the **workspace** skill.
3. Sort what you found: **waiting on the person** (open questions, assumptions made for them, merges, contradicted claims), **blocked** (failing checks, conflicts, unmerged blockers), **changed** for someone using the product, and **unchecked** (claimed but not run, or run on an older commit). Drop the rest.
4. Write it with the **writing** skill, in this order, leaving out empty parts:
   - First sentence: what waits on the person, or that nothing does.
   - **What happened**, under 100 words, with the trail's screenshots first.
   - **Decisions**, about 30 words each: the pick, what it changes for users, the evidence, the risk.
   - **Blocked**, with links.
   - **Unchecked**, with where each claim came from, and an offer to run the **verify** skill.
   - **Units**, one line each, for a wide scope.

Say what a person sees: "ready to merge", not "mergeStateStatus CLEAN". Name a source you couldn't read.

**Reply:** the report, then an offer of the next step.
