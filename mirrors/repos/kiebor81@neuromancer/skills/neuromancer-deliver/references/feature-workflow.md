# Feature workflow

Use this sequence for a new, resumed, or multi-feature request. Choose stages according to the change and the user's requested stopping point.

| Stage | Record or evidence to carry forward |
| --- | --- |
| Discover | Desired outcome, feature scope, affected specs, candidate ownership seams, and upstream commitments |
| Specify | Stable references for EARS criteria, observable outcomes, and unresolved behavior decisions |
| Design | Supported extension path or proposed decision, public interfaces, state owners, and affected invariants |
| Plan | Ordered tasks and prerequisites, scope and ownership for each task, and evidence needed for completion |
| Implement | Change through the supported path and evidence against the task, criteria, and invariants |
| Review | Saved disposition for the reviewed revision, with integrated evidence, required checks, findings, and blockers |

## Feature records and resumption

Use the repository's issue tracker, planning documents, specs, or change records. When a durable feature record is needed and no format exists, use one Markdown record in the repository's documentation or planning area. Give it a stable, unique feature identifier. Include only applicable sections from the table, plus approval references, open decisions, and dependencies. A bounded change can use a concise work item.

Use the project's equivalent milestones or record these states at the relevant task, slice, or feature scope.

| Milestone | Evidence |
| --- | --- |
| Draft prepared | The requested artifacts are coherent. Proposed inputs, open decisions, and verification plans are recorded. |
| Ready to execute | Required inputs, prerequisites, and approvals cover the planned scope. |
| Implemented | The change exists and scoped implementation checks have evidence. |
| Reviewed | Review has recorded a pass, fail, or blocked disposition against a specific revision or diff. Close the reviewed scope after a pass and once its required checks, approvals, and dependencies are satisfied. |

Compare the applicable requirements, design, and plan for scope coverage, explicit prerequisites, and verification before marking the draft prepared.

For work that closes on native checks, use the saved implementation evidence and the repository's completion rules.

Record each required approval with its authority, scope, exact approved proposal revision or equivalent, and reference. When a proposal changes materially, recheck approval for that scope and retain approvals that still apply. A prepared draft can coexist with a blocked execution slice and independently ready work. Link blockers to the scope and prerequisite they affect.

When resuming, recheck current scope, the contract revision, approvals, source changes, and saved evidence. Revisit affected stages when their inputs changed, including downstream consumers of a changed public interface or invariant. Continue from the earliest affected stage and retain verified progress elsewhere. Preserve results for superseded candidates as history and recheck applicability before publishing the current disposition.

Use these same project records when the executing agent or host changes. Resolve recorded skill names through the current host and confirm its actual tool access and execution permissions. Prior authorization and evidence remain applicable only to the scope, revision, target, and authority they cover; an agent change neither grants new permissions nor requires discarding valid progress.

## Dependent features

Identify the specific upstream milestone each feature needs, such as an approved interface or an applied migration. Check that each prerequisite has an owner and the dependency chain has no cycles. Order work by these milestones. Prepare independent drafts and execute ready work within scope. A downstream draft can reference a tentative interface when marked as such. Treat that dependency as unsatisfied until the required upstream commitment or evidence exists.

Review shared interface and data contracts, authoritative state, overlapping responsibilities, and cross-feature scenarios as milestones change. Return material boundary conflicts to discovery or design. Record which dependent features need revalidation after a change. Execution may overlap only when dependencies, authority, and shared resources permit it.

For authorized parallel execution, use [the parallel work guidance](parallel-work.md). Link individual task evidence to the candidate it exercised and close shared work using evidence on the combined candidate.

## Code hygiene and refactors

Use `neuromancer-code-hygiene` when maintainability analysis is requested or needed to scope a safe change. When the request includes a work record, link findings and proposed work there. For approved behavior-preserving work, Plan sequences characterization and refactor slices as needed, and Implement verifies preservation through supported entry points. Use Specify for proposed behavior changes and Design for proposed changes to approved boundaries or ownership.

Review compares scoped refactor evidence with the original findings and acceptance criteria. Repeat the affected assessment when a comparable baseline helps verify improvement. Keep assessment results tied to their revision and scope.

## Test policy and hygiene

Adopt discovers the project's existing test policy and, when guidance is being established, uses the [policy template](../../neuromancer-test-hygiene/references/test-policy.md) for gaps. Reuse the project's engineering guidance rather than requiring a separate document. Specify and Plan map changed behavior and risks to proportionate evidence, reusing existing checks and justifying new tests by the protection they add.

Use `neuromancer-test-hygiene` for a requested suite assessment or material concerns about redundancy, brittleness, rot, flakiness, or cost. Assessment is read-only by default and can return findings directly. For requested cleanup, carry the findings and protection mapping into Plan when sequencing is needed or directly into Implement for ready, bounded work. Establish replacement evidence before removing old protection where practical. Delivery continues through these handoffs within existing authorization; neither assessment nor retirement creates a new approval gate.

Implement preserves distinct scenarios and meaningful assertions, checks collection and CI selection, and records comparable before/after results. For retirement, identify surviving protection or the decision that removes the obligation. Review, or native-check closure where permitted, verifies those claims and remaining required gates. A green reduced suite or overlapping coverage alone is insufficient. Quarantine keeps an owner, repair work, expiry or review date, and residual risk visible under project policy. Evolve investigates recurring causes and proposes policy or tooling improvements. Keep ordinary changes scoped to affected tests rather than requiring a recurring whole-suite audit.

## AI and agentic features

Apply these handoffs when the product uses model outputs or integrates an agent at runtime. Select the records and checks relevant to that scope and impact.

| Stage | Additional evidence or decision |
| --- | --- |
| Discover and Adopt | Identify current and intended use, affected workflows and decisions, data and tool boundaries, and owners. Use `neuromancer-define-agency` when the feature delegates authority to act, route work, or make binding decisions. |
| Specify and Design | Record observable criteria and applicable thresholds. Use `neuromancer-design-ai-controls` for scoped data, tool, and policy boundaries. Link applicable envelopes, control decisions, and invariant IDs in the governing records. |
| Plan and Implement | Schedule control, evaluation, and rollout work. For pilot, production, or expansion, use the AI operations guidance in `neuromancer-plan` to identify the applicable readiness evidence and owners. |
| Enforce and Review | Verify approved controls and use `neuromancer-assure-ai` to match evaluation evidence to the configuration, scope, and requested release stage. Save findings and blockers in the existing closure record. |

Before enabling or expanding authority or promoting an AI release, verify applicable approvals and controls and require current passing evidence for the evaluation and rollout gates that apply to that stage. Use the same required evidence whether closure uses a formal review or native checks.

On resume, compare evaluation evidence against the intended running configuration and actual scope. Recheck affected model, prompt, data, policy, tool, permission, or environment changes. Return material authority changes to `neuromancer-define-agency` and follow the applicable approval process before enabling them. Route detected drift and recurring failures to `neuromancer-evolve`.
