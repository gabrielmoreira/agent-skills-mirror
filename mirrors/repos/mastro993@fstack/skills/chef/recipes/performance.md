# Improve performance

**Goal:** a number that moved past the noise, with the behavior unchanged.

1. Take a baseline with [**measure**](../../measure/SKILL.md).
2. Pin the cause to `file:line` with a profile, through [**diagnose**](../../diagnose/SKILL.md).
3. Build one attempt at a time with [**implement**](../../implement/SKILL.md), removing work before speeding it up. Keep it when measure says faster and the tests pass; else `git revert`.
4. Stop at the target. A long climb follows measure's Climbs section.

**Reply:** baseline, final number, percent change, runs and spread, and the attempts kept and reverted.
