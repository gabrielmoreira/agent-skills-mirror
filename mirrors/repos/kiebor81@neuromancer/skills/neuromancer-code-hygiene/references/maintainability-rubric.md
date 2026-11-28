# Maintainability rubric

Use the project's language and framework conventions to interpret the evidence. Assess the effect on a representative change, a supported entry point, or an approved architectural boundary.

| Category | Questions to investigate | Default weight for an optional scorecard |
| --- | --- | ---: |
| Cohesion | Can each unit's responsibility be explained clearly? Do independently changing concerns share a unit? | 20 |
| Coupling and boundaries | Which dependencies and public interfaces does a representative change cross? Can a supported interface confine the change? | 20 |
| Duplication | Does the same obligation need to change in multiple places? Which similar code paths deliberately preserve different rules or contexts? | 10 |
| Readability | How readily can a maintainer follow decisions, data flow, and failure paths? Where do names, branching, or indirection obscure intent? | 15 |
| State and side-effect ownership | Who owns writes, lifecycle, error handling, concurrency, and external effects? Can a change preserve those obligations at their existing boundaries? | 20 |
| Testability | Can representative behavior be exercised at a public or supported seam? What evidence would show a proposed refactor preserves it? | 15 |

Flag actual consequences such as multiple files that must change together, a recurring divergence between callers, or a risky production-only verification path. Trace which similarities represent one policy and which express distinct behavior. Reuse native metrics and analyzers as evidence where they explain the issue. Record the evidence and its confidence separately from severity.

## Optional weighted scorecard

For a broad or repeat assessment, record the categories, weights, severity, confidence, evidence, and coverage. Use the project's weights where documented and the table for an available default. Choose a severity per assessed category based on its demonstrated impact in scope.

| Severity | Multiplier | Evidence in scope |
| --- | ---: | --- |
| None observed | 0.00 | Sufficient evidence for the assessed paths shows no material issue. |
| Low | 0.25 | Localized change friction with limited consequences. |
| Medium | 0.50 | Repeated friction or appreciable risk in a supported workflow. |
| High | 0.75 | Multiple workflows or owners are affected, or a consequential behavior is difficult to change safely. |
| Critical | 1.00 | Systemic friction or a hotspot that places a critical behavior at risk during change. |

Group findings that share a root cause and base category severity on impact. For applicable categories, compute the weighted score as `100 × (1 − sum(weight × multiplier) / sum(applicable weights))`. Mark inapplicable categories and give the reason. Mark insufficient evidence as unverified. Compute the overall score when all applicable categories are assessed and their weights sum to a positive value. In other cases, report category assessments and coverage with the overall score unresolved.

Compare scores only for equivalent scopes, coverage, and weights. Report high-impact findings individually. Verify closure using the project's approved criteria and gates.
