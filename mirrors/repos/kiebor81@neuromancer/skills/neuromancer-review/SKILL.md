---
name: neuromancer-review
description: Review a change, refactor, release or architecture closure for conformance, drift and evidence; identify blocked or unverified invariants.
---
# neuromancer-review

Read `references/doctrine.md` in this skill before acting. Respect existing repository instructions and approvals. Do not impose an architectural style or replace the existing harness. Never weaken a governing check to pass it. Distinguish verified, review-only and unverified claims.

## Procedure
Use [the shared verification guidance](references/verification.md) to select applicable gates, verify candidate evidence, and scope any checks. Use the project's closure authority and independent review requirements.

Compare the actual diff and repository state to the approved contract and any applicable specification. Confirm any required approval covers the relevant scope and proposal revision. Inspect dependency direction, private access, mutation ownership, feature isolation, duplicated behavior, and changes to checks or governance artifacts. Run relevant native checks and inspect their results. Report findings with location, evidence, severity, supported remediation, and the invariant ID where applicable. Distinguish passed, failed, review-only, and unverified. Do not approve your own material exception.

Verify baseline edits against the prior authorized entries. Confirm that fixed allowances were removed and that reintroducing the same violation fails. Check that any exception relied on for closure still has applicable independent approval, remains within scope, and has met its expiry and review-by terms.

For material architecture changes, apply the audit guidance in `neuromancer-document` to the affected views and design collateral. Check rendering, applicable ArchiMate semantics, and agreement with the approved decision and current implementation. Missing or stale required documentation blocks closure unless a current exception explicitly waives that requirement for the reviewed scope. A scheduled follow-up leaves the closure requirement in force.

When a specification or task plan applies, trace the in-scope criteria to the current implementation and fresh verification results. Identify uncovered criteria, blocked dependencies, and scope mismatches. Missing evidence for a mandatory gate blocks closure. Route diagnosed or unresolved failures to their owning task or use `neuromancer-debug` to establish ownership.

For a material refactor, verify current evidence for behavior preservation at the affected entry points. Use applicable maintainability findings where available. Use `neuromancer-code-hygiene` for a targeted reassessment when a baseline or a material maintainability concern warrants it. Record remaining findings and apply the project's closure criteria to the reviewed scope.

Apply the project's test policy to the affected tests. Check that additions provide distinct useful protection and that reductions map the original scenarios and important assertions to surviving checks under the required configurations, or cite the decision retiring the obligation. Check collection and CI selection after moves or consolidation. Shared coverage or a green reduced suite alone does not establish equivalence. Use `neuromancer-test-hygiene` for a targeted reassessment when material suite concerns or an existing baseline warrant it. Check quarantine ownership, repair work, review date or expiry, and authority where applicable. Do not impose a separate test-retirement approval beyond the project's rules.

Where protected CI is required, use the verification guidance to check active host policy and the matching run. A skipped, missing, or unverifiable required run blocks closure.

For affected AI scopes, use `neuromancer-assure-ai` to verify the governing thresholds, applicable approvals, and match between evaluated, intended, and relevant observed configuration. Check external permissions and policies where they affect the evidence. Verify authority, data and action controls, and required pilot or production readiness. Record gaps in the existing disposition. Missing, failed, or stale required evidence blocks closure for the affected scope.

## Completion
For a closure review, save the pass, fail, or blocked disposition, reviewed revision or diff, evidence links, and outstanding blockers in the existing durable feature or review record. Use the bundled review template when the project lacks a format. If a separate review record is needed, identify the feature or task and link it from the work item when one exists. A report-only review returns these findings in the report. Close only the scope whose review evidence and applicable gates support closure. Report changed artifacts, executed evidence, unresolved constraints, and approvals still needed.
