---
title: Withdraw a software feature or construct
cues:
- an existing software capability or construct should stop being available or supported, with nothing taking its place
goal: The requested capability or construct is withdrawn to the authorized degree, every affected surviving contract is reconciled, obsolete owned material is removed or deliberately retained for a stated compatibility reason, and current evidence establishes the resulting supported surface.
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
- work-slicing
- code-style
- identifier-naming
- test-design
- test-failures
- existing-test-maintenance
- documentation-work
- source-comments
- documentation-evidence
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
- task: implement-change
  applicability:
  - When surviving consumers need new or changed behavior beyond the withdrawal's migration path, the requester authorized that change, and it is not yet made
---

Do not treat removal as ordinary implementation with negative code: the work must establish what stops being supported, what must continue to work, and whether compatibility requires deprecation, migration, a transitional shim, or immediate absence.

Before editing, establish the withdrawal target, the authorized degree of removal, and the point after which use must fail or disappear if such a point exists. The surviving contract, its consumers, any compatibility or migration promise, whether the behavior was published, and which kinds of consumer can rely on it are established under [[guide:removal-and-compatibility]]. Search by behavior and public names over the mechanisms that bind consumers without a textual reference, so indirect ownership is not mistaken for dead code.

Choose the smallest coherent withdrawal that satisfies that boundary. Remove obsolete owners rather than leaving inert copies; a deprecated entry point, migration path, compatibility adapter, or tombstone that stays is coexistence under [[guide:temporary-coexistence]]. Reconcile consumers in dependency order; do not silently convert a removal request into replacement functionality or unrelated cleanup.

Derive completion evidence from the resulting contract; whether absence itself earns a maintained test, and which existing tests are removed, revised, or retained, follow [[guide:existing-test-maintenance]].

After focused evidence passes, reconcile the maintained surfaces whose truth changed, including those resting on a premise the withdrawal retired, then review the final diff for accidental replacement behavior, orphaned compatibility code, stale mentions, and unrelated deletion, and hold the withdrawal to every rule that governs a finished change. Report what is no longer supported, what remains compatible, any premise the withdrawal retired and how what rested on it was reconciled, any migration the reader must perform, and the evidence establishing both the withdrawal and the surviving surface.
