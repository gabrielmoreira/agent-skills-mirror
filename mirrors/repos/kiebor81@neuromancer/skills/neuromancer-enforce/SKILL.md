---
name: neuromancer-enforce
description: Create or strengthen architectural fitness functions, native build constraints, lint rules and mandatory CI gates; verify enforcement with deliberate violations.
---
# neuromancer-enforce

Read `references/doctrine.md` in this skill before acting. Respect existing repository instructions and approvals. Do not impose an architectural style or replace the existing harness. Never weaken a governing check to pass it. Distinguish verified, review-only and unverified claims.

## Procedure
Start with the approved rule, its exact scope, and the decision or contract that authorizes it. Translate the relevant constraint of a pattern into observable behavior, dependencies, or ownership. Treat other properties associated with the pattern as proposals unless the governing record approves them. Carry forward any authorized legacy baseline at its exact scope and verify that new violations are rejected.

When remediation fixes an authorized legacy violation, retire its matching allowance in the same change. Compare baseline edits with the prior authorized entries. Verify the fixed state passes and that reintroducing the violation fails. Route proposals to add or expand an allowance through `neuromancer-exception`.

For each approved invariant choose the strongest proportionate mechanism: construction/type/visibility constraints, build or static analysis, runtime or integration tests, then review only. Reuse native tooling before custom scripts. Define the exact prohibited pattern, supported path and scope. Implement checks with actionable errors. Demonstrate compliant acceptance and deliberate violating rejection using isolated fixtures or temporary changes reverted afterward. Integrate the check with existing mandatory validation; verify nonzero failure propagates. Avoid redundant tests and brittle heuristics. Document detection limits and review-only cases. CI protection requires independent configuration; never claim a local check is a protected gate. Use the fitness template for evidence.

Before running the violating fixture, identify the expected invariant ID, check, or diagnostic for the approved rule. Verify through the repository's native validation entry point that the check reached the fixture, produced the expected rejection, and propagated that failure. Record the actual evidence for each part. An unrelated error leaves the intended check unverified.

Where protected CI is required, record the protected target, required check identity, workflow or job that reports it, and any outstanding host configuration. Hand these to `neuromancer-review` to verify active host policy and the matching run. When an automated check consumes exception data, verify that expired and overdue exceptions can no longer suppress the affected violation.

For approved documentation rules, reuse native checks for supported rendering, links, tracked generated outputs, and model validation that matches the project's ArchiMate version. Use `neuromancer-document` to identify what each check covers. Have reviewers verify implementation agreement and any model semantics beyond the automated checks.

For approved AI control rules, use the enforcement point from `neuromancer-design-ai-controls` to verify the actual data access or action boundary. Use isolated fixtures to show that permitted cases pass and prohibited cases produce no effect on the affected entry points. Verify human approval or escalation where the rule calls for it, including how a revoked grant or mismatched approval is handled. Link repeatable check evidence to the related scenarios in `neuromancer-assure-ai`.

## Completion
Report changed artifacts, executed evidence, unresolved constraints and any approval required. Use relevant bundled templates under `references/` when existing project formats do not suffice.
