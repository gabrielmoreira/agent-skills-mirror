---
name: neuromancer-specify
description: Use when new or changed behavior needs a specification or stable, testable acceptance criteria. Apply EARS patterns and trace requirements to later design, implementation, and review.
---
# neuromancer-specify

Read [the doctrine](references/doctrine.md) before acting. Use [the EARS reference](references/ears.md) when drafting or reviewing acceptance criteria.

## Procedure

1. Read the agreed scope, relevant existing specification, repository guidance, and applicable architecture constraints. Ask about unresolved choices that materially change observable behavior, or record the affected criteria as proposed while progressing with settled scope. Use `neuromancer-discover` when scope itself needs clarification.
2. Update the existing requirements artifact, work item, or spec. Describe included behavior and adjacent responsibilities where the distinction affects a user or operator. Cover the main path and relevant failure, state, optional, and edge cases. Include measurable limits when supported by the request or an authoritative source. Flag missing targets for decision.
3. Write one observable obligation per criterion. Use the repository's required notation when present and apply EARS to the underlying event, state, or condition. Otherwise write the criteria in EARS. Give each criterion a stable reference in the project's existing format and preserve identifiers that downstream work already cites.
4. For each criterion, record the kind of observation that would verify it, such as an endpoint response, persisted state, operator-visible result, or specific review evidence. Apply the project's test policy and identify existing evidence that can be reused; a criterion does not require a separate new test when an existing check establishes it. Keep applicable architecture invariant IDs as links to constraints. Put implementation choices, component ownership, and dependency changes in `neuromancer-design` or its existing equivalent.
5. Review the draft for scope coverage, contradictions, testability, and duplicate obligations. Resolve drafting issues and record open decisions. When the repository requires approval, link the authority, affected criteria, and approved proposal revision. Recheck applicable approval when the agreed behavior changes.

For AI behavior, specify observable outcomes and failure or fallback behavior. Link variable behavior to measurable thresholds or agreed evaluation criteria through `neuromancer-assure-ai`. Write explicit criteria for denial, approval, and escalation where delegated authority applies.

## Handoff

Provide the requirements location and stable IDs, the verification intent, and any decisions still open. Send work that changes architectural responsibilities or interfaces to `neuromancer-design`. For work within approved boundaries, hand off to `neuromancer-plan` when sequencing is needed or to `neuromancer-implement` for a small change with clear acceptance criteria. A recorded requirement carries its actual approval status.
