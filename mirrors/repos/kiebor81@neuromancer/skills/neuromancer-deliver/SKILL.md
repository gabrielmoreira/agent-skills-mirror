---
name: neuromancer-deliver
description: Use to prepare or carry out a feature across multiple workflow stages, resume feature delivery, or coordinate a roadmap of dependent features through Neuromancer.
---
# neuromancer-deliver

Read [the doctrine](references/doctrine.md) before acting. Use [the feature workflow](references/feature-workflow.md) to select stages and handle dependent features. Each stage works with the target repository's existing records, tooling, and approval process.

Resolve referenced skills through the host's supported skill discovery and loading mechanism. Load each selected skill's instructions and required references before applying it; naming a skill in a plan does not execute it. If native skill loading is unavailable, read the installed skill's `SKILL.md` and references through permitted file tools when the host allows this. Respect disabled skills and access restrictions. If required instructions or capabilities remain unavailable, record the affected work as blocked and continue authorized independent work.

For end-to-end delivery, carry each stage's results directly into the next ready stage or task without waiting for the user to invoke another skill. Stage handoffs, milestones, and progress reports do not create approval gates. Reuse authorization and recorded approvals that still cover the work; do not request renewed confirmation solely because the stage changed. Existing scope limits, required approvals, independent review, and execution permissions still apply.

Continue until the user's requested stopping point or verified completion. When a material decision, required approval, or external prerequisite is missing, block the dependent work and continue authorized independent work. If no meaningful authorized progress is possible, report the specific blocker and the input or action needed to resume. Respect preparation-only and individual-stage requests.

For runtime AI, use the AI handoffs in the feature workflow. When requested, apply [the TOGAF ADM crosswalk](references/togaf-ai-crosswalk.md) to the project's existing architecture records.

Use [the parallel work guidance](references/parallel-work.md) for authorized concurrent execution. When delegation is unavailable or unauthorized, execute work that can safely proceed sequentially in the current session. Keep any required independent review assigned to an eligible reviewer. Before closing shared work, verify the combined candidate and its current evidence.

For release preparation, promotion, or deployed verification, use [the release readiness guidance](../neuromancer-plan/references/release-readiness.md) and keep the candidate and deployment authority tied to the requested stage.

1. Determine whether the request is to prepare a feature, deliver it, or resume authorized work. Use `neuromancer-status` for progress, `neuromancer-audit` for a read-only examination of governing controls, and `neuromancer-code-hygiene` for a read-only maintainability assessment. Keep the scope and stopping point from the user's request.
2. Load the governing architecture contract, relevant feature records, and recorded approvals and verification. If governance needs to be established, use `neuromancer-adopt` within the requested scope. Reuse the feature ID and durable record when resuming. Start at the earliest applicable stage with missing or stale inputs and preserve evidence that still applies elsewhere.
3. Apply `neuromancer-discover`, `neuromancer-specify`, `neuromancer-design`, and `neuromancer-plan` where required. Use `neuromancer-code-hygiene` when scoping a material refactor or a maintainability obstacle makes the change unsafe to plan from existing evidence. For an understood, bounded change that preserves behavior and approved boundaries, use the work item and approved extension path. In a preparation request, produce the requested draft or plan using proposed inputs where sufficient. Record draft preparation and pending execution prerequisites for each affected slice.
4. For delivery, verify that required approvals cover the scope and proposal revision before executing the affected work. Apply `neuromancer-implement` to ready work and `neuromancer-enforce` to approved invariant controls when applicable. Route requested deviations through `neuromancer-exception`. Continue authorized independent work when another slice is blocked. At closure, apply [the shared verification guidance](../neuromancer-review/references/verification.md) to all gates for the requested scope. Use `neuromancer-review` and its recorded disposition when required. For work that closes on native checks, use the saved implementation and gate evidence under the project's closure rules.

Report the records updated, the evidence for the stage reached, and any prerequisites still open. Apply the individual stage skills directly when the user requests one stage.
