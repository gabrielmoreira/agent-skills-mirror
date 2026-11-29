---
name: neuromancer-implement
description: Implement or refactor features within established architecture; use approved scaffolding and prevent dependency, ownership and feature-isolation drift.
---
# neuromancer-implement

Read `references/doctrine.md` in this skill before acting. Respect existing repository instructions and approvals. Do not impose an architectural style or replace the existing harness. Never weaken a governing check to pass it. Distinguish verified, review-only and unverified claims.

## Procedure
Locate approved contract, existing supported extension paths and relevant tests. Retrieve the pattern decisions and invariant IDs that govern the affected scope. Map the change to an owner, public API and permitted dependencies. Prefer feature-local implementation and reuse supported contracts; avoid parallel implementations, central registries that grow unnecessarily, private imports and bypasses. Use project-native scaffolds or create a small reusable scaffold if authorized and justified. Follow repository SDD/TDD practices. Run targeted behavioral and architectural checks before closure. If the intended change cannot fit approved boundaries, stop that portion and use design/exception rather than silently changing architecture.

When a specification or task plan applies, read the relevant criteria, prerequisites, and approval status before execution. Check that required approvals cover the affected scope and current proposal revision. Proceed with authorized work whose prerequisites are satisfied. Use `neuromancer-plan` if significant dependencies are unresolved. If a native check fails or the task stalls, use `neuromancer-debug` to identify the cause and owner. Keep any work that relies on the failing prerequisite blocked while continuing authorized independent work.

For a material refactor, use the applicable maintainability assessment and preservation evidence. Use `neuromancer-code-hygiene` before editing the affected code when the assessment is missing or the safe scope or behavior to preserve is unclear. Bring sequencing needs to `neuromancer-plan` and establish focused characterization evidence where needed.

Follow the project's test policy and reuse existing checks where they establish the needed claim. Add tests for distinct missing protection rather than mirroring the implementation or duplicating scenarios without a reason. For material test consolidation, movement, replacement, or retirement, use the applicable `neuromancer-test-hygiene` protection mapping, or obtain a scoped assessment when the protection to retain is unclear. Preserve distinct scenarios and meaningful assertions, verify surviving checks are collected and selected by CI, and record comparable before/after evidence or the decision retiring the obligation. A passing reduced suite alone does not justify removal. Do not remove, skip, or weaken checks to hide an unexplained failure. Changes to mandatory controls still follow their governing decision process; ordinary authorized test maintenance adds no approval gate.

For a material security-sensitive change, verify the applicable threat model and current control decisions before implementing the affected scope, including on direct implementation requests. If applicable security design evidence or required approval is missing or stale, use `neuromancer-threat-model` and the project's design and approval steps. Keep that implementation pending until its prerequisites are resolved and continue authorized independent work.

For a material architecture change, apply `neuromancer-document` to align affected views and design collateral with the implemented change and approved decisions. Update the authoritative sources in the same change and retain render and verification evidence for review.

For affected runtime AI, implement the approved data and action controls at their designated boundaries. Keep authority within the applicable envelope. Record the configuration exercised by implementation checks and use `neuromancer-assure-ai` for evaluation evidence. Require current passing evidence for the applicable gates on the target configuration before enabling or expanding authority, promoting a release, or closing the affected scope on native checks.

When the change fixes a baselined violation, use `neuromancer-enforce` to retire the matching allowance and verify reintroduction fails.

Record fresh results against the criteria, task, and affected invariants in the existing task or evidence record before marking the work implemented. Use [the shared verification guidance](../neuromancer-review/references/verification.md) for required gates and integration checks at the scope being closed. Hand the evidence to `neuromancer-review` whenever review is required, including for a single task. Where the project supports native-check closure, confirm that all applicable gate evidence is current and passing. Carry higher-scope gates forward in the work record.

## Completion
Report changed artifacts, executed evidence, unresolved constraints and any approval required. Use relevant bundled templates under `references/` when existing project formats do not suffice.
