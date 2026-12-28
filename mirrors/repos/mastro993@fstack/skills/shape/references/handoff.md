# Handoff

Follow the part for the user's pick. Other fstack skills live at `../../<name>/SKILL.md` from this file.

When there are no issues, the first slice commits the spec with its code, and later ones read it from that branch. Each slice writes the approved changes the spec's Docs section gives it, and leaves a link there in place of the text.

## Build here

One slice at a time in the spec's order:

1. **Build** each slice in a fresh subagent. Its brief opens with the goal, then gives the absolute path of the implement skill, the spec as its spec file, the slice and its acceptance checks as the done-check, and the branch: the first slice creates it, the others build on it. It follows implement up to its commit and reports the commits, the checks against the baseline, the done-check's output, and any proposed domain doc changes. On a failing check, start a fresh one with the same brief and that report.
2. **Review** the whole branch after the last slice with the code-review skill, from this session. Findings that hold go to one fresh subagent.

Without subagents, follow the implement skill here for each slice, up to its commit.

**Reply:** the branch, each slice's commits and done-check output, the review findings you declined, and the proposed domain doc changes.

## New session

Start a new session with the harness's own means, in this checkout; without one, give the user a prompt to paste. The prompt names the spec, or holds its text when the session runs elsewhere, and any ADR already in the repository, and says to follow the implement skill for each of the spec's slices in order, as decided, up to its commit and all on one branch, committing the spec and its docs as said above, then the ship skill once for the branch.

## Issues

Follow the create-issues skill, and wait for the yes it asks for. The contract is the spec, with its Docs section and prototypes; its slices are a proposed split, and its numbered decisions and acceptance checks are the requirements. Once they are filed, the reply says how to build them: with the implement skill for one, or the implement-issues skill for all of them, here or in a new session.
