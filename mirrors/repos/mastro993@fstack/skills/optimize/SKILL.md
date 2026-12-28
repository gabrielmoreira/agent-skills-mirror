---
name: optimize
description: Bring one number, such as a function's speed, a page's load time, or a bundle's size, to its target without changing behavior.
disable-model-invocation: true
compatibility: Needs git and a way to run the code being measured. Uses the measure, diagnose, implement, and ship skills from the same plugin.
---

# Optimize

**Goal:** the number at its target, moved past the noise, with the behavior unchanged.

fstack skills live at `../<name>/SKILL.md` from this file. A calling skill's rules win over these.

1. Settle the number, the workload, and the target. With no target, stop when an attempt no longer moves the number past the noise. For wins anywhere in the codebase, propose **perf-hunter** instead.
2. Take the baseline with **measure**, before any change to the code.
3. Pin what takes the time or space to `file:line` with a profile, and **diagnose** when the profile doesn't explain it.
4. Make one attempt at a time with **implement**, up to its commit, removing work before speeding it up. Keep it when measure shows the number better and the tests pass; otherwise `git revert` it. For more than a few attempts, follow measure's Climbs section.
5. Stop at the target. Measure the final commit against the baseline.
6. Open the pull request with **ship** when the user asked for one. Otherwise stop at the branch and offer it.

**Reply:** baseline, final number, and percent change, with runs and spread; what caused it at `file:line`; and the attempts kept and reverted.
