---
name: implement-issues
description: Use when the user asks to build two or more filed issues, or a parent issue with its sub-issues. Not for several changes the user lists in the chat.
compatibility: Needs git, the gh CLI (authenticated), and subagents to work side by side. Uses the implement, workspace, pr-open, verify, pr-babysit, and handoff skills from the same plugin.
---

# Implement issues

**Goal:** every issue, or every pull request of the plan, in its own pull request ready for review, linked as GitHub stacks where one builds on another.

Before you start, copy every step into your todo tool.

1. **Collect** the open issues, a parent's sub-issues included, with their blockers and the files they touch, read with the tracker commands of the **status** skill. From a plan with no issues, take its pull requests, each with a done-check. After a break, start from the branches and pull requests already there.
2. **Shape the stacks:** a parent's sub-issues in one, blockers at the bottom; issues that touch the same code in one; unrelated ones each on their own. Show the plan, ask together everything only the user can decide, and carry on with what doesn't wait for an answer.
3. **Build** each stack from the bottom up, separate stacks side by side. Each pull request gets an **owner**: a fresh subagent in its own worktree, set up with the **workspace** skill. Give it the base (in a stack, the branch below), the issue and its parent, or the plan entry and the plan's header, the done-check, and the **implement** skill to follow up to its commit. It then opens a draft with the **pr-open** skill. Without subagents, do them one at a time.
4. **Check** each draft once its done-check and CI pass: a fresh subagent that didn't build it runs the **verify** skill on its head, against the issue's criteria. When they hold, mark it ready and start the **pr-babysit** skill; otherwise it goes back to the owner. After a later change it is a draft until checked again, except a rebase that leaves its `git patch-id` the same and its done-check and CI passing.
5. **Keep it moving.**
   - When a lower pull request changes, rebase the ones above and push with `--force-with-lease`.
   - When one has to wait, take it out of its stack and go on with those that don't need it. `gh api -X POST repos/<owner>/<repo>/stacks/<n>/unstack` removes every unmerged one, so link the rest again.
   - Look every hour. Replace an owner that pushed nothing for two looks in a row and isn't waiting on anything.
   - Stop at any limit the user set, and leave unfinished work with the **handoff** skill.
6. **Finish:** check the parent's own criteria on the top of its stack, and remove this run's own worktrees with the Remove step of the **workspace** skill's cleanup. The user merges.

**Reply:** each stack from the bottom up with its pull requests and their state, what waits and on what, the decisions made, and the parent's criteria met or missing.
