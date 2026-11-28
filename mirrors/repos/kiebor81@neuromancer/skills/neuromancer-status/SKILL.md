---
name: neuromancer-status
description: Use for a read-only progress report on a Neuromancer feature, specification, release, or roadmap. Determine readiness, blockers, pending approvals, and revalidation needs from project evidence.
---
# neuromancer-status

Read [the doctrine](references/doctrine.md) before acting. Examine the requested feature or roadmap and its relevant scope, criteria, design, plan, approvals, implementation, and review records. Use the repository's own representations and link the evidence for each conclusion.

Apply [the shared gate and evidence rules](../neuromancer-review/references/verification.md) to the available records. For a release, distinguish candidate readiness, promotion authority, and deployed verification.

1. Identify the latest milestone supported by the records at each relevant scope. Distinguish draft prepared, ready to execute, implemented, and reviewed. Where review is required for closure, check the saved disposition and its revision or diff against the current scope. For work that closes on native checks, use current implementation evidence and the repository's completion rules. Treat a record's existence, a checkbox, and an older result as insufficient on their own to establish present completion.
2. Report closed, ready, and blocked work at the task, slice, or feature level supported by the evidence. For each blocker, name the pending decision, approval, dependency, or check and its owner when known. Flag affected approvals or evidence that need revalidation because the scope, shared interfaces, or approved invariants changed.
3. Identify the next actionable stage for the affected scope. Link the records and distinguish evidence gaps from confirmed failures. For a report-only request, leave artifacts, approvals, and implementation state untouched.

For an AI scope, compare the saved evaluation with the governing threshold and its applicable approval, the intended target, and any relevant observed runtime configuration. Use the recorded source and observation time. Report the affected evaluation, approval, or rollout gate when evidence is stale, mismatched, or unverified.
