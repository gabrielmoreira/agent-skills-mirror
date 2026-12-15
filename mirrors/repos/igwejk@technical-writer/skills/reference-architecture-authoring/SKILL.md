---
name: reference-architecture-authoring
description: Create or revise a reference architecture that commits to one proven, reusable design, with logical and deployment views, component responsibilities and integrations, permitted and prohibited variations, the assumptions under which it was proven and the evidence that it works. Use for new reference architectures, substantive rewrites and focused revisions. Not for comparing several patterns with selection criteria; use `architecture-guide-authoring`. Not for the design of one specific system; use `technical-design-document-authoring`. Not for step-by-step deployment instructions; use `implementation-guide-authoring`.
---

# Reference architecture authoring

Write for two readers: the architect who must decide whether this design fits their situation and how far they may adapt it, and the delivery team that will turn it into a system-specific design. The architect needs the conditions under which the design holds; the team needs to know what each component is responsible for and which changes would invalidate the result.

## Establish the brief

Read the request and supplied material before outlining. Identify the problem the design solves, the deployments or engagements it was proven in, the platforms and versions involved, the quality attributes it was built to meet and the evidence available (test results, production metrics, reviews). For a revision, identify the intended baseline version and do not substitute another without saying so. If indispensable evidence, such as the deployment the design was proven in, is inaccessible, request it. Otherwise ask only questions whose answers would change the design or its boundaries.

The user can supply as little as a problem and a design. This brief is available for reuse, not a questionnaire to impose:

```text
Create or revise: [new reference architecture, substantive rewrite, or focused revision]
Problem the design solves:
Where it has been proven: [deployments, engagements, tests]
Platforms and versions:
Quality attributes it meets:
Sources or draft to revise:
For a revision: [what to change and what to preserve]
```

## Commit to a design and bound it

1. **Commit to one design.** Present a single architecture, not a menu. Name the problem and context it addresses, the quality attributes it achieves and the main trade-offs it accepts. If the material describes several competing designs with no evidence favoring one, the document is an architecture guide; say so rather than forcing a choice.
2. **Show it in views with clear responsibilities.** Give at least a logical view (components and their relationships) and a deployment view (where they run, network and identity boundaries). For each component, state its single responsibility, its interfaces and integrations, and the data it owns. Keep component names identical across views, diagrams and text, and make every diagram element appear in the prose.
3. **Separate permitted from prohibited variations.** List the substitutions and extensions an adopter may make, such as another managed database with the same consistency guarantees, and the conditions each requires. List the changes that void the design's claims, such as collapsing two trust zones or removing a queue that absorbs load spikes, and explain what breaks. Without this boundary, adopters cannot tell adaptation from a different architecture.
4. **State the assumptions it was proven under.** Record scale, load profile, data volumes, regions, compliance regime, platform versions and team skills at the time of validation. Explain what is likely to fail if an assumption does not hold. A design proven at one region and 500 requests per second says nothing about ten regions.
5. **Show the evidence that it is proven.** Cite where it has run, for how long, and what was measured, with dates and versions. Distinguish field experience, test results and design reasoning, and separate what a platform *can* do from what was observed in these deployments. Never invent deployments, customers or metrics; where evidence is missing, narrow the claim or mark the design as unproven in that respect.

A conventional structure is context and scope, design overview, views, components and integrations, cross-cutting concerns (security, identity, observability, resilience), assumptions and evidence, variations, and related decisions and references.

## Write and revise

- Write like the architect who built and ran it. Define terms on first use, use the same component names throughout, and prefer tables for component responsibilities and variations. Diagrams should be described in text so that the document stands without them. Remove filler and repetition, but keep the context, conditions and examples the reader needs, and do not compress ideas into shorthand. Avoid formulaic AI phrasing, inflated language, unnecessary hedging and defensive disclaimers; state real uncertainty and limitations plainly where they matter. Keep prose paragraphs on natural single lines.
- Check examples for ambiguity about the **object, action and consequence**. "Traffic is isolated" leaves open which traffic, by what control and what it prevents. "Requests from the public load balancer reach only the web tier; the data tier accepts connections only from the application subnet, so a compromised web host cannot query the database directly" makes the control testable. Label illustrative scenarios as such.
- In a substantive rewrite, preserve the proven design, its evidence and its variation rules while correcting inaccuracies and outdated platform details. In a focused revision, change the requested components or variations and any views, assumptions or evidence they affect; leave unrelated content intact.

## Review and deliver

Read the draft as the adopting architect: *Do my conditions match the ones this was proven under, and which changes may I make without losing its guarantees?* Read it as the delivery team: *What does each component do, how do they connect, and what must my system design preserve?* Resolve gaps in the text and remove any claim of proof that the evidence does not support.

Unless the user specifies another format, return only the complete reference architecture as Markdown source in one fenced `markdown` block. If the document contains its own code fences, use a longer outer fence. Do not include process notes, a change summary or a self-assessment.
