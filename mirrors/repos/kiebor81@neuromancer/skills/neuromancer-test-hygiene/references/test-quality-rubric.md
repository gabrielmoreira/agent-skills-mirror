# Test-quality rubric

Assess the protection and maintenance consequences in the requested scope. A smell suggests investigation; support a finding with tests, requirements, configuration, execution evidence, or relevant history. Record confidence separately from severity. Unknown purpose is an evidence gap, not evidence that a test has no purpose.

| Concern | Questions and evidence |
| --- | --- |
| Useful protection | What observable outcome or credible fault would this test detect? Are its assertions meaningful? Could it pass without exercising the intended behavior? Does a test double or copied implementation logic determine the expected result? |
| Redundancy and excess | Do similar cases protect the same obligation under equivalent conditions? Do repeated permutations cover distinct classes of input or the same behavior? Does duplication across levels add boundary, wiring, or deployment protection? |
| Brittleness | Does an internal refactor break the test while the supported behavior remains correct? Are call-order assertions, private details, mocks, snapshots, or shared fixtures obscuring the actual contract? Interaction assertions can be necessary for protocols, security, and external effects. |
| Rot and reachability | Is the behavior still supported in any version, migration, platform, or configuration? Is the case collected and selected by CI? Do skipped tests, obsolete fixtures, or unused helpers retain a current purpose? |
| Reliability and isolation | Are outcomes affected by clocks, ordering, shared state, randomness, networks, or resource cleanup? Can a failure be reproduced and diagnosed? A flaky test may expose a production race rather than a test defect. |
| Cost and diagnosis | What runtime and maintenance cost is observed? Do giant fixtures, excessive abstraction, broad end-to-end checks, or repeated setup make failures expensive to understand? Would parameterization or smaller fixtures preserve readable cases and useful failure messages? |

## Dispositions

| Proposal | Evidence to carry into implementation |
| --- | --- |
| Keep | Distinct protection or an unresolved question that prevents a justified reduction. Old regression tests can remain valuable even when the defect has not returned. |
| Clarify | The intended outcome and how clearer names, fixtures, or assertions make it easier to understand without weakening checks. |
| Consolidate | A mapping of original scenarios and important assertions to named surviving cases, including failures, boundaries, and supported configurations. Parameterize only where the shared structure remains understandable. |
| Move | The cheaper or more suitable level and its equivalent protection. Preserve checks that verify real boundaries, wiring, or environment-specific behavior at the level where they can detect those faults. |
| Replace | Why the current check is misleading, brittle, or costly and how the replacement detects the required failures. Establish replacement evidence before removing the old protection where practical. |
| Quarantine | Evidence for the failure, accountable owner, repair work, expiry or review date, residual risk, and the project rule permitting quarantine. Required gates remain in force unless the applicable process authorizes a change. |
| Retire | Protection is preserved by identified checks under applicable conditions, or a governing decision has removed the obligation. Check consumers of shared fixtures and helpers before removing them. |

## Evidence for reductions

Compare the relevant original and candidate checks on comparable code and configuration. Separate pre-existing failures from changes in the test suite. Check test discovery and CI selection after renames, parameterization, or moves: a successful command that selected no relevant cases is insufficient.

Inspect the conditions and assertions behind overlap. A success-path integration test does not replace a unit test's error case. Two tests covering the same lines can check different outputs, permissions, or states. Conversely, separate test functions are unnecessary when clearly named parameterized cases preserve the distinct obligations.

Use an isolated fault injection, known reproducer, or targeted mutation check when material risk warrants checking fault detection. Line or branch coverage and a green suite alone do not prove equivalence. Report limits instead of claiming all faults remain detectable.

Do not optimize toward a universal test count, coverage percentage, test-level ratio, or reduction target. Report observed improvement such as faster relevant runs, fewer maintenance sites, clearer failures, or removal of checks for retired behavior, alongside the protection retained.
