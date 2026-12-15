---
name: best-practices-guide-authoring
description: Create or revise a best-practices guide that tells practitioners and platform teams which of several valid approaches to prefer and why, with the conditions under which each practice is wrong, anti-patterns and their consequences, and the strength of evidence behind each recommendation. Use for new guides, substantive rewrites and focused revisions of best-practice or recommended-pattern guidance. Not for step-by-step instructions to carry out a task; use `how-to-guide-authoring`. Not for a binding, assessed requirement; use `standard-authoring`. Not for guidance on approaching a kind of engagement in phases; use `playbook-authoring`.
---

# Best-practices guide authoring

Write for two readers: the practitioner choosing how to build or operate something, and the platform or practice lead who wants teams to converge on approaches that work. The practitioner needs to know what to prefer, why, and when their situation is the exception. The lead needs recommendations that are honest about their evidence, so that teams follow them for the right reasons and challenge them when conditions change.

## Establish the brief

Read the request and supplied material before outlining. Identify the domain and its boundaries, the decisions practitioners actually face, the platform and versions, and the evidence available: field experience, case studies, RCAs, vendor guidance or measurements. For a revision, identify the intended baseline: a practice may have been superseded by a product change or a later incident. Do not silently substitute one for the other. If an indispensable source is inaccessible, request it. Otherwise ask only questions whose answers would materially change the guide.

The user can supply as little as a domain and an audience. This brief is available for reuse, not a questionnaire to impose:

```text
Create or revise: [new guide, substantive rewrite, or focused revision]
Domain and boundaries:
Who applies the practices and in what context:
Decisions or recurring problems to address:
Evidence and sources: [field experience, RCAs, case studies, vendor docs]
Platform and versions, if relevant:
For a revision: [what to change and what to preserve]
```

## Recommend with conditions and evidence

1. **Frame each practice as a choice between valid options.** Name the decision, the approaches a competent practitioner might take and the one to prefer. A practice with no credible alternative is a fact or a requirement, not a best practice. State the outcome the preference serves, such as reliability, security, cost, speed or maintainability, because readers who value a different outcome may rightly choose otherwise.
2. **Say when the practice is wrong.** For each preferred pattern, state the conditions under which it does not apply or a different approach is better, such as scale, team size, regulatory context, latency needs or platform limits. Advice without boundaries gets applied where it causes harm and then gets discarded everywhere.
3. **Name anti-patterns by their consequences.** Describe the common mistaken approach, why it is attractive, the consequence it produces and how a reader would recognize it in their own system. Explain how to move away from it where that is not obvious. A consequence the reader can observe is more persuasive than a label.
4. **State the strength of evidence for each practice.** Distinguish practices backed by measurement or documented incidents, consistent field experience, vendor recommendation and reasoned expectation. Cite sources near the claim and check that they support its exact wording and version. Never invent results, incidents, customers or statistics; mark hypothetical figures as examples. Where evidence is thin or sources disagree, say so and narrow the recommendation.
5. **Explain why and what to prefer, not how.** Keep the guide at the level of choice and rationale. Use short examples to show a pattern, but link to how-to guides, reference documentation or runbooks for procedures. Practices are advice: use *prefer*, *avoid* and *consider*, not *must*, unless quoting a binding source and naming it.

## Write and revise

- Write like an experienced practitioner advising a capable peer. Give each practice a consistent shape, for example recommendation, rationale, when not to apply it, anti-pattern, evidence and related guidance, and order practices by impact rather than alphabetically. Use tables for comparing approaches and code blocks for short illustrative snippets. Remove filler and repetition, but keep the context, conditions and examples the reader needs; explain terms and identifiers they may not know, and do not compress ideas into shorthand. Avoid formulaic AI phrasing, inflated language, unnecessary hedging and defensive disclaimers; state real uncertainty and limitations plainly where they matter. Keep prose paragraphs on natural single lines.
- Check examples for ambiguity about the **object, action and consequence**. “Avoid long-lived branches” leaves open how long and what happens. “Merge feature branches within a few days; branches open for weeks accumulate conflicts that are resolved under release pressure, when mistakes are most likely” makes the consequence clear. Label illustrative scenarios as such; never let a hypothetical read like a reported incident.
- In a substantive rewrite, preserve well-evidenced practices, cited incidents and hard-won exceptions while restructuring and retiring outdated advice. In a focused revision, change the requested practices and any related practices or anti-patterns they affect; leave unrelated content intact.

## Review and deliver

Read the draft once as the practitioner: *What should I prefer here, why, and how do I know whether my situation is the exception?* Then read it as the practice lead: *Is each recommendation's evidence stated honestly, and would teams following this converge on approaches that work?* Resolve gaps in the text. Remove practices without alternatives or boundaries, check that no advice reads as a requirement and that no procedure has crept in where a link would do.

Unless the user specifies another format, return only the complete best-practices guide as Markdown source in one fenced `markdown` block, with supporting references in the guide. If the guide contains its own code fences, use a longer outer fence. Do not include process notes, a change summary or a self-assessment.
