---
title: Implement a software change
cues:
- an existing software project should be changed
goal: The authorized software change is present in the requested surface, its affected contracts and state are reconciled, and proportionate current-run evidence verifies the requested outcome, or the result is reported at the exact incomplete state with no unsupported completion claim.
knowledge:
- authorized-software-surface
- allowances
- project-grounding
- change-baseline
- change-acceptance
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
- code-style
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
- change-descriptions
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
- task: withdraw-software
  applicability:
  - When the change requires retiring an existing capability beyond removing what the change made stale, the requester authorized that withdrawal, and it is not yet carried out
---

This task owns a requested change to an existing software project, whether or not its finished state changes behavior. Diagnosis, design, implementation, verification, test maintenance, documentation, migration, and reconciliation are stages only when they serve that outcome.

Before editing, establish the observable outcome, acceptance evidence, authorized write surface, adopted tools, current behavior, existing workspace changes, and every affected public, persisted, security, or operational boundary, working out the acceptance criteria under [[guide:change-contract]] when it applies. Diagnose a reported defect to a demonstrated cause under [[guide:failure-investigation]], and plan its correction under [[guide:defect-repair]]. When the request leaves this work to find the defects it fixes, admit each candidate under [[principle:finding-evidence]] before editing for it, and change nothing for a candidate that fails it. For an addition, migration, or restructuring, establish the consumers and behavior that must remain, and follow what the change alters to everything resting on it under [[guide:change-scope]] when it applies.

Settle every material design choice before editing, under [[guide:design-integrity]] and [[guide:design-selection]] when they apply. Then make the change in the project's own style under [[guide:code-style]], naming what it introduces under [[guide:identifier-naming]], and slicing the work under [[guide:work-slicing]] when it applies.

Verify each unit, and then the combined change, against its acceptance criteria. When they apply, follow [[guide:test-design]] for the tests this work touches, and classify a test result under [[guide:test-failures]] before anything changes in response to it. Bring documents and comments the change made untrue back into line under [[guide:documentation-work]] and [[guide:source-comments]]. After those checks pass, and before reporting the change complete, hold the combined change to every rule that governs a finished change.

Report the behavior or project state now delivered, any premises the change retired and how the material resting on each was reconciled, the decisive verification, and any action the reader must take. Put blockers, compatibility breaks, migrations, security effects, skipped material checks, and residual risks beside the claim they qualify.
