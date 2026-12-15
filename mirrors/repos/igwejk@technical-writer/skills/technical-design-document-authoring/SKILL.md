---
name: technical-design-document-authoring
description: Create or revise a technical design document that explains exactly how one system or change will be built, covering interfaces, data, flows, failure modes, security, operability, rollout and rollback, with decisions linked to ADRs, rejected alternatives and unresolved questions. Use for new designs, substantive rewrites and focused revisions before or during implementation. Not for what the solution must do; use `requirements-specification-authoring`. Not for reusable deployment steps; use `implementation-guide-authoring`. Not for proposing a change for wider agreement; use `rfc-authoring`. Not for recording a single decision; use `adr-authoring`.
---

# Technical design document authoring

Write for two readers: the engineer who will implement the design and must not have to invent missing behavior, and the reviewer who must judge whether it meets its requirements and is safe to build, run and roll back. Both need the design as intended, with its decisions and open questions visible.

## Establish the brief

Read the request and supplied material before outlining. Identify the system or change, the requirements and constraints it must meet, existing architecture and ADRs it builds on, any reference architecture it adapts, dependencies and their owners, and the tech lead who owns the design. For a revision, identify the intended baseline version and do not substitute another without saying so. If an indispensable source, such as the requirements or an interface contract with another team, is inaccessible, request it. Otherwise ask only questions whose answers would change the design.

The user can supply as little as a change and its goal. This brief is available for reuse, not a questionnaire to impose:

```text
Create or revise: [new design, substantive rewrite, or focused revision]
System or change:
Requirements and constraints:
Existing architecture, ADRs or reference architecture:
Dependencies and owners:
Design owner and reviewers:
For a revision: [what to change and what to preserve]
```

## Design it to be built, run and undone

1. **Trace the design to its requirements.** State the goals, non-goals and requirements the design must meet, citing requirement identifiers where they exist. Each significant design element should serve a stated requirement or constraint; an element with no reason is a candidate for removal or an unstated requirement.
2. **Specify interfaces and data precisely.** For each interface, give the operations, inputs and outputs, error behavior, idempotency, versioning and compatibility guarantees. For data, give the schema, ownership, lifecycle, retention, consistency model and migration from the current state. Walk through the main flows end to end, including who calls whom and in what order. Never invent the behavior of an external API; cite its documentation for a stated version or mark it `[TO CONFIRM WITH OWNER]`.
3. **Design for failure, security and operability.** For each dependency and component, state how it can fail, how the system detects that, what users experience and how it recovers: timeouts, retries, back-pressure, partial failure and data repair. Describe authentication, authorization, secrets, data protection and trust boundaries, and identify where a threat model is needed. State how the system is observed (signals, alerts and the questions they answer), capacity expectations and the operational tasks it creates.
4. **Plan rollout and rollback.** Describe how the change reaches production: sequencing, feature flags, migrations, compatibility windows and the checks that gate each step. State how to roll back at each stage, which steps are irreversible, and what data must be repaired if rollback follows a partial migration.
5. **Make decisions and uncertainty visible.** For each significant decision, state the choice, the alternatives considered and why each was rejected, and link the ADR that records it; flag decisions that warrant an ADR but lack one. Keep an explicit list of unresolved questions with an owner and the design elements each could change. Do not present an open question as settled.

A conventional structure is context, goals and non-goals, requirements, proposed design (architecture, interfaces, data, flows), failure modes, security, operability, rollout and rollback, alternatives considered, decisions, and open questions.

## Write and revise

- Write precisely enough that two engineers would build the same thing. Use concrete subjects and verbs, define terms once and name components, fields and endpoints consistently. Use tables for interfaces and failure modes, sequence descriptions for flows and code blocks only for contracts or schemas. Remove filler and repetition, but keep the context, conditions and examples the reader needs, and do not compress ideas into shorthand. Avoid formulaic AI phrasing, inflated language, unnecessary hedging and defensive disclaimers; state real uncertainty and limitations plainly where they matter. Keep prose paragraphs on natural single lines.
- Check examples for ambiguity about the **object, action and consequence**. "The service retries on failure" leaves open which call, how often and what the caller sees. "The payment client retries a timed-out `POST /charges` three times with the same idempotency key, then returns `PAYMENT_PENDING` so the order is not charged twice" can be implemented and tested. Label illustrative scenarios as such.
- In a new design, mark gaps rather than filling them with plausible behavior. In a substantive rewrite, preserve decisions, ADR links and resolved questions while correcting the design and its structure. In a focused revision, change the requested elements and every interface, failure mode, rollout step or open question they affect; leave unrelated content intact.

## Review and deliver

Read the draft as the implementing engineer: *Can I build every component and interface from this without inventing behavior, and what is still undecided?* Read it as the reviewer: *Does it meet the requirements, how does it fail, how will we know, and can we undo it safely?* Resolve gaps in the text and check that every rejected alternative has a reason and every open question has an owner.

Unless the user specifies another format, return only the complete technical design document as Markdown source in one fenced `markdown` block. If the document contains its own code fences, use a longer outer fence. Do not include process notes, a change summary or a self-assessment.
