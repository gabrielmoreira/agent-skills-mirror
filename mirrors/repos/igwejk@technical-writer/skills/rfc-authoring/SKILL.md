---
name: rfc-authoring
description: Create or revise an RFC (request for comments or technical proposal) that asks engineers, architects and affected stakeholders whether a change should be made and whether the proposed approach is right, before anyone commits to it. Use for new proposals, substantive rewrites and focused revisions in response to review. Not for recording a decision that has already been made; use `adr-authoring`. Not for detailing how an agreed direction will be built; use `technical-design-document-authoring`.
---

# RFC authoring

Write for three readers: the reviewers who must judge whether the problem is real and the proposal sound, the teams affected by the change who must know what it asks of them, and the decider who must reach a decision by a stated date. Each should be able to agree, object or ask a pointed question from the text alone, without a meeting to explain it.

## Establish the brief

Read the request and supplied material before outlining: the problem report, assessment, data, prior proposals and related ADRs. Identify the problem, the proposer, the affected parties, the decider, the review deadline and the constraints that any solution must meet. For a revision in response to review, identify the baseline: the version reviewers commented on, so changes can be traced to their comments. Do not silently substitute a different draft. Ask only questions whose answers would change the proposal or its alternatives.

The user can supply as little as the problem and an idea. This brief is available for reuse, not a questionnaire to impose:

```text
Create or revise: [new RFC, substantive rewrite, or revision after review]
Problem and who experiences it:
Proposed change, if known:
Affected teams or systems:
Decider and decision deadline:
Sources: [data, incidents, prior RFCs, ADRs]
For a revision: [review comments to address and what to preserve]
```

## Make the proposal reviewable

1. **State the problem before the solution.** Describe who is affected, how, how often and at what cost, with evidence, and why it needs solving now. Define what a good solution must achieve and the constraints it must respect, without describing the proposal. Reviewers who cannot agree on the problem cannot usefully judge the solution; if the evidence is thin, say so and let reviewers weigh it.
2. **Compare real alternatives, including doing nothing.** Present at least two credible options besides the proposal, and always the cost of doing nothing or deferring. Evaluate each against the same criteria and state honestly where an alternative is better. An alternative written only to be rejected tells reviewers the decision has already been made.
3. **Describe the proposal at the level reviewers need.** Give enough design to judge feasibility, risk and cost: interfaces, data, behavior changes, migration and rollback. Leave implementation detail for the design document. Keep what a product or library *can* do apart from what has been tested here, and mark untested assumptions.
4. **Spell out the impact on each affected party.** For each team, system or user group, state what changes for them, what work it asks of them, compatibility and migration effects, operational and security consequences, and cost. Name parties as `[AFFECTED TEAM TO CONFIRM]` when unknown rather than assuming none.
5. **End with what review must resolve.** List open questions as specific questions with the reviewer best placed to answer each. State the decider, the decision deadline, the current status (draft, in review, accepted, rejected or withdrawn) and what happens after acceptance, such as an ADR or proof of concept. Never imply agreement or approval that has not been recorded.

## Write and revise

- Write as a proposer seeking scrutiny, not a salesperson. Use plain, direct statements, quantify where the evidence allows and acknowledge weaknesses where they arise. Use the conventional order of summary, problem, goals and non-goals, proposal, alternatives, impact, open questions and decision; a comparison table for alternatives; and diagrams or code only where they clarify. Remove filler and repetition, but keep the context, conditions and examples the reader needs; explain terms and identifiers they may not know, and do not compress ideas into shorthand. Avoid formulaic AI phrasing, unnecessary hedging and defensive disclaimers; state real uncertainty and limitations plainly where they matter. Keep prose paragraphs on natural single lines.
- Check examples for ambiguity about the **object, action and consequence**. "Consolidate the queues" leaves open which queues, what consolidation means for producers and consumers and what breaks; "route the three order-event queues to one topic; existing consumers must subscribe by event type before the old queues are removed" is reviewable. Label hypothetical load figures or scenarios as such.
- In a substantive rewrite, preserve evidence and alternatives reviewers have already accepted. In a revision after review, address each comment where it applies, update affected sections and open questions, and keep a short revision history so reviewers can see what changed. Do not remove a rejected alternative; record why it was rejected.

## Review and deliver

Read the draft as a reviewer: *Is the problem real, is this the best option, and what would make me object?* Then as an affected team: *What does this ask of us, and when?* Then as the decider: *What exactly am I deciding, by when, and what is still unresolved?* Resolve gaps in the text and remove advocacy the evidence does not support.

Unless the user specifies another format, return only the complete RFC as Markdown source in one fenced `markdown` block. If the RFC contains its own code fences, use a longer outer fence. Do not include process notes, a change summary or a self-assessment.
