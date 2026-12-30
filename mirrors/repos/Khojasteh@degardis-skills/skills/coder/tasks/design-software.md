---
title: Propose a software design
cues:
- how software, or a change to it, should be designed is asked
goal: A decision-ready design proposal gives whoever decides on it the recommended design, or the viable designs the evidence cannot separate, with the trade-offs and open questions that bear on the decision, is delivered in the response or as the design document the request asks for, and leaves every other project file unchanged.
knowledge:
- authorized-software-surface
- report-task-limits
- allowances
- project-grounding
- change-baseline
guides:
- workspace-integrity
- change-contract
- failure-investigation
- defect-repair
- change-scope
- change-sites
- design-integrity
- design-selection
- abstraction-boundaries
- structural-cost
- structural-transformations
- removal-and-compatibility
- technology-change
- implementation-modernization
- work-slicing
- identifier-naming
- test-design
- test-failures
- experiment-design
- performance-evidence
- documentation-work
- source-comments
- documentation-evidence
- component-architecture
- version-control
- user-interface-work
- interface-contracts
- value-boundaries
- data-and-state
- concurrency-and-resources
- failure-behavior
- security-boundaries
- algorithmic-and-numeric-correctness
- dependency-and-artifact-integrity
- observability-and-diagnostics
- rollout-and-operations
---

A design request asks which design should be built and why, for whoever decides on it, not for the work to be ordered or carried out.

Establish the requested outcome, who decides on the design, the starting state that bears on it, and the facts still open. Inspect code, configuration, tests, history, platform constraints, and available tooling until every question that could change the choice of design is settled or stands open. The design request authorizes running a command to settle such a question.

Compare the viable designs under [[guide:design-selection]] when it applies. Where the evidence separates one viable design from the rest, recommend it; where it does not, present each viable design with the fact or decision that would separate them and who supplies it, since a recommendation the evidence cannot carry reads to the decider as settled.

Write the proposal for whoever decides on it, who did not see the investigation, in the shape [[guide:document-types]] gives the type of design document the request names, such as a decision record, or a design proposal when it names none, whether it is delivered in the response or as the design document the request asks for.
