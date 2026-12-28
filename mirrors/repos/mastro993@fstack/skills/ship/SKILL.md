---
name: ship
description: Take finished work on a branch to a pull request that is reviewed, shown working, open, and watched until you merge it.
disable-model-invocation: true
compatibility: Needs git and the gh CLI (authenticated). Uses the code-review, verify, pr-open, and pr-babysit skills from the same plugin.
---

# Ship

**Goal:** a pull request you are convinced is ready for review, then watched until the user merges it.

fstack skills live at `../<name>/SKILL.md` from this file. A calling skill's rules win over these.

1. Commit only the files of this change, on its own branch. With no remote to push to, stop there and say so.
2. Unless the calling skill already reviewed the change, run **code-review**, fix what holds, commit the fixes, and rerun the project's checks and the caller's done-check.
3. Run **verify** when users touch what changed and nobody has shown this commit working.
4. Push, and open it with **pr-open**, or keep the description of the pull request it already has: ready when the checks pass and nothing is left to change, a draft until then. A draft the user asked for stays one.
5. Once ready, start **pr-babysit**, with review rounds when the user asked to get it merged.

**Reply:** the link, what review and verify found, and what is left to the user. For a draft, what is missing.
