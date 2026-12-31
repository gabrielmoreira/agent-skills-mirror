---
name: implement-issue
description: Use when the user asks to build, fix, or continue one or more filed issues, a parent issue with its sub-issues included. Not for work the user only describes in the chat.
compatibility: Needs git, the tracker's CLI or MCP, the gh CLI (authenticated) for stacks, and subagents to work side by side. Uses the implement, status, workspace, pr-open, verify, pr-babysit, and handoff skills from the same plugin.
---

# Implement issue

**Goal:** every issue the user named, assigned and built, in its own pull request ready for review.

Before you start, copy every step into your todo tool.

1. **Read** each issue with its comments, its artifacts (on GitHub, `gh api 'repos/<owner>/<repo>/issues/<n>/artifacts?per_page=100'`), its blockers, and its parent for the spec and doc texts, with the tracker commands of the **status** skill. A parent stands for its open sub-issues, and a plan file is a parent. Note the branch or pull request an issue already has.
2. **Hold back** an issue whose criteria are missing or can't be checked, that disagrees with the code, that is closed or assigned to someone else, or that has a blocker whose work is neither in the base nor part of this run. Ask about all of them together, and carry on with the rest.
3. **Assign** each issue you will build, and a parent the user named that nobody else holds, to the account your tracker tool is signed in as, before any code. Assign one you held back once it is cleared. When the tracker refuses, say so in the reply and carry on.
4. **Build.**
   - **One issue:** follow the **implement** skill to its end, continuing the branch or pull request it already has with the **handoff** skill.
   - **Several:** follow the section below.

## Several issues

1. **Shape the stacks:** a parent's sub-issues in one, blockers at the bottom; issues that touch the same code in one; unrelated ones each on their own. Show the plan and go on.
2. **Build** each stack from the bottom up, separate stacks side by side. Each pull request gets an **owner**: a fresh subagent in its own worktree, set up with the **workspace** skill. Give it the base (in a stack, the branch below), the issue and its parent, any branch it already has, the done-check, and the **implement** skill to follow up to its commit. It then opens a draft with the **pr-open** skill. Without subagents, do them one at a time.
3. **Check** each draft once its done-check and CI pass: a fresh subagent that didn't build it runs the **verify** skill on its head, against the issue's criteria. When they hold, mark it ready and start the **pr-babysit** skill; otherwise it goes back to the owner. After a later change it is a draft until checked again, except a rebase that leaves its `git patch-id` the same and its done-check and CI passing.
4. **Keep it moving.**
   - When a lower pull request changes, rebase the ones above and push with `--force-with-lease`.
   - When one has to wait, take it out of its stack and go on with those that don't need it. `gh api -X POST repos/<owner>/<repo>/stacks/<n>/unstack` removes every unmerged one, so link the rest again.
   - Look every hour. Replace an owner that pushed nothing for two looks in a row and isn't waiting on anything.
   - Stop at any limit the user set, and leave unfinished work with the **handoff** skill.
5. **Finish:** check the parent's own criteria on the top of its stack, and remove this run's own worktrees with the Remove step of the **workspace** skill's cleanup. The user merges.

**Reply:** for one issue, the **implement** skill's reply. For several, each stack from the bottom up with its pull requests and their state, the decisions made, and the parent's criteria met or missing. Either way, what waits and on what, and any issue left unassigned.
