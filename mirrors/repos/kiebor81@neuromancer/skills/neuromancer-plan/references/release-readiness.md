# Release readiness

Use this guidance for an in-scope release or environment promotion. Reuse the project's release record and gates. Record whether the requested work covers preparation, promotion, or verification of the deployed state.

| Area | Decisions and evidence |
| --- | --- |
| Candidate and target | Identify the artifact revision or digest, target environment and configuration, and which evidence applies to that pair. |
| Promotion authority | Record the accountable operator, rollout scope, required approvals, and the approved execution and recovery procedures. |
| Migration and recovery | Check dependency order, data and infrastructure readiness, the abort criteria, and rollback or recovery path. Link the applicable verification and identify the owner. |
| Before promotion | Verify required controls and readiness evidence for the approved candidate and target. Keep promotion blocked until required execution authority and gates are in place. Record the decision and unresolved gates. |
| After deployment | Where deployed verification is in scope, match the observed artifact and effective configuration to the approved target. Record observation source and time and applicable smoke or control results. A confirmed mismatch blocks deployed-state closure. Preserve verification of the original candidate and route the mismatch to the accountable operator under the project's recovery procedure. |

For runtime AI, use [the AI operations guidance](ai-operations.md) for the applicable authority, configuration, and evaluation evidence. Apply [shared verification guidance](../../neuromancer-review/references/verification.md) to determine closure at the requested scope.
