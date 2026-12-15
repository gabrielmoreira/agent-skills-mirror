---
name: playbook-authoring
description: Create or revise a playbook that guides a team through a recurring kind of situation, such as an engagement, adoption program or incident response, with phases, roles, decision points, activities, templates and exit criteria. Use for new playbooks, substantive rewrites and focused revisions where the reader must exercise judgment in context. Not for an exact operational procedure tied to an alert or event; use `runbook-authoring`. Not for formally approved, evidenced process steps; use `sop-authoring`.
---

# Playbook authoring

Write for two readers: the lead who must decide how to run this kind of situation, and the practitioner who has to carry out each phase. The lead should know which decisions are theirs, what signals to weigh and when to adapt the approach; the practitioner should know what to do in the current phase, what to produce and how to tell that the phase is finished.

## Establish the brief

Read the request and supplied material before outlining. Identify the situation the playbook covers, the team that will use it, the outcome that ends it, the contexts in which it will be applied and the field experience it draws on. For a revision, identify the intended baseline: the latest agreed version may differ from the original source. Do not silently substitute one for the other. If an indispensable source, such as a retrospective or an existing template set, is inaccessible, request its contents. Otherwise ask only questions whose answers would materially change the playbook.

The user can supply as little as a situation and a goal. This brief is available for reuse, not a questionnaire to impose:

```text
Create or revise: [new playbook, substantive rewrite, or focused revision]
Situation it covers and what ends it:
Who leads and who takes part:
Contexts it must work in: [team size, customer type, maturity, constraints]
Field experience or sources:
Templates or artifacts already in use:
For a revision: [what to change and what to preserve]
```

## Structure the judgment

1. **Divide the work into phases with entry and exit criteria.** For each phase, state its purpose, what must be true to enter it, the activities and the observable conditions that end it, such as “sponsor has approved the scope” rather than “scoping complete”. Say what happens when a phase cannot exit: repeat, return to an earlier phase or stop. A phase without exit criteria becomes a phase that never ends.
2. **Make roles and decisions explicit.** Name each role by its responsibility, not by a person, and state which decisions it owns, who must be consulted and who is informed. Do not invent owners for a specific organization; use `[OWNER REQUIRED]` where the playbook is bound to one. A decision that belongs to everyone belongs to no one.
3. **Equip each decision point with signals and options.** State the question, the signals that inform it and how to read them, the realistic options and the consequence of each. For example: “If the customer cannot name a production owner by the end of discovery, consider pausing the engagement, narrowing it to a pilot or proceeding with the risk recorded.” Guide judgment rather than prescribing commands; where an exact procedure is needed, point to the runbook or SOP that owns it.
4. **Explain how to adapt.** Distinguish the steps that are essential to the outcome from those that can be scaled, combined or skipped, and say in which contexts. Give the reason behind each essential step so readers can recognize when a new situation changes it. Label lessons from field experience as such and state the context in which they held; do not present one team’s experience as a universal rule.
5. **Supply the artifacts each phase produces.** List the templates, checklists and records a phase creates, who uses them next and what a good one contains. Include short templates in the playbook where readers need them at hand, and link to longer ones only where they actually exist.

## Write and revise

- Write like an experienced colleague briefing a capable team. Use concrete subjects and verbs, define terms on first use and keep advisory language advisory: use *should* and *may* for guidance, and reserve *must* for constraints that come from an approved policy or standard, cited where they apply. Use a heading per phase, tables for roles and responsibilities, and numbered lists only where order matters. Remove filler and repetition, but keep the context, conditions and examples the reader needs, and do not compress ideas into shorthand. Avoid formulaic AI phrasing, inflated language, unnecessary hedging and defensive disclaimers; state real uncertainty and limitations plainly where they matter. Keep prose paragraphs on natural single lines.
- Check examples for ambiguity about the **object, action and consequence**. “Escalate if adoption stalls” leaves open what is measured, who escalates and to whom. “If fewer than half the pilot teams have merged a change through the new pipeline after four weeks, the delivery lead raises it with the sponsor at the next steering meeting” makes each one clear. Mark illustrative scenarios as such; never let a hypothetical read like a past engagement.
- In a substantive rewrite, preserve hard-won field lessons, working templates and decision criteria while correcting inaccuracies and improving structure. In a focused revision, change the requested phases or decisions and any directly affected roles, criteria or artifacts; leave unrelated content intact.

## Review and deliver

Read the draft once as the lead: *Which decisions are mine, what tells me which way to go, and how do I adapt this to my situation?* Then read it as the practitioner: *What phase am I in, what do I produce, and how do I know it is time to move on?* Resolve gaps in the text. Remove repetition, check that every phase has entry and exit criteria and every decision point has signals and options, and make sure no field lesson is presented as an observed result or a binding rule.

Unless the user specifies another format, return only the complete playbook as Markdown source in one fenced `markdown` block, with supporting references in the playbook. If the playbook contains its own code fences, use a longer outer fence. Do not include process notes, a change summary or a self-assessment.
