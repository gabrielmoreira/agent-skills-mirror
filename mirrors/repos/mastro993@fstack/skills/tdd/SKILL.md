---
name: tdd
description: Change behavior test-first, in small red, green, refactor steps.
disable-model-invocation: true
compatibility: Needs the project's test runner.
---

# Test-driven development

**Goal:** the new behavior working and everything else still working, each behavior proven by a check seen failing first.

1. **Baseline.** Run the fast and full suites once, or take the caller's result, and note what is already red. Learn where tests live and how they are written.
2. **List** the behaviors a caller would notice, each with its check: zero, one, and many; both sides of every boundary; invalid input and failing collaborators; simple ones first. Add existing behaviors that must stay and have no test. For a bug, start with the check that would have caught it.
   - The check is a test when a cheap local one exists. When a test would mostly check mocks, copy the code, or need infrastructure the suite doesn't run, use a script or command from the project's own tools.
   - Code with no tests: [references/legacy-code.md](references/legacy-code.md) first. A feature across layers, or a UI: [references/outside-in.md](references/outside-in.md).
   - Ask about open behaviors in one round. With no one there, take your recommendation and report it.
3. **Red.** Write one check, named after the behavior, with the expected value worked out by hand from the requirement. Run it and see it fail on its assertion, not on an import or typo. One that passes at once is dropped if already covered, else kept after you break the code to see it fail.
4. **Green.** Make the smallest change that passes, and run the fast suite. New cases go on the list. After a couple of failed tries, go back to the last green and take a smaller step ([references/getting-to-green.md](references/getting-to-green.md)).
5. **Refactor**, on green only, tests included, running the suite after each step.
6. Repeat from 3 until the list is empty, then run the full suite.

Never loosen, skip, or delete a check to get green, or copy the code's output into an expected value. An expected value changes only when the requirement does.

A test goes through the public interface, checks one behavior, and is deterministic: set the clock, randomness, and network, never `sleep`. Fake only the boundaries. When one needs a double or feels wrong, read [references/test-design.md](references/test-design.md).

Commit when the caller or user says so. Keep refactors and behavior changes in separate commits, and a fix's failing test in its own commit first, unless a hook refuses it.

**Reply:** the behaviors covered; for each new check, the failing line before and the passing run after; the tests changed or dropped and why; what is unchecked, assumed, or deferred; and what you found and left: failures that were already there, tests that wait on the real clock, code and docs that disagree.
