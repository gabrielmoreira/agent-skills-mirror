# Run unattended

**Goal:** the user's done-check passing, with nobody there to ask.

1. Before the user leaves, agree the done-check, the limits (time, budget, allowed actions), and whether it ends in a pull request.
2. Work in rounds: the smallest useful change, then the done-check. Keep what moves it forward, `git revert` the rest.
3. Never make the check easier. Stuck means another approach.
4. Fix what gets in the way on its own branch, and log each round and decision with [**logbook**](../../logbook/SKILL.md).
5. Stop when the check passes, a limit is reached, or everything left waits on the user. Unfinished work is left with [**handoff**](../../handoff/SKILL.md).

**Reply:** the done-check's last output, what landed, what was reverted, the decisions made, and what waits on the user.
