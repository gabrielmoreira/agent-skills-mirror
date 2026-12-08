# Improve performance

**You own the number and the keep-or-revert call.** Every number comes from [**measure**](../../measure/SKILL.md) and carries its run count, spread, and limiter ([explain-the-number.md](../references/explain-the-number.md)). A change stays only when the number moves past the noise floor and the regression tests stay green. Correctness and simplicity outrank the number.

Take the **one-off fix** for a slow path with a target. Take the **sustained climb** when the user asks for one, or when the one-off ladder runs out short of the target.

## One-off fix

1. **Baseline** with **measure** on the real product, its claim sentence naming the target. Done when measure reports the baseline with its spread and limiter.

2. **Cause** with [**diagnose**](../../diagnose/SKILL.md), through its slow-or-leaking-process path, handing it the baseline. Done when the hot path or the leaking reference chain is pinned to `file:line` with runtime evidence.

3. **Fix, cheapest first.** Walk the ladder in order, trying each rung that fits the cause: don't do it, don't do it again, do it less, do it later, do it when the user isn't looking, do it concurrently, do it cheaper. Build each with [**implement**](../../implement/SKILL.md), handed the cause and the target, then measure it against the baseline. Keep a rung's change when it moves the number past the noise floor, and revert it otherwise. Done when a fix meets the target by measure's verdict, or every fitting rung has its number and the target is still out of reach.

## Sustained climb

1. **Workload.** Pick one that reproduces the complaint. Done when it shows the slow case the user reported.

2. **Goal.** Write down one metric, which direction is better, and a stop condition that pairs the target with a minimum number of attempts, so one lucky early win can't end the climb. Done when all three are written down; they stay as set for the whole climb.

3. **Measurement script.** Build and vet it with **measure**, then freeze it as measure's Climbs step 1 (Freeze) says. Done when Freeze's own criterion holds.

4. **Logbook.** Open one with [**logbook**](../../logbook/SKILL.md), its first entry the workload, metric, direction, and stop condition. Done when that entry is in.

5. **Climb.** Make each attempt one change as one commit, and judge it with measure's Climbs steps 2 and 3 (Attempt, Fresh verdict), running the frozen script through the logbook's `run`. Keep an attempt whose verdict is faster, and revert any other with `git revert`, so every commit the logbook cites stays reachable. Log every attempt, kept or reverted, with the record Attempt hands back. On a plateau, switch to a different kind of change or combine near misses. Done when the stop condition holds.

6. **Review** the kept diff: start a fresh subagent, as the `judge` role in [roles.md](../roles.md), that follows [**code-review**](../../code-review/SKILL.md) on the branch against its base, hand its findings to [**receiving-code-review**](../../receiving-code-review/SKILL.md) and each fix it accepts to **implement**, then check the behavior on the real app with [**verify**](../../verify/SKILL.md). Last, ask measure for the fresh verdict on the whole kept diff, as its Climbs step 3 says. Done when every finding is fixed, declined with a reason, or listed as a follow-up, verify's verdict is verified, and that verdict puts the number at or past the target.

## Both modes, then

1. **Clean up.** Run [**comment-sweep**](../../comment-sweep/SKILL.md), then [**deslop**](../../deslop/SKILL.md), on the branch. Both leave their edits uncommitted; commit them once the tests and the measurement still pass. Done when the tree is clean and the number still meets the target.

2. **Pull request.** When the task asks for one, open it with [**pr-open**](../../pr-open/SKILL.md), carrying measure's one number and a link to its details file; otherwise the work ends at the branch. Done when the PR link is in hand, or the branch is the hand-off.

**Reply:** the baseline, the final number, the percent change, the attempts kept and reverted (for a climb, the logbook's digest), and the next idea worth trying.
