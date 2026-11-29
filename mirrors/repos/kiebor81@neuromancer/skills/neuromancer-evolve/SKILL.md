---
name: neuromancer-evolve
description: Investigate recurring architectural violations or agent failure patterns and improve architecture, conventions and enforcement without accumulating redundant rules.
---
# neuromancer-evolve

Read `references/doctrine.md` in this skill before acting. Respect existing repository instructions and approvals. Do not impose an architectural style or replace the existing harness. Never weaken a governing check to pass it. Distinguish verified, review-only and unverified claims.

## Procedure
Reproduce or substantiate the failure, identify the enabling conditions, and link any applicable invariant. Consider whether native structure, supported APIs, scaffolding, or a focused check would remove the unsafe path. Prefer eliminating a class of failure over adding prose or hyper-specific tests. Use `neuromancer-design` for material changes and `neuromancer-enforce` for approved controls. Record lessons in existing project governance.

Use `neuromancer-code-hygiene` when recurring failures point to coupling, unclear responsibilities, duplicated behavior, or weak test seams. Link findings and proposed refactor slices to the relevant work record and evidence of the recurring failure.

Use `neuromancer-test-hygiene` when recurring failures or change friction point to redundant tests, brittle assertions, persistent skips, flakiness, or suite bloat. Trace why the tests accumulate or decay and propose improvements to the existing test policy, fixtures, or CI selection. Preserve required protection and existing gate authority; avoid adding another narrow test or rule when removing the root cause is more effective.

Choose fixtures against the current approved invariants. For a rule that still applies, show that the old failure is rejected and the supported path passes. When an approved decision replaces a rule, update the fixtures for permitted and prohibited behavior under the replacement. For a transfer of write ownership, show that the new owner's write passes and the former owner's write fails. Retire superseded fixtures or controls with the approval reference and verification evidence.

When an audit finding or an approved change to a control or interface affects work already in progress, give `neuromancer-deliver` or `neuromancer-plan` the affected scopes and evidence that needs revalidation.

For recurring documentation drift, use `neuromancer-document` to trace which sources or ownership handoffs fall out of sync. Prefer maintaining one authoritative source and add supported validation through `neuromancer-enforce` under the existing approval process.

For AI drift, incidents, repeated overrides, or material policy or configuration changes, trace the affected requirements, controls, and evidence. Use `neuromancer-assure-ai` to re-evaluate affected behavior. Use `neuromancer-define-agency` when delegated authority changes, and apply `neuromancer-design-ai-controls` and Design to affected controls under the existing approval process.

## Completion
Report changed artifacts, executed evidence, unresolved constraints and any approval required. Use relevant bundled templates under `references/` when existing project formats do not suffice.
