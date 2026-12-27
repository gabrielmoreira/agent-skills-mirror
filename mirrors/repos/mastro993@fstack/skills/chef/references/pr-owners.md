# One agent per pull request

**Goal:** every pull request built by its own agent, the **owner**, and checked by another.

1. Start a fresh BUILD agent per pull request in its own worktree, with [**workspace**](../../workspace/SKILL.md). Give it the base (the branch below, in a stack), the recipe, and the done-check. It opens a draft with [**pr-open**](../../pr-open/SKILL.md) and pushes as it goes.
2. When its done-check and CI pass, a fresh REVIEW agent runs [**verify**](../../verify/SKILL.md) on the pull request's head. Verified: mark it ready and start [**pr-babysit**](../../pr-babysit/SKILL.md). Otherwise it goes back to the owner.
3. A later change turns it back into a draft until it is verified again, except a rebase that leaves its `git patch-id` the same.
4. In a stack, when a lower pull request changes, the owners above rebase their own branches and push with `--force-with-lease`.
5. Look every hour. Stop and replace an owner that pushed nothing for two looks in a row and isn't waiting on anything.
6. Keep decisions in one [**logbook**](../../logbook/SKILL.md). "Carry on" starts from it, the branches, and the pull requests.
7. At the end, remove this run's own worktrees, as step 3 of [workspace's cleanup](../../workspace/references/cleanup.md) says.
