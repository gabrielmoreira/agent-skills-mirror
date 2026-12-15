---
name: architecture-guide-authoring
description: Create or revise an architecture guide that helps architects and platform engineers choose among patterns by comparing them against forces, constraints and quality attributes, with explicit selection criteria, trade-offs and the conditions under which each pattern fails. Use for new guides, substantive rewrites and focused revisions. Not for one committed, proven design to adapt; use `reference-architecture-authoring`. Not for the design of one specific system; use `technical-design-document-authoring`. Not for arguing that an organization should adopt an approach; use `whitepaper-authoring`.
---

# Architecture guide authoring

Write for two readers: the architect who must choose a pattern for a situation the guide's author has never seen, and the platform engineer who must live with that choice. The architect needs criteria that lead to a defensible choice; the engineer needs to know what each option costs to run and where it breaks.

## Establish the brief

Read the request and supplied material before outlining. Identify the problem space, the candidate patterns, the forces and quality attributes that matter to the audience (for example latency, availability, cost, data residency, team autonomy, operational skill), the platforms and versions in scope and any organizational constraints. For a revision, identify the intended baseline version and do not substitute another without saying so. If an indispensable source, such as a platform's documented limits, is inaccessible, request it. Otherwise ask only questions whose answers would change the options compared or the criteria used.

The user can supply as little as a problem space. This brief is available for reuse, not a questionnaire to impose:

```text
Create or revise: [new guide, substantive rewrite, or focused revision]
Problem space:
Candidate patterns, if known:
Readers and the decisions they face:
Forces and quality attributes that matter:
Platforms, versions and constraints:
Sources or draft to revise:
For a revision: [what to change and what to preserve]
```

## Reason from forces to choices

1. **Name the forces before the patterns.** Describe the tensions that make the choice hard, such as consistency against availability or team autonomy against platform uniformity, and the quality attributes they affect. A pattern catalog without forces gives the reader descriptions but no way to choose.
2. **Compare credible options on the same criteria.** Include the simplest viable option and, where relevant, the status quo. Assess every option against the same quality attributes and costs: build effort, operational burden, skills required, failure blast radius and reversibility. Use a comparison table when the criteria are shared, and explain in prose any judgment the table compresses.
3. **State when each pattern fails.** For each option, give the conditions under which it is the wrong choice: the scale, data shape, team structure or regulatory constraint that breaks it, and the symptom that reveals the mistake in production. An option presented without failure conditions reads as a recommendation.
4. **Make every recommendation conditional.** Express guidance as selection criteria: "prefer X when A and B hold; choose Y when C". Do not name a single best answer without the conditions that make it best. If the criteria do not separate two options, say so and identify what the reader must learn to decide. Point to an ADR as the place to record the eventual choice.
5. **Ground claims about platforms and patterns.** Trace limits, guarantees and behaviors to primary documentation for a stated version, and cite them near the claim. Separate what a platform *can* do from what is enabled by default or has been observed under load. Present field experience as such, with its context; never present a hypothetical benchmark or incident as a result.

A conventional structure is context and forces, quality attributes, the options with their mechanics, trade-offs and failure conditions, a comparison, selection criteria, and related decisions and references.

## Write and revise

- Write like a senior architect explaining options to a peer. Define each pattern and term on first use, keep one name per pattern and use diagrams only where they show structure prose cannot. Use headings for the reader's questions and tables for comparisons on shared criteria. Remove filler and repetition, but keep the context, conditions and examples the reader needs, and do not compress ideas into shorthand. Avoid formulaic AI phrasing, inflated language, unnecessary hedging and defensive disclaimers; state real uncertainty and limitations plainly where they matter. Keep prose paragraphs on natural single lines.
- Check examples for ambiguity about the **object, action and consequence**. "Use a queue to decouple services" leaves open what is queued, who consumes it and what happens on failure. "The order service publishes an `OrderPlaced` event; billing consumes it and retries for up to an hour, so a billing outage delays invoices but does not block checkout" makes the trade-off visible. Label illustrative scenarios as such.
- In a substantive rewrite, preserve sound criteria, citations and failure conditions while correcting inaccuracies and outdated platform claims. In a focused revision, change the requested options or criteria and any comparisons and recommendations they affect; leave unrelated content intact.

## Review and deliver

Read the draft as the architect: *Given my constraints, which option do the criteria point to, and what would make me choose differently?* Read it as the platform engineer: *What will this option cost to operate, how will it fail, and how will I notice?* Resolve gaps in the text, remove any unconditional recommendation, and check that every platform claim names its version and source.

Unless the user specifies another format, return only the complete architecture guide as Markdown source in one fenced `markdown` block. If the guide contains its own code fences, use a longer outer fence. Do not include process notes, a change summary or a self-assessment.
