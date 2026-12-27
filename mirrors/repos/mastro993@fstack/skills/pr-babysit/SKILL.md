---
name: pr-babysit
description: Watch a pull request through CI and review until the user merges it, fixing what blocks it on the way.
disable-model-invocation: true
compatibility: Needs the gh CLI (authenticated), git, jq, python3, a checkout of the PR's repository to push fixes from, and the resolve-merge-conflicts and receiving-code-review skills from the same plugin.
---

# PR babysit

**Goal:** the pull request merged by the user, with everything that blocks it fixed on the way.

fstack skills live at `../<name>/SKILL.md` from this file. A calling skill's rules win over these.

**Ready** means open and not a draft, checks green, approved or no review required, no review requested or changes requested, mergeable and up to date, and every thread answered. Ready is a milestone: keep watching until it is merged, closed, or the user says stop. When the user only asked to be told, report and change nothing.

1. Run `python3 <skill-dir>/scripts/pr_watch.py snapshot [PR]` and work on what already blocks it.
2. Wait for the next event with the host's watch tool, else `python3 <skill-dir>/scripts/pr_watch.py wait [PR]` in the background with a timeout of at least 30 minutes, ending your turn. On `NO CHANGE`, start it again without a word. Ignore `SUPERSEDED`.
3. Handle the event as below, tell the user in a line what changed after each push, and go back to 2.
4. When it becomes ready, say so with the link, and go back to 2. Read whether it is a draft from the latest snapshot.
5. When blocked on the user, ask, and keep a `wait` running.
6. At the end, stop the `wait` and remove your worktree.

## Events

- **Busy checkout** (uncommitted changes or another branch): leave it untouched. Work in `git worktree add --detach ../<repo>-pr-<n> origin/<head branch>` and push with `git push origin HEAD:<head branch>`.
- **Check failed**: read its log once with `gh run view <id> --log-failed`. Fix what this PR caused. Report what also fails on the base. Rerun an infrastructure failure once with `gh run rerun <id> --failed`. After two failed attempts at the same check, ask.
- **Review feedback**, bots' included: follow **receiving-code-review** in pipeline mode, from the checkout you push from. Its needs-human and clarify items go to the user. Once every thread of a human reviewer has a reply and none waits on the user, `gh pr edit <n> --add-reviewer <login>`.
- **`BEHIND`**: `gh pr update-branch <n>`. **`MERGE CONFLICT`**: **resolve-merge-conflicts**, merging the base in, never rebasing. In a GitHub stack, rebase instead, push with `--force-with-lease`, and do the same for each PR above, unless the caller gave those to someone else. Re-request approvals the push dismissed.
- Stage only the files you changed. Outside a stack's rebase, never force-push.
- Never merge, and never take a PR out of draft unless the caller asks.

## Review rounds

Only when the user or caller asks for the bots' sign-off, or to get the PR merged. A round is one review of the current head by each automated reviewer. It is **clean** when nothing in it makes you change code.

1. Find the bots that review this repo, and how each is triggered and shows it is done, in [references/review-bots.md](references/review-bots.md).
2. Get each one's review of the current head: wait for those that run on push, ask the others once. After 15 minutes of silence ask again, then tell the user. A quiet bot is pending, not clean.
3. Handle the findings, and repeat for the new head. When the review after the third round of fixes still raises something new, stop and ask, naming it and the three rounds.

While rounds run, ready also needs a clean round on the head: "ready, with a clean round".

**Reply:** the outcome with the link, and a short recap: pushes with their SHAs, reruns, replies, conflicts, and what is left to the user.
