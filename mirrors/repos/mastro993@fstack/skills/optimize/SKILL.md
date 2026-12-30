---
name: optimize
description: Bring one number, such as a function's speed, a page's load time, or a bundle's size, to its target without changing behavior.
disable-model-invocation: true
compatibility: Needs git and a way to run the code being measured. Uses the measure, diagnose, implement, pr-open, and pr-babysit skills from the same plugin.
---

# Optimize

**Goal:** the number at its target, moved past the noise, with the behavior unchanged.

Before you start, copy every step into your todo tool.

A calling skill's rules win over these.

1. Settle the number, the workload, and the target. With no target, stop when an attempt no longer moves the number past the noise. For wins anywhere in the codebase, propose the **perf-hunter** skill instead.
2. Take the baseline with the **measure** skill, before any change to the code.
3. Pin what takes the time or space to `file:line` with a profile, and the **diagnose** skill when the profile doesn't explain it.
4. Make one attempt at a time with the **implement** skill, up to its commit, removing work before speeding it up. Keep it when measure shows the number better and the tests pass; otherwise `git revert` it. For more than a few attempts, follow measure's Climbs section.
5. Stop at the target. Measure the final commit against the baseline.
6. Open the pull request with the **pr-open** skill, ready for review, when the user asked for one, and follow it with the **pr-babysit** skill. Otherwise stop at the branch and offer it.

**Reply:** baseline, final number, and percent change, with runs and spread; what caused it at `file:line`; and the attempts kept and reverted.
