# Open a PR

Ends with a pull request ready for the user's merge and a watch on it. A PR that is already open and only has to ship keeps its content as its author left it: go straight to readying and babysitting it.

1. **Branch.** Commit the files that belong to the change on their own branch, named the repo's way, asking when it's unclear which belong. Leave unrelated changes in the tree and mention them.
2. **Clean up, then review**, in that order so the review sees the final code. A branch implement built this session already has both. For any other, decide on [**deslop**](../../deslop/SKILL.md) as Cleanup in [SKILL.md](../SKILL.md) says, then run [**code-review**](../../code-review/SKILL.md) on `<base>...<head commit ID>` and fix what holds. Leave uncommitted work that isn't part of the change out of both.
3. **Verify** with [**verify**](../../verify/SKILL.md) when a user touches what changed (a UI, a CLI, an API). Not verified goes back to implement, and without a fix the run ends there with no PR. Inconclusive is not a pass: what it couldn't check goes in the PR's Verification section.
4. **Open** it with [**pr-open**](../../pr-open/SKILL.md), ready for review unless the user asked for a draft. A draft that was already open and only gets new work stays a draft. Hand over the goal, the base, the issues it resolves, and the evidence.
5. **Babysit** it with [**pr-babysit**](../../pr-babysit/SKILL.md) right away, without waiting to be asked, and with review rounds when the user asked to ship or merge it. The watch runs in the background until the PR is merged or closed, or the user says stop.

**Reply**, once the watch is running: the PR's link and title, what review and verify found, and what is left to the user. When another recipe built the branch in this run, its reply comes with it.
