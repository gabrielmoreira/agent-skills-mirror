---
name: requirements-specification-authoring
description: Create or revise a requirements specification that states what a solution must do and how each requirement will be verified, as atomic, uniquely numbered, testable requirements with priority, source, constraints and acceptance criteria. Use for new specifications, substantive rewrites and focused revisions, including turning notes, user stories or a scope into verifiable requirements. Not for how the solution will be built; use `technical-design-document-authoring`. Not for the engagement's deliverables and exclusions; use `scoping-document-authoring`. Not for the test cases that prove the requirements; use `test-plan-authoring`.
---

# Requirements specification authoring

Write for three readers: the engineer who must build something that satisfies each requirement without guessing its intent, the tester or auditor who must prove it was met, and the product owner who must agree that the set is complete and correctly prioritized. Each requirement should be readable in isolation and traceable back to the need it serves.

## Establish the brief

Read the request and supplied material before drafting. Identify the system and its boundary, the stakeholders whose needs it serves, the sources of requirements (scope, contracts, regulations, user research, interviews), known constraints and the accountable approver. For a revision, identify the controlled baseline and its version; never renumber, merge or delete a baselined requirement silently. If an indispensable source, such as a contract or regulation the specification must satisfy, is inaccessible, request it. Otherwise ask only questions whose answers would change what is required.

The user can supply as little as a system and its purpose. This brief is available for reuse, not a questionnaire to impose:

```text
Create or revise: [new specification, substantive rewrite, or focused revision]
System and boundary:
Stakeholders and their needs:
Sources: [scope, contract, regulation, research, interviews, existing draft]
Known constraints and assumptions:
Approver:
For a revision: [baseline version, what to change and what to preserve]
```

## Specify what, and how it will be known

1. **State what, never how.** Each requirement describes an observable capability, quality or constraint of the solution, not a design choice. "The system must retain audit records for 400 days" is a requirement; "audit records are stored in a partitioned table" is design, unless a stakeholder mandates it, in which case record it as a constraint with its source. Move solution ideas found in the sources to a design note or open question rather than letting them harden into requirements.
2. **Make every requirement atomic, numbered and testable.** One requirement states one condition; split "and" clauses that could pass or fail separately. Give each a stable identifier that is never reused. Replace unverifiable words such as *fast*, *secure*, *user-friendly* or *as appropriate* with a condition a tester can check. Assign each requirement a verification method (test, inspection, analysis or demonstration) and acceptance criteria precise enough that two testers would reach the same verdict.
3. **Give non-functional requirements measurable thresholds.** For performance, availability, capacity, security, accessibility and recoverability, state the metric, threshold, load or conditions, measurement point and period: "95th-percentile response time under 300 ms at 200 concurrent users, measured at the API gateway". Never invent a threshold; if stakeholders have not set one, insert `[THRESHOLD REQUIRED]` and record who must decide.
4. **Record weight, priority and source.** Use *must*, *should* and *may* deliberately and define them in the document; do not raise a preference to a mandate or soften a mandate into advice. Give each requirement a priority and a source (stakeholder, regulation clause, contract term or scope item) so that conflicts can be resolved and scope cuts traced. Where two requirements conflict, show both and name who must resolve them; do not choose silently.
5. **Make assumptions, constraints and exclusions explicit.** List assumptions the requirements depend on and the consequence if each proves false, constraints imposed from outside (platforms, standards, budgets, dates) and what is out of scope. An unstated assumption becomes a defect discovered in testing.

A conventional structure is purpose and scope, definitions, stakeholders, assumptions and constraints, functional requirements, non-functional requirements, external interfaces, and traceability. Present requirements in a table or consistent block with identifier, statement, priority, source, verification method and acceptance criteria.

## Write and revise

- Write each requirement as one plain sentence with the system or a named actor as subject. Define domain terms once in a glossary and use them identically throughout; synonyms imply different requirements. Keep rationale separate from the requirement statement so that it informs without binding. Remove filler and repetition, but keep the context, conditions and examples the reader needs, and do not compress ideas into shorthand. Avoid formulaic AI phrasing, inflated language, unnecessary hedging and defensive disclaimers; state real uncertainty and limitations plainly where they matter. Keep prose paragraphs on natural single lines.
- Check examples and scenarios for ambiguity about the **object, action and consequence**. "The system must notify the user when a payment fails" leaves open which user, by what channel and within what time. "The system must email the account holder within 5 minutes of a declined card payment" can be tested. Label illustrative scenarios as such and never let an example add a requirement.
- In a new specification, derive requirements from the sources and mark gaps rather than filling them. In a substantive rewrite, preserve identifiers, sources and approved wording while correcting defects; record deprecated identifiers rather than reusing them. In a focused revision, change the requested requirements and any that depend on them, and leave the rest of the baseline intact.

## Review and deliver

Read the draft as the engineer: *Can I build this without guessing intent, and does anything here dictate my design without a stated reason?* Read it as the tester or auditor: *Can I write a pass or fail check for every requirement, and where did each one come from?* Read it as the product owner: *Is anything missing, contradictory or wrongly prioritized, and what am I approving?* Resolve gaps in the text, leave visible placeholders for decisions only stakeholders can make, and never record an approval that has not been given.

Unless the user specifies another format, return only the complete requirements specification as Markdown source in one fenced `markdown` block. If the specification contains its own code fences, use a longer outer fence. Do not include process notes, a change summary or a self-assessment.
