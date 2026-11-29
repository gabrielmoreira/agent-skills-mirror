# Verification and closure

Define the exact claim and scope. Run the applicable native checks on the current state. Record the command or observation, relevant revision and environment, result, skipped scope, and the requirements or invariants it covers. Use a check result for the behavior and configuration it actually exercised.

Apply this guidance for closure through either native checks or formal review. Read the project's gate and closure rules for the task, feature, or release scope. For each required gate, record the applicable rule, owner, candidate or target, evidence, and any required decision or review. Keep affected closure blocked while required evidence is missing, stale, or failed. Scope a task result to the task and carry unresolved feature or release gates forward in the existing record.

For report-only verification, use authorized read-only evidence and safe isolated checks. Confirm the check's target and effects before execution. Route effectful checks that require additional authority to their accountable operator and report the resulting coverage gap.

Apply the project's test policy and reuse evidence that establishes the claim. For material test reductions, verify the original scenarios and important assertions remain represented by collected and executed checks at suitable levels and configurations, or link the governing decision removing the obligation. Inspect assertion strength and use proportionate failure challenges where warranted. Coverage overlap, fewer tests, or a successful reduced suite alone does not establish preserved protection. Record gaps and keep mandatory gate requirements in force. The [test-quality rubric](../../neuromancer-test-hygiene/references/test-quality-rubric.md) supports a scoped assessment when needed; a full suite audit is not a closure prerequisite for ordinary work.

| Claim | Evidence |
| --- | --- |
| Task implemented | The scoped deliverable exists. The relevant criteria and affected invariants have current evidence. |
| Defect fixed | The original symptom is covered by the reproducer or equivalent evidence, and affected regression checks pass. |
| Build or tests pass | The specified build or test command ran with a successful result. Report any skipped or unexecuted scope. |
| Task, feature, or release closed | Supported entry points work across affected boundaries, requirements and invariants have evidence, and required gates pass. Where review is required, it has a saved passing disposition for the scope and revision. Check relevant shared data, migrations, configuration, runtime dependencies, and approved exceptions. |

For a required protected CI gate, inspect the active host rule for the protected target and verify the required check's workflow or job identity. Link the successful run that the host accepted for that required check on the reviewed revision or its host-linked merge candidate. Verify that the check ran for this change scope. Record a skipped, missing, mismatched, or unverifiable check as blocked where that gate is required.

For required architecture documentation, apply [the documentation checks](../../neuromancer-document/references/maintenance.md) for render, semantics, and agreement with governing decisions and implementation. Verify any applicable exception against its exact scope, approval, and deadlines. For a required automated architecture or security control, use the fitness evidence to verify the intended rule produced the expected rejection through the native entry point. For a review-only control, use the review evidence required by the governing rule.

Use [the release readiness guidance](../../neuromancer-plan/references/release-readiness.md) for applicable release gates and deployed-state evidence. For integrated work, verify on the combined candidate. Preserve evidence from superseded candidates with its original scope.

For integration findings, identify the owning task, upstream dependency, or unresolved owner. Use the repository's disposition or report pass, fail, or blocked with the reason. Mark evidence as review-only or unverified where appropriate. A feature stays blocked when a required check, approval, or dependency is missing, even when individual tasks passed.
