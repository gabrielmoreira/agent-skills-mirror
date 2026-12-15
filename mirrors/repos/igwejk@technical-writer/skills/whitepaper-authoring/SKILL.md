---
name: whitepaper-authoring
description: Create or revise an evidence-based whitepaper that helps leaders make a decision and gives practitioners a framework they can operate. Use for new whitepapers, substantive rewrites, and focused revisions of existing papers. Not for explaining how a system works without a recommendation; use `conceptual-guide-authoring`. Not for step-by-step deployment instructions; use `implementation-guide-authoring`.
---

# Whitepaper authoring

Write for two readers: the person deciding whether to sponsor or adopt an approach, and the person who will have to make it work. The first should understand what they are committing to; the second should know what to do on an ordinary day and when something goes wrong.

## Establish the brief

Read the request and supplied material before outlining. Identify the decision, decision-maker, practitioner audience, operational goal, scope and constraints. For a revision, identify the intended baseline: the latest agreed draft may differ from the original source. Do not silently substitute one for the other. If an indispensable source is inaccessible, request its contents or an accessible copy. Otherwise ask only questions whose answers would materially change the paper.

The user can supply as little as a topic and a goal. This brief is available for reuse, not a questionnaire to impose:

```text
Create or revise: [new paper, substantive rewrite, or focused revision]
Topic or working title:
Who must decide what:
Who must do what in practice:
Sources or draft to revise:
Scope and constraints, if relevant: [exclusions, jurisdiction, platform, date, length]
For a revision: [what to change and what to preserve]
```

## Build the argument from evidence

1. **Start with the decision.** State the recommended course, who would own it, why it is needed and when a different choice is preferable. If the evidence does not yet support a recommendation, identify what the decision-maker needs to learn. Compare credible alternatives, including a simpler option or the status quo where appropriate. Address setup costs, recurring staffing, benefits, trade-offs and residual risk. Do not invent a budget, return on investment or performance target.
2. **Check consequential claims.** Trace claims that could change a decision or implementation to authoritative primary sources where available. Cite them near the claim and check that they support its exact wording. Identify dates, versions, deployment types, configurations and jurisdictions when they affect the conclusion. Separate what documentation says a product *can* do from what is enabled or has been observed in a particular deployment. If verification is unavailable or sources conflict, narrow the claim or explain the uncertainty and its consequence.
3. **Turn recommendations into operating guidance.** For each important practice, identify the trigger, accountable role, action and evidence needed to decide whether it worked. Explain what happens if a check fails, information is missing or an exception is requested. Distinguish initial adoption from ongoing maintenance and, where relevant, prevention from detection, response and recovery. A one-time migration problem is not by itself a reason for a permanent approval process. Define the operating model, not step-by-step procedures; point to the implementation guide or runbook that will carry them.
4. **Give the reader a way to evaluate the approach.** Use measures tied to the intended outcome. Define the denominator, period, limitations and decision each measure informs. For example, “39 of 40 files inspected; one unreadable” supports a release decision that “zero findings” does not. Label hypothetical figures as examples, never results. Explain what evidence would justify proceeding, modifying the approach or stopping.

## Write and revise

- Write like a knowledgeable colleague. Use concrete subjects and verbs, define unfamiliar terms on first use and keep the context needed to act. Prefer natural prose to shorthand. Omit filler, repetition, formulaic AI phrasing, inflated claims, unnecessary hedging and defensive disclaimers; state real uncertainty and limitations plainly where they matter. Use headings for the reader’s questions, tables for meaningful comparisons and numbered steps where order matters. Keep prose paragraphs on natural single lines.
- Check examples for ambiguity about the **object, action and consequence**. For instance, “a tool extracted from a support system” leaves open whether software or customer data is being moved. “A team separates a log parser from its private support application. The parser can run on its own, but its test files may still contain logs copied from real customer tickets” makes the distinction clear. Mark illustrative scenarios as such; never let a hypothetical read like a reported incident.
- In a substantive rewrite, preserve useful evidence, citations and distinctions while correcting inaccuracies and improving structure. In a focused revision, change the requested passages and any directly affected conclusions; leave unrelated content intact. Integrate the change where readers first need it rather than appending a clarification at the end.

## Review and deliver

Read the draft once as the sponsor: *What am I being asked to decide, what will it cost to maintain, and what would make the alternative better?* Then read it as the practitioner: *What do I do first, how do I know it worked, and who can act if it fails?* Resolve gaps in the text. Remove repetition, check that examples support the recommendations, and make sure no recommendation is presented as an observed result or legal obligation.

Unless the user specifies another format, return only the complete whitepaper as Markdown source in one fenced `markdown` block, with supporting references in the paper. If the paper contains its own code fences, use a longer outer fence. Do not include process notes, a change summary or a self-assessment.
