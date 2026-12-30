---
name: pr-babysit
description: Use when getting an open pull request through CI and review, such as fixing its failing checks or review comments, or watching it until it merges.
compatibility: Needs the gh CLI (authenticated), git, jq, python3, a checkout of the PR's repository to push fixes from, and the resolve-merge-conflicts and handle-code-review skills from the same plugin.
---

# PR babysit

**Goal:** the pull request merged by the user, with everything that blocks it fixed on the way.

A calling skill's rules win over these.

**Ready** means open and not a draft, checks green, approved or no review required, no review requested or changes requested, mergeable and up to date, and every thread answered. In a repository with no CI, the project's own checks passing on the head count as green.

The watch ends at the stopping point the user names, such as "until it's green" or "when CI finishes". With none named, it goes on past ready until the PR is merged or the user says stop. When the PR is closed without merging, say so, change nothing on it, and keep watching in case it is reopened. When the user only asked to be told, report and change nothing.

1. Run `python3 <skill-dir>/scripts/pr_watch.py snapshot [PR]` and work on what already blocks it.
2. Wait for the next event with the host's watch tool, else `python3 <skill-dir>/scripts/pr_watch.py wait [PR]` in the background with a timeout of at least 30 minutes, ending your turn. On `NO CHANGE`, start it again without a word. Ignore `SUPERSEDED`.
3. Handle the event as below, tell the user in a line what changed after each push, and go back to 2.
4. When it becomes ready, say so with the link, and go back to 2 unless that is the stopping point. Read whether it is a draft from the latest snapshot.
5. When blocked on the user, ask, and keep a `wait` running.
6. When the watch ends, stop the `wait` and remove your worktree.

## Events

- **Busy checkout** (uncommitted changes or another branch): leave it untouched. Work in `git worktree add --detach ../<repo>-pr-<n> origin/<head branch>` and push with `git push origin HEAD:<head branch>`.
- **Check failed**: read its log once with `gh run view <id> --log-failed`. Fix what this PR caused. Report what also fails on the base. Rerun an infrastructure failure once with `gh run rerun <id> --failed`. After two failed attempts at the same check, ask.
- **Review feedback**, bots' included, from the checkout you push from:
  1. Load the **handle-code-review** skill and follow it to its plan.
  2. Fix the plan's fix queue yourself, without asking, and push once the project's checks pass.
  3. Answer with step 4 of handle-code-review. Its needs-human and clarify items go to the user; the rest doesn't wait for them.
  4. Once every thread of a human reviewer has a reply and none waits on the user, `gh pr edit <n> --add-reviewer <login>`.
- **`BEHIND`**: `gh pr update-branch <n>`. **`MERGE CONFLICT`**: load the **resolve-merge-conflicts** skill and follow it, merging the base in, never rebasing. In a GitHub stack, rebase instead, push with `--force-with-lease`, and do the same for each PR above, unless the caller gave those to someone else. Re-request approvals the push dismissed.
- Stage only the files you changed. Outside a stack's rebase, never force-push.
- Never merge, and never take a PR out of draft unless the caller asks.

## Review rounds

Only when the user or caller asks for the bots' sign-off, or to get the PR merged. A round is one review of the current head by each automated reviewer. It is **clean** when nothing in it makes you change code.

1. Find the bots that review this repo, and how each is triggered and shows it is done, in [references/review-bots.md](references/review-bots.md).
2. Get each one's review of the current head: wait for those that run on push, ask the others once. After 15 minutes of silence ask again, then tell the user. A quiet bot is pending, not clean.
3. Handle the findings, and repeat for the new head. When the review after the third round of fixes still raises something new, stop and ask, naming it and the three rounds.

While rounds run, ready also needs a clean round on the head: "ready, with a clean round".

**Reply:** the outcome with the link, and a short recap: pushes with their SHAs, reruns, replies, conflicts, and what is left to the user.
