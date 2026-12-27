# Implement several issues

**Goal:** every issue in its own pull request, ready for review, linked as GitHub stacks.

1. Collect the open issues, a parent's sub-issues included, with their blockers and the files they touch, as [trackers.md](../../status/references/trackers.md#record-an-issue) says.
2. Shape the stacks: a parent's sub-issues in one, blockers at the bottom; issues that touch the same code in one; unrelated issues each on their own. Show the plan and carry on.
3. Give each issue an owner, as [pr-owners.md](../references/pr-owners.md) says, with chef's recipe for one issue. Build each stack from the bottom up, separate stacks side by side.
4. When an issue has to wait, take it out of its stack (`gh api -X POST repos/<owner>/<repo>/stacks/<n>/unstack` removes every unmerged one, so link the rest again), carry on with those that don't need it, and ask all open questions together.
5. Check the parent's own criteria on the top of its stack.

**Reply:** each stack from the bottom up with its pull requests, what waits and on what, and the parent's criteria met or missing.
