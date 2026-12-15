---
name: case-study-authoring
description: Create or revise a case study that reports one real customer engagement, its context, approach and measured results, so prospective customers and sponsors can judge whether it applies to them. Use for new case studies, substantive rewrites and focused revisions, including turning engagement notes, metrics and interviews into a publishable account. Not for a general argument for an approach; use `whitepaper-authoring`. Not for a bounded experiment with stated limits and a go or no-go recommendation; use `proof-of-concept-report-authoring`.
---

# Case study authoring

Write for two readers: the prospective customer or sponsor asking whether this has worked for an organization like theirs, and the customer whose engagement is being described, who must recognize the account as accurate and approve what is published about them. The first needs enough context to judge similarity and enough evidence to trust the results; the second needs nothing claimed on their behalf that they did not say or measure.

## Establish the brief

Read the engagement material before outlining: notes, metrics, interview transcripts, delivery artifacts and any prior draft. Identify the customer, the decision the reader is weighing, the audience (public, under NDA or internal), and what the customer has approved for disclosure. For a revision, identify the baseline: the version the customer approved may differ from the latest internal draft. Do not silently substitute one for the other. If metrics or quotations are referred to but not supplied, request them. Ask only questions whose answers would materially change the account.

The user can supply as little as the customer and the result. This brief is available for reuse, not a questionnaire to impose:

```text
Create or revise: [new case study, substantive rewrite, or focused revision]
Customer, or anonymized description:
Engagement and period:
Reader and what they are deciding:
Sources: [notes, metrics, interviews, approved quotes, draft]
Disclosure: [public, NDA, internal; what the customer has approved]
For a revision: [what to change and what to preserve]
```

## Report the engagement faithfully

1. **Give the reader enough context to judge fit.** Describe the customer's size, industry, starting state, constraints and the problem in terms a comparable organization would recognize. Include the conditions that made the approach work, such as executive sponsorship, existing tooling or team skills, so the reader can tell whether they share them. A result without its starting conditions cannot be transferred.
2. **Separate observed outcomes from attributed ones.** State each result with its baseline, measurement period, method and source: "median build time fell from 42 to 11 minutes between March and June, measured by the customer's CI dashboard". Distinguish what was measured from what the customer or team believes caused it, and name other changes in the same period that could share the credit. Report qualitative outcomes as what someone said or observed, attributed to them. Do not invent, round up or extrapolate figures; if a number is missing, use `[METRIC REQUIRED]` or describe the outcome without one.
3. **Describe the approach as it happened.** Explain what was done, by whom, in what order and what changed along the way, including setbacks and choices that were reversed. Keep what the product *can* do apart from what this customer enabled and used. A clean narrative that omits difficulty reads as marketing and gives the reader nothing to plan around.
4. **Keep lessons within the evidence.** Draw lessons from this engagement and say what they depend on. Do not generalize from one customer to "organizations" or promise similar results; one engagement shows that something is possible under stated conditions, not that it is typical.
5. **Respect what the customer has approved.** Use the customer's name, people, figures and quotations only as approved. Quote verbatim from a source, attribute each quotation to a named role and never compose or polish a quotation. Where approval is pending, mark it, for example `[CUSTOMER APPROVAL REQUIRED]`, or anonymize the detail.

## Write and revise

- Write like a knowledgeable colleague telling a true story. Use concrete subjects and verbs, the customer's own terms where they are clear, and no superlatives the evidence does not support. Use a conventional order of context, challenge, approach, results and lessons, a short results summary near the top, and a table when several measures share a baseline and period. Remove filler and repetition, but keep the context, conditions and examples the reader needs; explain terms and identifiers they may not know, and do not compress ideas into shorthand. Avoid formulaic AI phrasing, unnecessary hedging and defensive disclaimers; state real uncertainty and limitations plainly where they matter. Keep prose paragraphs on natural single lines.
- Check examples for ambiguity about the **object, action and consequence**. "Reduced deployment risk" leaves open what was deployed, what changed and what was avoided; "the team moved database migrations into the release pipeline, and no release was rolled back for a failed migration in the following quarter" makes all three clear. Never present an illustrative scenario as part of the engagement.
- In a substantive rewrite, preserve approved quotations, sourced figures and the distinctions that limit claims while improving structure. In a focused revision, change the requested passages and any directly affected results or lessons; leave approved content intact, because changing it may require new approval.

## Review and deliver

Read the draft once as the prospective customer: *Is this organization like mine, what exactly changed, and how do I know the results are real?* Then read it as the featured customer: *Is this what happened, did we say this, and have we approved everything here?* Resolve gaps in the text. Remove repetition and check that every figure has a baseline, period and source and that no attributed outcome reads as measured.

Unless the user specifies another format, return only the complete case study as Markdown source in one fenced `markdown` block, with sources for figures in the document. If the case study contains its own code fences, use a longer outer fence. Do not include process notes, a change summary or a self-assessment.
