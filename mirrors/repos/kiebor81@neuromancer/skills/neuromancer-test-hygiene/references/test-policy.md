# Project test policy

Use this as a starting point for gaps in the project's existing engineering guidance. Keep only applicable decisions; a separate document is optional. Link the policy from the existing contract or guidance index when useful. Record its scope, owner, current status, and any approval the project requires. Observed practice and proposed changes remain distinguishable.

## Evidence proportional to the change

- Map changed behavior and material risks to evidence. Reuse checks that already establish the needed claim. A change can need no new automated test when existing checks or proportionate review evidence suffice under project rules; record the rationale when it is not apparent.
- Prefer the smallest reliable check that exercises the obligation. Use integration or end-to-end checks for protection that depends on real boundaries or environments. Avoid fixed test ratios and adding the same scenario at every level without a distinct reason.
- For defects, use a focused reproducer or equivalent evidence and relevant regression checks. For refactors, establish preservation evidence at supported seams where needed. Characterization does not automatically make accidental behavior a requirement; route disputed behavior to the specification decision.
- Preserve project SDD/TDD practices and mandatory checks. Use the project's supported configurations, fixtures, and native tools. Add coverage targets or runtime budgets only when the project has a justified decision for them.

## Maintaining the suite

| Decision | Project rule or starting guidance |
| --- | --- |
| New tests | Protect a requirement, invariant, credible failure mode, or useful regression; keep setup, assertions, and failure output understandable. Avoid tests that merely mirror the implementation or repeat existing evidence. |
| Consolidation | Preserve distinct cases, important assertions, supported configurations, and diagnostic clarity. Share setup or parameterize where that reduces maintenance without hiding the cases. |
| Moving or replacing | Identify the protection retained at the new level and the boundary checks that must remain. Verify the replacement is collected and exercised by the intended workflow. |
| Retirement | Name the surviving protection or the decision that retires the obligation. Consider backward compatibility, migrations, consumers, and historical regressions. Age, low recent failure rates, shared coverage, and passing remaining tests alone do not justify deletion. |
| Quarantine | Diagnose the failure, record owner and repair work, set an expiry or review date, keep risk visible, and follow the existing gate and exception rules. Revisit at that date or earlier when the affected behavior changes. |
| Required controls | Changes to mandatory checks, thresholds, supported behavior, or governance follow existing decision authority. Ordinary authorized test maintenance does not create a new approval requirement. |

## Verification and upkeep

Record the native commands and CI jobs that select relevant checks, supported configurations, and any existing required coverage or runtime limits. During maintenance, check collection as well as passing results. Link comparable before/after evidence and explain residual gaps for material reductions.

Review affected policy when supported behavior changes or recurring failures, flakiness, or bloat reveal a weakness. Use existing review or maintenance cadences where present; do not require a new recurring audit for every project. Keep one authoritative policy across agent hosts.
