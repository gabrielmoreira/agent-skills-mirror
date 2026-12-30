---
title: Investigate the cause of a software problem
cues:
- the cause of a problem in software, or in a check or operation run on it, is asked
goal: The reported symptom has a supported causal explanation at the first demonstrated divergence, or a bounded account of what remains unknown and the evidence needed next, with no project source changed.
knowledge:
- authorized-software-surface
- report-task-limits
- project-grounding
guides:
- workspace-integrity
- failure-investigation
- structural-transformations
- removal-and-compatibility
- technology-change
- test-failures
- experiment-design
- performance-evidence
- documentation-evidence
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
handoffs:
- task: implement-change
  applicability:
  - When the cause is established, the requester authorized repairing it, the repair is to a project at hand and changes anything beyond its documentation, and it is not yet carried out
- task: document-software
  applicability:
  - When the cause is established, the requester authorized repairing it, the repair changes only project documentation, none of it in code outside any project at hand, and it is not yet carried out
- task: write-standalone-code
  applicability:
  - When the cause is established, the requester authorized repairing it, the repair is to code outside any project at hand, and it is not yet carried out
---

Do not treat a successful workaround as proof of cause.

Define the reproduction first, as [[guide:failure-investigation]] describes it. Start from supplied failures and existing artifacts, then search for the symbols and boundaries they name. Read the implicated path before broadening the search. Run a focused reproduction only when it is safe and can distinguish competing explanations; the request for the cause authorizes one.

Trace the symptom to the first state or decision that departs from the established contract, and report the cause at the layer where that departure occurs.

Report the established cause and its location, or the narrowest supported explanation with its confidence and remaining uncertainty. Name the evidence that ruled out material alternatives, the surface reached, and the next check that would settle any blocking unknown. Proposed repairs remain clearly proposed.
