# Implement an issue

**Goal:** the issue's acceptance criteria met, nothing more, in a pull request.

1. Read the issue, its parent, its comments, and what it links, with the commands in [trackers.md](../../status/references/trackers.md). Continue its branch or pull request when it has one, with [**handoff**](../../handoff/SKILL.md).
2. Stop and ask when the criteria are missing or can't be checked, the issue and the code disagree, a blocker's work isn't in the base (an open blocker whose work is in the branch below is fine), it is closed or assigned to someone else, or it needs a breaking or out-of-scope change.
3. Assign it, and give each criterion a test, or a manual check when no test can prove it.
4. Build with [**implement**](../../implement/SKILL.md), one commit per criterion.
5. Check the diff against each criterion, take out anything the issue doesn't ask for, and rerun the checks after a change.
6. Open its pull request, with the recipe chef routes for it. An owner stops at its pushed draft instead.

**Reply:** each criterion with its proof, the manual checks left, and follow-ups.
