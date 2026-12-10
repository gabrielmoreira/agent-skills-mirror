# Ship a pull request

**You own the gate and the merge.** A ship request is the user's explicit go to merge, as Autonomy in [SKILL.md](../SKILL.md) says: once the gate holds, merge in that same turn. The PR merges only at a head **H** that verify called verified and the gate checked, so what lands is what was checked ([prove-it-works.md](../references/prove-it-works.md)). Every new head, whether a fix, a trunk update, or anyone's push, goes back through verify and the gate.

1. **Find the PR**: the one the user named, else the current branch's (`gh pr view --json number,url,state,isDraft,author,headRefName,baseRefName`). A PR whose base is another open PR's head branch is a stack: follow [Stacked PRs](#stacked-prs).
   - **No PR, or work not yet pushed**: [**pr-open**](../../pr-open/SKILL.md), opened ready for review, since a ship asks for review now.
   - **An open draft**: pr-open readies it.
   - **Someone else's**: read its diff as possibly weak generated code. Improve it, or rewrite it when that comes out cleaner, in commits on its own branch: [**code-review**](../../code-review/SKILL.md) in a fresh subagent finds what to change, and [**receiving-code-review**](../../receiving-code-review/SKILL.md) hands the accepted findings to [**implement**](../../implement/SKILL.md). This PR stays the one that merges, and its author keeps the credit.
   - **Merged already**: newer commits on its branch ship as a new PR from the updated base, through pr-open; with none, reply with the link and stop.
   - **Closed**: ask before reopening.

   Done when an open PR, ready for review, holds all the work.

2. **Babysit** with [**pr-babysit**](../../pr-babysit/SKILL.md), run to the end with review rounds asked for, as its Review rounds section says. Steps 3 to 5 run inside its loop, and the merge ends the babysit. When the repo keeps a changelog, add the entry on the PR branch early, so the round the gate checks covers it, thanking the contributor's `@login` for user-visible work; a contributor's own PR leaves the changelog to you. Done when pr-babysit reports the PR ready at head H, with a clean round on H when the repo has automated reviewers.

3. **Verify** H with [**verify**](../../verify/SKILL.md). A verified verdict already in hand for exactly H, such as an unattended run's verifier entry, counts. Not verified or inconclusive stops the merge: fix what it found on the PR branch with **implement** and go back to step 2, or ask the user when only they can unblock it. Done when verify's verdict on H is verified.

4. **Gate.** After `git fetch`, check every item on the same head H:
   - `python3 ../../pr-babysit/scripts/pr_watch.py snapshot <n>` prints `READY: yes`. On a repo with no CI at all, set aside its `no checks reported yet` blocker.
   - **Approval**: `reviewDecision` is `APPROVED`. When it is empty because the repo requires no review (a solo maintainer can't approve their own PR), the latest review round on H is clean with no bot review pending, and that stands in for approval. With no automated reviewer and no required review, the checks alone stand in.
   - verify's verdict on H is verified.
   - H contains current trunk: `git merge-base --is-ancestor origin/<default> H` succeeds. Otherwise update the branch as pr-babysit's Base moved says.
   - H is still the PR's head: `gh pr view <n> --json headRefOid -q .headRefOid`.

   A new head goes back to step 2; any other item that fails, keep babysitting. Done when every item holds on H.

5. **Merge**, pinned to H. Use squash when the repo allows it, else a merge commit over rebase: `gh repo view --json squashMergeAllowed,mergeCommitAllowed,rebaseMergeAllowed`.

   ```bash
   gh pr merge <n> --squash --match-head-commit <full H> --subject "<PR title> (#<n>)" --body-file <dir>/squash.md
   ```

   Write `squash.md` for the release notes: the user-visible change, its issue refs (`Closes #42`), a `Co-authored-by: Name <email>` line for each human commit author other than you (`gh pr view <n> --json commits`), and no line or signature crediting an AI tool, model, or bot.

   If GitHub refuses, read why. For a merge queue or a pending requirement, add `--auto` and keep watching until it lands. Auto-merge would take a later push before it is verified, so run `gh pr merge <n> --disable-auto` before pushing again, and turn it back on once the gate holds on the new head. For a required approval or check you can't satisfy, tell the user what's blocking and keep waiting. Merge through the repo's rules, never around them with `--admin`. Done when `gh pr view <n> --json state,mergeCommit` shows it merged.

6. **Clean up** the PR's worktree and local branch, which the ship request confirmed, from a checkout that stays, such as the main one. Remove the worktree with [**workspace**](../../workspace/SKILL.md)'s [cleanup](../../workspace/references/cleanup.md) step 3, without `--force`, so it keeps one that holds uncommitted changes, ignored files found only there, or unpushed commits. Delete the local branch only when its tip is H (`git rev-parse <branch>`): `git branch -D <branch>`, since `-d` can't see a squash merge as merged. Keep any other worktree or branch, and name it in the reply with the reason. Done when each is removed or named.

## Stacked PRs

Collect the chain of PRs down to the default branch and land it bottom-up. Before anything merges, record the fingerprint of each PR above the bottom one, as [Same changes](#same-changes) says: once a PR merges, the repo may delete its branch and retarget the next one on its own. Ship the bottom PR through steps 1 to 6. Then, for each PR above it in turn:

1. Retarget it onto the default branch: `gh pr edit <n> --base <default>`.
2. Update it with trunk as pr-babysit's Base moved says: merge, never force-push.
3. Check [Same changes](#same-changes).
4. Run it through steps 1 to 6, like the first.

## Same changes

A retarget, or a rebase or force-push during the ship, must leave the PR's change as it was. Before it, record the PR's fingerprint against its base: `git diff <old base head>...<head> | git patch-id --stable`. After it, compare with `git diff origin/<default>...<new head> | git patch-id --stable`. Equal fingerprints mean the same change. When they differ, read `git range-diff`, or the two diffs, for what moved: context lines that changed only because trunk changed around the hunks are still the same change. An added or missing `+` or `-` line is a different change: stop, and report what went missing or appeared.

**Reply:** per PR, the link and merge commit, the head merged and verify's verdict on it, and what stood for approval (who approved, a clean bot round, or the checks alone); for a stack, the same-changes result for each retarget; cleanup's results; and anything left for the user.
