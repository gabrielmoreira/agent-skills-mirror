---
name: neuromancer-plan
description: Use when implementation needs a dependency-ordered plan across multiple tasks, ownership boundaries, or a migration. Map acceptance criteria and architecture invariants to scoped work and verification.
---
# neuromancer-plan

Read [the doctrine](references/doctrine.md) before acting. Use the existing project plan, issue tracker, or task format. Plan the work at the granularity needed to execute, verify, and resume it.

## Procedure

1. Load the relevant criteria or work-item scope, applicable contract, existing plan, and governing design decisions. Use proposed inputs for a draft plan and identify the assumptions, pending decisions, and approvals each affected task depends on. Use `neuromancer-specify` for material missing behavior and `neuromancer-design` for unresolved architectural decisions. Mark a task ready to execute when its required inputs, prerequisites, and approvals cover its scope and current planned decisions. Keep dependent work blocked on unresolved inputs and keep authorized independent work available.
2. Break the change into independently verifiable outcomes. For each task, record its ID, deliverable, responsible component or state owner, supported public entry points, applicable requirement and invariant references, prerequisites, and the check or evidence that establishes completion. Make required setup, migrations, cross-boundary integration, and feature-level validation explicit where they apply.
3. Order work by actual dependencies. Check for missing prerequisites, cycles, tasks that bypass a boundary, and uncovered in-scope criteria or affected invariants. Record any authorized deferral and its impact. Consider tasks concurrent only when no dependency, approval, or shared file, interface, migration, or state can cause a conflict. Concurrency in the plan describes feasibility. Execution follows the user's authorization and the project's workflow.
4. On resumption, compare the recorded plan to the current repository state, relevant requirements, and approval evidence. Recheck affected approvals, dependencies, and task results if these inputs changed. Record draft preparation, execution readiness, implementation evidence, and review disposition at the applicable scope. A checked box alone is insufficient evidence of completion.

For a material architecture change, include the affected documentation and checks in the work that makes the change. Use the impact assessment from `neuromancer-document`. Record ownership and dependencies for cross-cutting views that need coordinated updates.

For a refactor informed by `neuromancer-code-hygiene`, link each task to its finding and the observable behavior to preserve. Where evidence is weak, sequence focused characterization checks before the affected edits. Keep behavior and boundary changes under the applicable Specify, Design, and approval steps.

Apply the project's test policy when selecting evidence. Reuse sufficient existing checks and justify additions by distinct protection. For work informed by `neuromancer-test-hygiene`, link proposed reductions to the original scenarios, surviving or replacement checks, and comparable before/after verification, or the decision retiring the obligation. Sequence replacement evidence before removing old protection where practical. Include collection, CI selection, and supported configurations where affected. Ordinary changes do not require a suite-wide assessment.

For material security remediation, use the applicable threat model and approved controls to order bounded changes and their verification. For authorized concurrent work, use [the parallel work guidance](../neuromancer-deliver/references/parallel-work.md) to identify execution and integration ownership.

For a release or promotion, use [the release readiness guidance](references/release-readiness.md) to record the target, authority, migration and recovery prerequisites, and in-scope deployment verification.

For affected AI work, include applicable authority approvals, control tasks, and evaluation evidence. Use [the AI operations guidance](references/ai-operations.md) when planning a pilot, production deployment, or authority expansion. Record which gates apply to each stage, the accountable owners, and the containment or recovery work needed for readiness.

## Handoff

Send executable tasks to `neuromancer-implement` with their boundary, prerequisites, and expected evidence. Send approved invariant controls to `neuromancer-enforce` and deviations through `neuromancer-exception`. For closure, give `neuromancer-review` the task and requirement mappings, integration checks, and any unresolved or review-only items. A plan records what is executable under existing approvals.

Use `neuromancer-status` for a report on the existing plan and `neuromancer-deliver` to coordinate readiness and execution across features.
