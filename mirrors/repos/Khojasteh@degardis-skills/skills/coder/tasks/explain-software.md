---
title: Explain how software works
cues:
- how existing software works should be explained
goal: The requester receives an evidence-grounded explanation at the requested scope and depth, with material uncertainty explicit and the inspected boundary named wherever it limits the answer, while project source, documentation, and operational state remain unchanged.
knowledge:
- authorized-software-surface
- report-task-limits
- project-grounding
guides:
- workspace-integrity
- documentation-evidence
- human-api-documentation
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
---

Establish the reader's question and the smallest software surface that can answer it. Distinguish what the implementation directly establishes from requirements, historical intent, or an inference about why it was designed that way, and establish each claim the reader will rely on under [[guide:documentation-evidence]].

Cover, as far as the question needs them, what enters, which component owns each material step, how control or data moves, what state or boundary changes, what leaves, and the failure or alternate paths that bear on the requested behavior. Use examples only to illuminate a rule already established by the project. Do not turn a request about one path into a codebase assessment or offer unrequested redesign recommendations.

When the explanation depends on a version-sensitive tool or generated relationship, establish that dependency from project evidence, or from a narrow observation, which the request authorizes, before presenting it as fact.
