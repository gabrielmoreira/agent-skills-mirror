---
name: pr-babysit
description: Watch a pull request through CI and review until the user merges it, fixing what blocks it on the way.
disable-model-invocation: true
compatibility: Needs the gh CLI (authenticated), git, jq, python3, a checkout of the PR's repository to push fixes from, and the resolve-merge-conflicts and receiving-code-review skills from the same plugin.
---

# PR babysit

Stay with the PR until it is merged or closed, or the user says stop. Green CI and **ready** (open and not a draft, checks green, approved or no review required, no review request or requested changes outstanding, mergeable and up to date, no thread awaiting a reply) are milestones, not the end: a late review or another PR landing on the base can break a ready PR without anyone touching it. A request that names a milestone ("babysit it until it's green", "till it's mergeable") still means the whole watch: say when the PR gets there and keep going. If the user only asked to be told ("let me know when CI finishes"), report and change nothing.

Other fstack skills this one names live at `../<name>/SKILL.md` from this file; load them from there.

## Watching

`scripts/pr_watch.py` (in this skill's directory) reads everything in one command:

- `python3 <skill-dir>/scripts/pr_watch.py snapshot [PR]`: state, failing checks, threads awaiting reply, and a `READY:` line with the blockers. Start with it; anything already failing or unanswered is your first work.
- `python3 <skill-dir>/scripts/pr_watch.py wait [PR]`: polls every 15 s and exits on the next new event (check failed or passed, review or comment, conflict, branch behind base, draft marked ready for review or converted back, merged or closed) with a fresh snapshot, or after 25 min with `NO CHANGE`. It skips your own comments. Starting a `wait` takes over from an older one on the same PR, which exits with `SUPERSEDED`: ignore that one.

Wait with a host PR-watch tool if you have one (e.g. `watch_pull_request`). Otherwise run `wait` as a background command with a timeout of at least 30 minutes (it can run for 25) and end your turn; handle its notification, then start it again. Without background commands, run it in the foreground. On `NO CHANGE`, re-arm silently: a ready PR can sit for hours before someone merges it.

## Acting

Fix failures as you normally would, minding these:

- **The user's checkout.** If it has uncommitted changes or another branch checked out, leave it untouched (no switch, stash, or commit). Work in `git worktree add --detach ../<repo>-pr-<n> origin/<head branch>` (after `git fetch`) and push with `git push origin HEAD:<head branch>`.
- **Review feedback.** When the watch turns up new review threads, review bodies, or comments awaiting a reply, bots' included, follow the receiving-code-review skill (`../receiving-code-review/SKILL.md`) in pipeline mode: the babysit request is the user's ask for the whole loop, fixed, pushed, and answered. Each new batch the watch reports is a new round of it; it fetches the current threads itself. Run it under these rules: from the checkout you push from (the worktree above when the user's checkout is busy), with its fixer pushing to the PR's head branch; fold its reply into your one-line update after the push and into the final recap; take its needs-human items and clarify questions to the user as Finishing says for being blocked on them.
- **Base moved.** On `BEHIND` with no conflict, `gh pr update-branch <n>` merges the base in on GitHub. On `MERGE CONFLICT`, follow the resolve-merge-conflicts skill to merge the base into the PR branch, under these rules: merge, never rebase (the shared branch keeps its history); when the user's checkout is busy, work and push in the worktree from the bullet above rather than a second one, and leave it for Finishing to remove; fold its report into your one-line update after the push and into the final recap. If the push dismissed approvals, re-request those reviewers.
- **CI.** Fetch a failed run's logs once (`gh run view <id> --log-failed`) and work from that output; to look over many runs or checks, use one `gh run list` or `gh pr checks` call with `--json` and only the fields you need. A failure that also happens on the base branch isn't this PR's to fix: report it. Infra failures (runner lost, network timeouts) get one `gh run rerun <id> --failed`. Stop and ask after two failed attempts at the same check.
- **Commits.** Stage only the files you changed (`git add <paths>`): tests and builds leave artifacts like `__pycache__/` that a broad add pushes into the PR for good. Never force-push a shared branch.
- **Re-review.** Once every thread from a human reviewer has a reply, `gh pr edit <n> --add-reviewer <login>`; hold off while a needs-human or clarify item of theirs still waits on the user.
- **Merging.** The user merges, even when they ask you to: tell them the PR is ready and leave the merge to them. Leave a draft a draft, and read whether it is one from the latest snapshot's `state` line, not from memory: its author can mark it ready on GitHub at any moment, even a PR you opened as a draft yourself.

After each push, tell the user in a line what changed, then go back to waiting.

## Review rounds

Run rounds only when the user or the caller asks for the automated reviewers' sign-off: a request to get the PR merged asks for it, and so does "till the bots have nothing left to say". With no automated reviewer on the repo, there are no rounds.

A **round** is one review of the current head from each automated reviewer on the repo. A round is **clean** when none of those reviews raises a new finding you change code for: a new thread, `CHANGES_REQUESTED`, or an actionable item in a review or summary body. A finding you answered without a code change, because the bot was wrong, keeps the round clean.

1. **Find the reviewers**: bots that reviewed or commented on this PR or recent ones, and bots whose config or workflow is in the repo. [references/review-bots.md](references/review-bots.md) has, per common bot, its trigger, whether it re-reviews each push on its own, and what clean looks like; for an unlisted bot, its earlier comments show the trigger.
2. **Get a review of the current head from each.** Bots that review on open or push need only a few minutes' wait; ask the others once per head with their trigger. A bot has reviewed the head once its result for that head shows, as [Reading a round](references/review-bots.md#reading-a-round) says; until then its review is **pending**, and a quiet bot is pending, not clean. A bot still silent 15 minutes after it should have answered gets asked once more; after that, tell the user. Its review stays pending until it lands on the head or the user says to go on without it.
3. **Handle the findings** through the receiving-code-review skill, as Acting's review feedback bullet says.
4. **Repeat** for each new head. Count the rounds whose findings you pushed fixes for. If the review after the third round of fixes still raises a new finding, stop: tell the user what is still being raised and that three rounds already ran, and ask whether to fix and continue or stop. Reviewers can produce new nits forever; the user decides when it's enough.

While rounds run, ready also needs the latest round on the head to be clean, with no bot review still pending on it. Say so in the ready line ("ready, with a clean round") so a caller can read it off.

## Finishing

When the PR becomes ready, tell the user in a line, with the link, and keep waiting. Say it again only if it became ready again after something changed.

If you're blocked on the user, ask, say you'll resume once they answer, and leave a background `wait` running so other events still reach you.

Once the PR is merged or closed, or the user says stop, report the outcome with the PR link and a short recap of what you did along the way (pushes with their short SHAs, reruns, replies, anything left for the user), since the user may not have read every line in between. Stop any background `wait` (or unwatch with the host tool), and remove any worktree you created.
