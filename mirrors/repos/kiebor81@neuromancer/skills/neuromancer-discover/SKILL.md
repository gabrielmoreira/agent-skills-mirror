---
name: neuromancer-discover
description: Use when a feature request needs scope clarification, a decision about whether to update an existing specification, or decomposition into dependent slices before design.
---
# neuromancer-discover

Read [the doctrine](references/doctrine.md) before acting. Discovery establishes the work's scope and its next step.

## Procedure

1. Inspect the request, repository guidance, architecture contract or approved equivalent, and relevant specs or work items. Inspect nearby public interfaces and tests when they can resolve what already exists. Distinguish observed behavior, approved constraints, and candidate extension paths. If architecture governance needs to be established, route that work through `neuromancer-adopt` and continue any scope discovery that can proceed independently.
2. Identify the user or operator, desired outcome, included behavior, adjacent responsibilities, existing constraints, and upstream or downstream dependencies. Ask only about material gaps or contradictions that the repository and request cannot resolve. Keep settled scope usable and flag unresolved portions as draft.
3. Route each coherent slice according to the work it needs.

   | Situation | Handoff |
   | --- | --- |
   | Understood, bounded fix or refactor that preserves agreed behavior, architecture, and trust boundaries | `neuromancer-implement` using the existing work item and acceptance criteria |
   | Maintainability assessment, material refactor, or difficult code whose behavior needs to be understood before a safe change | `neuromancer-code-hygiene` for scoped evidence and refactor proposals |
   | New or changed observable behavior, including a small change | `neuromancer-specify` to update the existing criteria or establish them in the work item or spec |
   | Clear behavior with an unresolved architecture or ownership decision | `neuromancer-design` with the applicable requirements and contract |
   | Requested deviation from an approved invariant | `neuromancer-exception` for the affected work |

4. For work spanning multiple outcomes or ownership seams, propose independently verifiable slices with explicit prerequisites and shared interfaces. Route each slice on its own merits and record which existing specs it touches. Carry candidate boundaries into design for confirmation.

Route material changes to identity, authorization, sensitive data, integrations, or build and release trust through `neuromancer-threat-model`, including when the change preserves the public interface. Carry the security requirements and control decisions into the applicable Specify, Design, and Plan work.

For a scope with product AI or an integrated agent at runtime, identify the model outputs, data, tools, affected workflows and decisions, approved authority, and accountable owners. Route delegated actions, work routing, or binding decisions to `neuromancer-define-agency`. Route relevant retrieval, sensitive data, memory, tool access, or runtime policy to `neuromancer-design-ai-controls`. Use `neuromancer-assure-ai` for evaluation in proportion to the impact. Carry these handoffs for material configuration or authority changes even where the intended behavior stays the same.

## Handoff

For material or multi-session work, record the outcome, scope, constraints, affected specs, candidate boundaries, dependencies, open decisions, and next skill in the existing issue, brief, spec, or roadmap. A concise handoff is sufficient for a small change. Preserve any decisions already recorded and identify which proposed decisions still need approval.

Use `neuromancer-deliver` when asked to carry the agreed scope through multiple stages or to coordinate dependent feature slices.
