# Prove it works

Check the real artifact, not a proxy, and work in small units that each end in a check you run before starting the next.

- Check the real thing: run the feature, read the actual value, inspect the diff. File times, self-reports, cached output, and "it compiles" are proxies. When a check fails, suspect how you observed before you suspect the system.
- A check that passes only on a rerun is a finding, not a pass: report the flaky check with both outputs, and find what makes it vary before you count it.
- Before calling a library or tool API this codebase doesn't already use, read its signature in the installed version's source, types, or docs. An API you remember is a guess until then.
- Run every check you can run yourself. Hand the user only a check that needs something you can't reach, and say what it needs.
- Script the check when you can: a deterministic script that reruns the comparison beats a one-time look. Keep its output where the user can see it.
- Break the work into units that each end in a state you can check: known-good state, one change, run the check, then the next unit. Run the per-unit check even when a tool makes the edits.
- Order commits and PRs so the sequence proves itself: the failing test before the fix, the subtraction before the reshape, the baseline before the treatment. Each commit stands on its own and does one thing: a move or rename that keeps behavior goes in a different commit from the change that alters it, so a reviewer checks one for equivalence and the other for intent.
- The same holds for work that isn't code: render the doc, load the config, run the skill on a real task.

**Test:** each claim of "done" in the reply points to a check that ran on the real artifact, each commit passes the checks on its own, and no commit mixes a behavior-preserving move with a behavior change.
