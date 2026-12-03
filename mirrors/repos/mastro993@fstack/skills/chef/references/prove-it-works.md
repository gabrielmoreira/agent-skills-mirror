# Prove it works

Check the real artifact, not a proxy, and work in small units that each end in a check you run before starting the next.

- Check the real thing: run the feature, read the actual value, inspect the diff. File times, self-reports, cached output, and "it compiles" are proxies. When a check fails, suspect how you observed before you suspect the system.
- Script the check when you can: a deterministic script that reruns the comparison beats a one-time look. Keep its output where the user can see it.
- Break the work into units that each end in a state you can check: known-good state, one change, run the check, then the next unit. Run the per-unit check even when a tool makes the edits.
- Order commits and PRs so the sequence proves itself: the failing test before the fix, the subtraction before the reshape, the baseline before the treatment. Each commit stands on its own.
- The same holds for work that isn't code: render the doc, load the config, run the skill on a real task.

**Test:** each claim of "done" in the reply points to a check that ran on the real artifact, and each commit passes the checks on its own.
