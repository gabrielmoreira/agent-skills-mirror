# Improve performance

Ends with a number that moved past the noise and the behavior unchanged. Correctness and simplicity outrank the number.

- **Every number comes from [measure](../../measure/SKILL.md)**, with its run count, spread, and limiter, starting with a baseline on the real product.
- **Cause before change.** Pin the hot path or the leak to `file:line` with a profile, through [**diagnose**](../../diagnose/SKILL.md).
- **Prefer removing work to speeding it up.** Build each attempt with [**implement**](../../implement/SKILL.md), measure it, and keep it only when measure's verdict is faster and the tests stay green.
- **A sustained climb**, when the user asks for one or single fixes fall short of the target, runs on one metric with a direction and a stop condition fixed at the start: the target plus a minimum number of attempts, so one lucky win can't end it. Freeze the script and judge attempts as measure's Climbs section says. Each attempt is one commit, dropped with `git revert` so its record stays, and logged with [**logbook**](../../logbook/SKILL.md). The kept diff gets one review at the end, in place of one per attempt.

**Reply:** the baseline, the final number, the percent change, the attempts kept and reverted, and the next idea worth trying.
