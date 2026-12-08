# Unattended run

The user hands over a goal and its limits, then walks away. The run is chef's routing, repeated: each **round** routes the work left, runs it, and checks the **exit condition** against what is really there. Only the exit condition passing, a **limit**, or work that all waits on the user ends the run, and it ends with a logbook a separate agent checked and a status report. Steps 3 to 6 hold inside every round.

1. **Start.** Write the exit condition as a check that can fail: "`pnpm test` passes", or "PRs #12, #15, and #19 are open and verify's verdict on each is verified". Write the limits: the time or budget, the actions allowed, and when to give up. Ask for anything missing in one message, before the user leaves.

   A goal that names merging ("get #12–#19 merged") is the user's go for those merges, each made with [**pr-ship**](../pr-ship/SKILL.md). Any other goal ends at open PRs whose verify verdict is verified, or at the branch when the goal asks for no PR, as Autonomy in [SKILL.md](SKILL.md) says.

   Open one logbook for the whole run with [**logbook**](../logbook/SKILL.md)'s step 1, shared by every branch and subagent. Done when its first entry holds the goal, the exit condition, the limits, and whether the run merges.

2. **Rounds.** Route the work left as chef routes any task: a recipe from the Recipes table in [SKILL.md](SKILL.md), else the triggers. Run it, then check the exit condition through logbook's `run` with `--phase round <n>`. That entry is the round's record, and it holds what the check saw, not what the round claimed. Work a recipe hands back for another recipe, such as issues it filed, is the next round's work. When the check still fails, compare the run so far against the limits from step 1; a limit reached goes to step 7. Done when a round's `run` of the exit condition passes; then go to step 8.

3. **Questions.** A question only the user could answer becomes a logged decision, as Autonomy's Run until done in [SKILL.md](SKILL.md) says. Work that waits on the user gets a logbook entry naming what it waits for, and the run carries on with the work that doesn't. When everything left waits on the user, go to step 7. Done when every question is a logged decision or a logged wait.

4. **Waiting.** Wait on events: checks finishing, a review, a merge. Use the host's PR-watch tool when it has one, else `python3 ../pr-babysit/scripts/pr_watch.py wait <PR>` as [**pr-babysit**](../pr-babysit/SKILL.md)'s Watching section runs it. A slow timer, such as every 30 minutes, is the backup for events no watch sees. Done when the round that waited holds the event's result.

5. **Blockers.** A flaky test or broken tooling that blocks the goal is a round of its own, counted against the limits like any other: fix it with [bug-fix.md](recipes/bug-fix.md) on its own branch, with its own PR when the run opens PRs. Then rerun the check it blocked. Done when the fix sits on its own branch and the blocked check runs again.

6. **Exit condition.** The exit condition stays as written at step 1. A plateau, rounds that stop moving the check, calls for another approach in the next round, recorded as a pivot, the way logbook's step 2 says. Done when every round's `run` checks the exit condition from the first entry.

7. **Limit hit, or all waiting.** When a limit is reached or everything left waits on the user, stop at a safe point with [**handoff**](../handoff/SKILL.md)'s Pause on every branch with unfinished work, then go to step 8. A later "carry on" rebuilds the state with handoff's Resume on those branches, reading the logbook and the tracker's issues as part of the trail. Work the trail shows finished stays finished, and the run picks up at step 2. Done when every unfinished branch ends in a `wip:` commit the logbook cites.

8. **End.** Run logbook's step 3 with a fresh verifier and its step 4, Present. Then load [**status**](../status/SKILL.md) and run its steps with the run's branches and PRs as its whole scope; its report is the run's end report. The reply opens with Present's block, `show`'s output verbatim and the anchor, and the status report follows it. Done when the verifier has replied and the reply holds both, in that order.
