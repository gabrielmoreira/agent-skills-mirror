---
name: neuromancer-design
description: Design or change architecture, module boundaries, state ownership, feature extension paths and architectural decisions before implementation.
---
# neuromancer-design

Read `references/doctrine.md` in this skill before acting. Respect existing repository instructions and approvals. Do not impose an architectural style or replace the existing harness. Never weaken a governing check to pass it. Distinguish verified, review-only and unverified claims.

## Procedure
Read the applicable contract, approvals, linked architecture decisions, and relevant specifications. Retrieve the pattern's scope, rationale, and invariants before extending a design. Use `neuromancer-adopt` to establish the contract when needed. When drafting a design as part of adoption, work from the supplied scope and evidence and return the draft to Adopt. Use proposed contracts or amendments as draft inputs and mark decisions that still need approval. Use `neuromancer-specify` when behavior needs acceptance criteria. For an existing codebase, trace affected public interfaces, state owners, and tests. Use `neuromancer-recognize-patterns` when the existing pattern needs evidence. Record what exists, what the requirement adds, and any integration constraints or unresolved assumptions.

Identify affected responsibilities, allowed dependency directions, authoritative state, and mutation interfaces. Prefer encapsulation, narrow public contracts, native visibility, and isolated feature extension. Make compliant paths obvious and easy. Supply scaffolding when repeated construction warrants it. Avoid needless abstraction and generic managers. Use `neuromancer-evaluate-patterns` for an open architecture choice. A greenfield design can be drafted while the initial decision is proposed. Record material decisions in the repository's decision format or the bundled ADR template and link approved decisions from the contract.

Assess documentation impact for material changes to boundaries, state ownership, interfaces, dependencies, deployment, or decisions. Use `neuromancer-document` to prepare affected design views and link them to the governing records. Keep proposed views identifiable and carry the affected sources and validation into the implementation handoff.

For a material security-sensitive change, use `neuromancer-threat-model` to identify affected trust boundaries and proposed controls. Link the selected controls and verification to the existing design decisions and applicable approval authority.

For a runtime AI scope, integrate applicable work from `neuromancer-define-agency` and `neuromancer-design-ai-controls`. Link the envelope, data and control boundaries, policy authorities, and evidence expectations to the affected parts of the contract or ADR. Reuse the approved scope when extending a capability and keep proposed authority changes identifiable.

Before handoff, check that the design covers the relevant requirements, integration points, and operational prerequisites. Trace key paths across components and check dependency direction, unique state ownership, public contracts, and verification feasibility. Resolve design-local findings and record any outstanding requirement, contract, or approval issue against the affected work. Link decisions and verification methods to the applicable requirement and invariant IDs. Record the authority, scope, approved proposal revision, and approval reference when approval exists. Keep a materially changed decision proposed until the applicable approval covers its new scope and revision. Route any requested deviation through `neuromancer-exception`. Use `neuromancer-plan` when the design needs sequencing, or hand a bounded change with approvals in place directly to `neuromancer-implement`. Route approved invariant controls to `neuromancer-enforce`.

## Completion
Report changed artifacts, executed evidence, unresolved constraints and any approval required. Use relevant bundled templates under `references/` when existing project formats do not suffice.
