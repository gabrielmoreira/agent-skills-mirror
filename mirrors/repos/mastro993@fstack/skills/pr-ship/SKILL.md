---
name: pr-ship
description: 'Get a change merged: open or ready the pull request, handle CI and automated reviews, then merge.'
disable-model-invocation: true
compatibility: Needs the gh CLI (authenticated), git, python3, and the pr-open and pr-babysit skills from the same plugin.
allowed-tools: Bash(gh pr merge *)
---

# PR ship

The user asked for the change to land: get it merged through every gate the repo has, once the automated reviewers have nothing new to say.

Other fstack skills this one names live at `../<name>/SKILL.md` from this file; load them from there.

## 1. Get a PR that's ready for review

Look up the PR the user named, or the current branch's: `gh pr view --json number,url,state,isDraft,headRefName,baseRefName`. Work not yet on the remote (`git status -sb`) ships too: commit its files, asking if it's unclear which belong to it, and push them to the PR's branch.

- **No PR.** Load the pr-open skill and open it with that, against the default branch. If it opened as a draft, `gh pr ready <n>`.
- **Draft.** `gh pr ready <n>`.
- **Someone else's PR.** Read its diff as possibly weak generated code: improve it, or rewrite it when that comes out cleaner, with commits on its own branch, so this PR is the one that merges and its author keeps the credit.
- **Merged already.** With newer commits on the branch, ship those as a new PR from the updated base; otherwise report it with the link and stop. **Closed:** ask before reopening.

## 2. Babysit it

Load the pr-babysit skill and run it to the end: it does the watching, CI and conflict fixes, review feedback (handed to the receiving-code-review skill, which fixes and replies), re-requesting, progress lines, and finishing. Shipping is the go-ahead it otherwise waits for: the PR leaves draft (step 1), and you merge it once step 4's gate holds, which ends the babysit. Steps 3 and 4 run inside that loop.

## 3. Review rounds

A **round** is one review of the current head from each automated reviewer on the repo. A round is **clean** when none of those reviews raises a new finding you change code for: a new thread, `CHANGES_REQUESTED`, or an actionable item in a review or summary body. A finding you answered without a code change, because the bot was wrong, keeps the round clean.

1. **Find the reviewers**: bots that reviewed or commented on this PR or recent ones, and bots whose config or workflow is in the repo. [references/review-bots.md](references/review-bots.md) has, per common bot, its trigger, whether it re-reviews each push on its own, and what clean looks like; for an unlisted bot, its earlier comments show the trigger.
2. **Get a review of the current head from each.** Bots that review on open or push need nothing from you but a few minutes' wait; ask the others once per head with their trigger. If a bot hasn't answered 15 minutes after it should have, ask once more, then leave it out of the round and tell the user.
3. **Handle the findings**: pr-babysit hands them to the receiving-code-review skill. When a bot answers your reply with nothing new (a thanks), resolve its thread; unlike a human, the bot never will:

   ```bash
   gh api graphql -f query='mutation($id: ID!) { resolveReviewThread(input: {threadId: $id}) { thread { isResolved } } }' -f id=<thread id>
   ```

4. **Repeat** for the new head. Count the rounds whose findings you pushed fixes for. If the review after your third round of fixes still raises a new finding, stop: tell the user what is still being raised and that three rounds already ran, and ask whether to fix and continue, merge as is, or stop. Reviewers can produce new nits forever; the user decides when it's enough.

With no automated reviewer on the repo, the gate is CI plus the reviews the repo requires.

## 4. Merge

The ship request is the user's explicit, standing go-ahead to merge: once the gate below holds, run `gh pr merge` yourself in that same turn and report the result.

Merge when both hold for the same head:

- `pr_watch.py snapshot` prints `READY: yes`. On a repo with no CI at all, set aside its `no checks reported yet` blocker;
- the latest round on that head is clean, with no bot review still pending on it.

Use squash when the repo allows it, otherwise the method it does allow (merge commit over rebase if both): `gh repo view --json squashMergeAllowed,mergeCommitAllowed,rebaseMergeAllowed`. Pin the merge to the head you checked, by its full SHA from `gh pr view <n> --json headRefOid -q .headRefOid`, so a push that lands in between stops it:

```bash
gh pr merge <n> --squash --match-head-commit <full head sha> --subject "<PR title> (#<n>)" --body-file <dir>/squash.md
```

Write `squash.md` for the release notes: the user-visible change, its issue refs (`Closes #42`), and a `Co-authored-by: Name <email>` line for each human commit author other than you (`gh pr view <n> --json commits`), and no line or signature crediting an AI tool, model, or bot. When the repo keeps a changelog, add the entry on the PR branch before the gate's last round, thanking the contributor's `@login` for user-visible work; a contributor's own PR leaves the changelog to you.

If GitHub refuses, read why. For a merge queue or a pending requirement, add `--auto` and keep watching until it lands; auto-merge would also take a later push before its round ran, so `gh pr merge <n> --disable-auto` before pushing again and re-enable once the gate holds on the new head. For a required approval or check you can't satisfy, tell the user what's blocking and keep waiting. Merge through the repo's rules, never around them with `--admin`.
