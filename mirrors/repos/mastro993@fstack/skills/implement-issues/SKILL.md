---
name: implement-issues
description: Take several issues, a parent issue, or a plan of several pull requests to one tested pull request each, linked as GitHub stacks.
disable-model-invocation: true
compatibility: Needs git, the gh CLI (authenticated), and subagents to work side by side. Uses the implement, workspace, pr-open, verify, pr-babysit, and handoff skills from the same plugin.
---

# Implement issues

**Goal:** every issue, or every pull request of the plan, in its own pull request ready for review, linked as GitHub stacks where one builds on another.

fstack skills live at `../<name>/SKILL.md` from this file.

1. **Collect** the open issues, a parent's sub-issues included, with their blockers and the files they touch, as [trackers.md](../status/references/trackers.md#record-an-issue) says. From a plan with no issues, take its pull requests, each with a done-check. After a break, start from the branches and pull requests already there.
2. **Shape the stacks:** a parent's sub-issues in one, blockers at the bottom; issues that touch the same code in one; unrelated ones each on their own. Show the plan, ask together everything only the user can decide, and carry on with what doesn't wait for an answer.
3. **Build** each stack from the bottom up, separate stacks side by side. Each pull request gets an **owner**: a fresh subagent in its own worktree, set up with **workspace**. Give it the base (in a stack, the branch below), the issue or plan entry, the done-check, and **implement** to follow up to its commit. It then opens a draft with **pr-open**. Without subagents, do them one at a time.
4. **Check** each draft once its done-check and CI pass: a fresh subagent that didn't build it runs **verify** on its head, against the issue's criteria. When they hold, mark it ready and start **pr-babysit**; otherwise it goes back to the owner. After a later change it is a draft until checked again, except a rebase that leaves its `git patch-id` the same and its done-check and CI passing.
5. **Keep it moving.**
   - When a lower pull request changes, rebase the ones above and push with `--force-with-lease`.
   - When one has to wait, take it out of its stack and go on with those that don't need it. `gh api -X POST repos/<owner>/<repo>/stacks/<n>/unstack` removes every unmerged one, so link the rest again.
   - Look every hour. Replace an owner that pushed nothing for two looks in a row and isn't waiting on anything.
   - Stop at any limit the user set, and leave unfinished work with **handoff**.
6. **Finish:** check the parent's own criteria on the top of its stack, and remove this run's own worktrees, as step 3 of [workspace's cleanup](../workspace/references/cleanup.md) says. The user merges.

**Reply:** each stack from the bottom up with its pull requests and their state, what waits and on what, the decisions made, and the parent's criteria met or missing.
