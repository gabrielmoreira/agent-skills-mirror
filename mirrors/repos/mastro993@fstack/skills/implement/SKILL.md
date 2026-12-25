---
name: implement
description: Take a code change from request to a tested, reviewed commit on its own branch.
disable-model-invocation: true
compatibility: Needs git and the project's own checks. Uses the workspace, code-review, and verify skills from the same plugin when a change calls for them, and a fresh subagent for the review when the harness has one.
---

# Implement

Take a code change from request to a reviewed commit on its own branch. The change is done when what was asked for holds in every case it covers, a check that failed before the change passes after it (for a change that must keep behavior, the same check passes on both sides), and the project's checks are no worse than before.

Other fstack skills this one names live at `../<name>/SKILL.md` from this file; load them from there. When another skill called this one, its rules win for scope, branch, commits, review, and the reply.

## What holds

- **Branch.** Work on the branch a caller set up, else on a new one from the default branch, named the repo's way. When the checkout holds someone's unrelated work, or other agents work in the same repository, get a separate one with the workspace skill.
- **Outside callers.** When the change would break something outside the repo relies on (a public API, a CLI, a schema or file format another program reads), ask first, with the options and your recommendation. With no one to answer, keep outside callers working and say so.
- **A fix starts with its failing test**, seen to fail for the reported reason and committed on its own before the fix, so the history shows both. Where a test would only check mocks or needs infrastructure the project lacks, use a command that shows the bug instead. When a hook refuses a red commit, the test lands with the fix.
- **Tests stay honest.** An existing assertion changes only when the requirement behind it changed, and the reply says which. A test your change breaks only because it was pinned to internals is rewritten through the public interface; tests that still pass stay as they are.
- **Scope.** Finish the change everywhere it reaches: callers, docs, examples, data already stored in the old shape. An improvement nobody asked for is a follow-up in the reply, not a diff.
- **Two failed attempts** at the same failure end the run: report the error, both attempts, and your best hypothesis, and offer the diagnose skill.

The user can ask for test-first work throughout; then follow the tdd skill.

## Checks

Know which checks already fail before you start. Run what covers the code you are changing as you go, and everything once on the final tree. When people or programs reach what changed through a UI, a CLI, or an API, see it work there too, since tests can pass while the change isn't wired in; use the verify skill when starting the app takes setup. When the caller or the user gave a **done-check**, run it last, on the committed tree, and quote its output.

## Review

Once the work is committed, one fresh subagent that didn't write it reviews `<base>...HEAD`. Give it the refs, the goal, the request in the user's words, and the spec's path when there is one, and none of your reasoning, so it doesn't share your blind spots. Ask for bugs with the input that triggers them and for requirements missed, in code the diff touches, and nothing on style.

Use the code-review skill in its place, run from this session, when the diff is too large for one reader, or when it changes who may do what or rewrites data that can't be restored. When a caller reviews the whole branch itself, leave the review to it.

Findings are claims to check: fix the ones that hold, decline the others with a reason, and rerun the checks after the fixes. One round is enough. Without subagents, read the diff yourself and say the review wasn't independent.

Stop at the committed branch: pushing, opening a pull request, and merging are the user's call.

## Reply

What changed and why, with the branch; the evidence that it works, including the failing run before a fix and the passing run after; decisions the user may want to overrule; review findings you declined; and follow-ups.
