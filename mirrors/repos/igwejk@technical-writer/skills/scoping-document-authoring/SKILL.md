---
name: scoping-document-authoring
description: 'Create or revise a scoping document that bounds an engagement: objectives, what will and will not be delivered, by whom, under which assumptions and dependencies, how each deliverable is accepted and how scope changes are handled. Use for statements of work, engagement scopes and project charters, whether new, substantively rewritten or revised in part. Not for defining what the solution itself must do; use `requirements-specification-authoring`. Not for an evaluation of the current state that precedes scoping; use `assessment-report-authoring`.'
---

# Scoping document authoring

Write for three readers: the sponsor who commits budget and must know exactly what they will receive, the delivery lead who must deliver it without open-ended obligations, and the account team who must be able to resolve a dispute months later by pointing to the text. Each needs the same boundaries stated so plainly that the others cannot read them differently.

## Establish the brief

Read the request, any assessment report, proposal, prior statement of work and correspondence before outlining. Identify the parties, the business objective, the delivery period, the people and effort available, the commercial model (fixed price, time and materials or capped) and the approvers. For a revision, identify the baseline: the version the customer signed may differ from the latest working draft, and changes to a signed scope go through change control rather than silent editing. Do not substitute one for the other without saying so. Ask only questions whose answers would change what is delivered, excluded or accepted.

The user can supply as little as the objective and the main deliverables. This brief is available for reuse, not a questionnaire to impose:

```text
Create or revise: [new scope, substantive rewrite, or focused revision]
Parties and approvers:
Business objective:
Deliverables known so far:
Period, effort and commercial model:
Sources: [assessment, proposal, prior scope, notes]
For a revision: [what to change and what is already signed]
```

## Draw the boundary so it holds

1. **Tie objectives to deliverables.** State the business objective, then each deliverable as a named, countable artifact or outcome the provider controls: "a deployed staging environment for two applications", not "improve the release process". If an objective depends on things the provider does not control, say what the engagement contributes to it and do not promise the objective itself.
2. **Make exclusions as explicit as inclusions.** For each deliverable, name the adjacent work a reasonable reader might assume is included, such as production rollout, data migration, training, ongoing support, additional environments or third-party licenses, and state that it is out of scope. Ambiguity at the boundary is where disputes start; an unstated exclusion is usually read as an inclusion.
3. **Write assumptions and dependencies that assign responsibility.** Each assumption should say what must be true, who makes it true and by when: "the customer provides administrator access to the source system by the end of week one". State the consequence if it is not met, such as a schedule shift or a change request. An assumption that names no owner shifts the risk to whoever reads it last.
4. **Define acceptance per deliverable.** Give each deliverable an objective acceptance criterion, the person who accepts it, the review period and what happens if acceptance is neither given nor refused within that period. "Customer satisfaction" is not a criterion; "the pipeline deploys both applications to staging from a tagged commit, demonstrated to the platform lead" is.
5. **Define change control.** Say how a scope change is requested, assessed for effort and schedule impact, approved and recorded, and who may approve it. Binding commitments require approval from accountable people on both sides; record approvers as `[APPROVER REQUIRED]` rather than implying sign-off. Never invent effort, prices, dates or names.

## Write and revise

- Write precise, plain commitments. Use *will* for provider commitments, *must* for obligations on either party and *may* for options, and do not shift the weight of a statement without being asked. Use numbered deliverables and assumptions so they can be referenced, a table of deliverables with acceptance criteria, and a separate out-of-scope section. Remove filler and repetition, but keep the context, conditions and examples the reader needs; explain terms and identifiers they may not know, and do not compress ideas into shorthand. Avoid formulaic AI phrasing, inflated language, unnecessary hedging and defensive disclaimers; state real uncertainty and limitations plainly where they matter. Keep prose paragraphs on natural single lines.
- Check examples for ambiguity about the **object, action and consequence**. "Migrate repositories" leaves open which repositories, whether history, issues and permissions move, and what happens to the source; "migrate the 40 repositories listed in Appendix A, with history and branch protections; issues and the source system's decommissioning are out of scope" settles all three. Label any illustrative deliverable as an example.
- In a substantive rewrite, preserve agreed deliverables, exclusions and approvals while improving clarity. In a focused revision, change only the requested items and any directly affected assumptions, acceptance criteria or dependencies. For a signed scope, draft the change as a change request or new version and state what it supersedes.

## Review and deliver

Read the draft as the sponsor: *What exactly will I receive, what am I responsible for, and what is not included?* Then as the delivery lead: *Can I finish this within the effort and period, and is anything open-ended?* Then as the account team: *If we disagree later, does the text settle it?* Resolve gaps in the text. Check that every deliverable has an acceptance criterion and every assumption has an owner and a consequence.

Unless the user specifies another format, return only the complete scoping document as Markdown source in one fenced `markdown` block. If the document contains its own code fences, use a longer outer fence. Do not include process notes, a change summary or a self-assessment.
