---
name: design
description: Decide how a change will be built, from an approved spec or a technical question, before any code is written.
disable-model-invocation: true
compatibility: Uses the domain-driven-design, spec-review, measure, and round-table skills from the same plugin when a decision calls for them, and offers the create-issues and implement skills for the build.
---

# Design

Turn an approved spec or a technical question into a **decision**: the **shape** the code will take (its data, types, signatures, and module boundaries) and why it beat the others. No production code is written here. The repo gets only records: ADRs (short decision records), the context map when a boundary moves, and the spec's link to them. When another skill calls this one, its rules win for scope and the reply.

Other fstack skills this one names live at `../<name>/SKILL.md` from this file; load them from there.

## What a decision needs

- **The constraints, each with its source**: the spec's decisions and acceptance checks, the ADRs, the glossary, and how the code works today at `file:line`.
- **The data first**: the core types, the stored shape, and one **owner** for each piece of state. Prefer one status field over flags that must agree, and prefer the shape you would build had the requirement been there from the start.
- **A precedent, or real alternatives.** When the code already settles the question, or one shape survives the constraints, that shape is the decision: cite what settles it, with no alternatives and no ADR. Otherwise compare two or three shapes that differ in types, signatures, or boundaries against every constraint.
- **A prototype when only running it can tell.** Build throwaway versions in a scratch folder, observe them, and delete them. A number that decides comes from the measure skill. A question about screens belongs to the ux-brainstorm skill.

## Match the care to the cost of being wrong

- A decision you can undo gets your judgment and nothing more.
- A **one-way** decision, one that fixes a stored data format, a public API, or a migration, goes to the spec-review skill before anything is built on it. When its shape is also open, with no precedent and strong alternatives, still decide, and mention in the reply that the round-table skill can run several full attempts if the user wants more certainty.
- One that breaks a caller outside the repo is the user's to make: give the options, the cost of each, and your recommendation.
- One that adds a module or service, moves a boundary, or changes an aggregate follows the architecture part of the domain-driven-design skill as its "Inside another workflow" section says.

## Record

When a real alternative existed, write an ADR in the project's place and format, else as the ADR section of `../feature-design/references/formats.md` says, with the rejected shapes under Considered. When a question for the user is still open, write it anyway with your recommended answer as an assumption, so the reasoning outlives the session. One that replaces an earlier ADR marks it superseded and links both ways. Link the ADR from the spec's Design section when there is a spec.

## Inside another workflow

Called by another skill, start from its grounding, and hand back each decision with its reasons and its ADR path, or the precedent at `file:line`. The caller owns its spec, its review, and what comes next.

## Reply

Lead with the decision. Then the data shape, a short table of the shapes compared, why the others lost, what a prototype or review showed, the ADR path, and the offer to file issues with create-issues or build with implement. For example:

**Decision:** an invite carries one `status` field (`pending`, `accepted`, `expired`, `revoked`), changed only by `transition()` in `src/invites/invite.ts`; expiry is checked against `expires_at` when the invite is opened, so no background job is needed.

| Shape | One owner per state | Spec checks 3 and 4 | Cost |
| --- | --- | --- | --- |
| Status field and `transition()` (picked) | yes | pass | one migration |
| `accepted` and `revoked` flags | no: three handlers set them | check 4 fails | none now |
| Event log, status derived from it | yes | pass | a new table and replay code |

**Why not the others:** the flags let an invite be accepted and revoked at once, which decision 4 rules out; the event log adds a table for a record with four states.

**ADR:** `docs/adr/0012-invite-status-field.md`, linked from the spec's Design section.
