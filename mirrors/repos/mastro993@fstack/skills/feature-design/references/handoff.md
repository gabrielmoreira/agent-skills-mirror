# Handoff

Follow the part for the user's pick, once they have made it.

Other fstack skills this file names live at `../../<name>/SKILL.md` from this file; load them from there.

## Build here

This session runs the build and keeps its context for decisions; subagents write the code. Build from the commit that holds the docs, one slice at a time in the spec's order, each slice through these two steps:

1. **Build** in a fresh subagent, as the `build` role in [roles.md](../../chef/roles.md). Its brief opens with the brief's goal, then gives the absolute path of the implement skill to follow, the spec as its spec file, the slice and its acceptance checks as the done-check, and the branch: the first slice creates it, the others build on it. It follows implement up to its commit and reports the commits, the checks against the baseline, and the done-check's output. A report with a failing check gets a fresh subagent with the same brief and that report.
2. **Review** the slice's commits as implement's review step says, starting its `judge` subagent from this session. Each fix goes back to the slice's `build` subagent with the findings, as [roles.md](../../chef/roles.md#escalate)'s Escalate section says.

Without subagents, follow the implement skill here for each slice.

The reply gives the branch, each slice's commits and done-check output, and each review finding with what became of it. Done when every slice is committed and reviewed on one branch, with its acceptance checks passing.

## New session

Start a new session with the harness's own means (a new thread, session, or background agent). Without one, give the user a prompt to paste. The prompt names the spec and the ADRs, and says to follow the implement skill to build the spec's slices in order, as decided.

A new session sees only what is on disk in its checkout: start it in this checkout, or in one that has the commit.

Done when the new session is running, or the user holds the prompt.

## Issues

Follow the create-issues skill to open issues for the spec. The contract is the spec, with its ADRs, glossary, and prototypes; its slices are a proposed split, and its numbered decisions and acceptance checks are the requirements. Once they are filed, the reply says how to build them: with chef (`/chef implement #<n>`), here or in a new session.

Done when the issues are filed, or their plan waits on the user's yes.
