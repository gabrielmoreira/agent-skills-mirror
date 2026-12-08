---
name: implement
description: Take a code change from request to a tested, reviewed commit on its own branch.
disable-model-invocation: true
compatibility: Needs git and the project's own test, typecheck, lint, and build tooling. Follows the tdd, code-review, verify, and workspace skills from the same plugin, and starts a fresh subagent for the review when the harness has one.
---

# Implement

Take a code change from request to a reviewed commit on its branch: ground, build test-first, verify, commit, then have a fresh reviewer check the work and fix what it finds.

Other fstack skills this one names live at `../<name>/SKILL.md` from this file; load them from there.

When another skill called this one, its rules win wherever the two differ: scope, tests, commits, review, stop rules, and the reply.

A request can come with an agreed **brief** (from the clarify skill or the user): a goal and a **done-check**, the condition that proves the work done. It can also come with a **spec file**, the written spec the work must meet (from the feature-design skill or a calling skill).

## 1. Ground

Read the code the change touches and its callers.

On the default branch with a clean tree, create a branch in place, named the way the repo names them or as a calling skill names it. In a checkout holding work unrelated to this change, or with other agents working in the same repository at once, follow the workspace skill instead, handing it the branch name a calling skill gave. When a calling skill already set up the branch and worktree for this run, build on that branch in that worktree.

The **baseline** records every check already failing. Take the workspace skill's when it ran, or a calling skill's when the caller recorded one; otherwise run it in the tree you build in, as the workspace skill's Baseline step says.

When the change would break something outside the repo relies on (a public API, a CLI, a schema or file format another program reads), ask before building: the options, the cost of each, your recommendation first. With no one to answer, keep outside callers working and say so.

The **base** the review starts from is the branch a calling skill names as the one it started yours from; otherwise note the SHA of HEAD.

Done when you know every caller of what changes, the baseline and base are recorded, and you are on a working branch: your own, or the one a calling skill set up.

## 2. Build

Follow the tdd skill for every behavior change: a feature, a fix, a changed rule. This skill commits, so a fix gets tdd's red commit before the fix is built. Refactors keep every observable result; a test that breaks while behavior holds was pinned to internals, so rewrite it through the public interface and report it.

Work in **thin slices**, one thing at a time, the project building after each. After each slice, run typecheck and the one test file that covers it. Propagate every reference to what changed: call sites, docs, the README, examples. An improvement you notice outside the request goes to Follow-ups, with that code left as it is.

When the same failure survives two different attempts (an attempt is one hypothesis changed and run), stop and report the error, each attempt, and your best hypothesis, and offer the diagnose skill (`../diagnose/SKILL.md`) to find the cause.

Done when every behavior in the request has a passing test, or the passing runnable check tdd chose in its place, every reference is propagated, and the full suite has run on the result.

## 3. Verify and commit

Rerun every baseline check on the final tree; a run from before the last edit doesn't count. When no check exercises a changed command, job, or server, run it once. Every claim in the reply rests on output seen in this step. Then commit the rest of your changes to the current branch.

Run the brief's done-check last, on the committed tree, and keep the command and its output for the report. A done-check that is an observation of the running app runs by following `../verify/SKILL.md`; keep its verdict for the report.

Done when every check matches or beats the baseline, `git status` shows none of your changes left uncommitted, and the done-check, when there is one, passed, or verify's verdict on it is verified or inconclusive.

## 4. Review

Start a fresh subagent that didn't write the code, as the `judge` role in [roles.md](../chef/roles.md). Its brief opens with the agreed goal when there is one, then asks it to follow the code-review skill at `<skill-dir>/../code-review/SKILL.md`, with the real absolute path, on `<base>...HEAD` (three dots, so newer base commits merged in stay out of the review), with the spec file as its spec file when there is one, else the user's request quoted as the requirements. Give it refs and paths only; this conversation and your reasoning stay with you, so the reviewer doesn't share your blind spots. Without subagents, follow the code-review skill yourself and say in the reply that the review wasn't independent.

Act on each finding:

- **Confirmed and in scope**: fix it, a bug fix starting with its failing test and red commit. Commit the fixes on top and rerun the checks and the done-check as in step 3; the report quotes the done-check's last run.
- **One you disagree with**: decline it, with the reason.
- **Outside the request**: add it to Follow-ups.

Done when every finding is fixed, declined with a reason, or listed as a follow-up. Stop at the committed branch: pushing, opening a pull request, and merging are the user's call.

## Report

Open with the agreed goal when there is one. Report what changed, with the branch and its commits; the checks against the baseline; the done-check quoted: its command and output, or verify's verdict on the observation; for each fix, the run where its test failed before the fix (the command and its failing line) and the run where it passed after; each review finding and what became of it; the decisions you made; and the follow-ups.
