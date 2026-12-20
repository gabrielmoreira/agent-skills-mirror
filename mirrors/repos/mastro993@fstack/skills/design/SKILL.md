---
name: design
description: Decide how a change will be built, from an approved spec or a technical question, before any code is written.
disable-model-invocation: true
compatibility: Follows the how, domain-driven-design, spec-review, measure, and round-table skills from the same plugin, and offers the create-issues and implement skills for the build.
---

# Design

Turn an approved spec or a technical design question into a **decision**: the **shape** the code will take (its data, types, signatures, and module boundaries) and the reasons it beat the other shapes. It runs before any production code exists; the build belongs to the implement skill. The work lives in a scratch folder (`mktemp -d`); the repo gets only records: ADRs (short decision records), the context map when a boundary moves, and the spec's link to them. When another skill calls this one, its rules win for scope and the reply.

Other fstack skills this one names live at `../<name>/SKILL.md` from this file; load them from there.

This skill is [DEEP](../chef/roles.md) work: every slice of the build inherits the shape. When the DEEP role resolves to a model other than yours or an effort above yours, hand this skill to a DEEP agent; otherwise run it in this session.

## Steps

1. **Trace** every system the change touches: reuse the map the caller hands over, else read `../how/SKILL.md` from this file and follow it. Collect the **constraints**, each with its source: the spec's decisions and acceptance checks, the ADRs, the glossary, the stack, and the existing architecture. Done when every touched system is on the map with `file:line` and every constraint names its source.

2. **Data shape.** Before any logic, name the core types, the stored shape, and the one **owner** of each piece of state, putting the rules in a structure (a state machine, a typed model, a lookup table) over conditionals spread across files, as `../chef/references/data-shape-first.md` describes. Done when every piece of state the change reads or writes has a type, a place it is stored, and an owner.

3. **Sketch and pick.** When a **precedent** in the code settles the question, or only one shape survives the constraints, that shape is the decision: cite what settles it at `file:line` and go to step 5, with no prototypes and no ADR. When the design can't be undone, such as a stored data format, a public API, or a migration, sketch and pick through `../round-table/SKILL.md`: the question, the trace, the constraints, the data shape, and the pick rule below are its brief, each seat sketches a shape, and its result and note give the pick and the table. Otherwise sketch two or three shapes that differ in types, signatures, or module boundaries (a shape that differs only in names is the same shape), and compare each against every constraint. When the comparison turns on how the shapes behave when run, prototype first, as below. Pick the shape by the **pick rule**: each piece of state has one owner and each task has one way to do it, judged by `../chef/references/end-state.md` and `../chef/references/subtract-before-you-add.md`. Done when a table sets every shape against every constraint and the pick says why it won and why not each other shape.

4. **Boundaries.** When the pick adds a module, service, or context, draws or moves a boundary, or changes an aggregate (records that one rule must change together), follow the architecture part of `../domain-driven-design/SKILL.md` as its "Inside another workflow" section says, with this trace as its grounding; it writes the context map and its ADRs. Done when every module, context, or boundary the pick adds or touches has domain-driven-design's answer, or the pick touches none.

5. **Write** the design to `design.md` in the scratch folder: the question, the constraints, the data shape, the shapes with the comparison table, the pick with why and why not, and the prototype observations. Done when every part that applies is in the file.

6. **Review.** Hand `design.md` to the spec-review skill (`../spec-review/SKILL.md`) with the spec and ADRs as criteria. Fix each finding in the design, or carry it to the reply. Done when spec-review has answered and every finding is fixed or listed for the reply.

7. **Record and reply.** When a real alternative existed, write an ADR in the project's ADR location and format, else the ADR section of `../feature-design/references/formats.md`, with the rejected shapes under Considered. When it replaces an earlier ADR, mark that one superseded and link both ways. When the input was a spec file in the repo, link the ADR from the spec's Design section. Done when the ADR is written and linked (or the reply names the precedent that made it unneeded), `git status` shows only records changed (ADRs, the context map, the spec's link) and no code, and the reply below is sent.

## Prototypes

For a technical question the code has no precedent for, where the answer depends on how it behaves when run: build two or three throwaway prototypes in the scratch folder behind one **switcher** (one flag, argument, or environment variable picks the variant), run and observe each, and recommend one, as the prototype rule in `../chef/references/experience-first.md` says. Speed beats code quality here. When a number decides, take it from the measure skill (`../measure/SKILL.md`). Delete the prototypes once their observations are in `design.md`; the real build goes to implement. A question about screens or UX belongs to the ux-brainstorm skill.

## Inside another workflow

Called by another skill (such as feature-design's step 4), run steps 1 to 4 with the caller's grounding as step 1's start, prototypes when needed, and step 7's ADRs; the caller owns its spec, links the ADRs from it, and runs its own review. When a precedent settles a decision in step 3, hand it back with what settles it at `file:line` instead of going on to step 5. Hand back each technical decision with its reasons and its ADR path. That hand-back is the whole reply: the caller's go already counts, and the caller decides what comes next.

## Reply

Plain words. Lead with the decision. Then the data shape, the shapes compared in a short table with why the pick won and why not the others, the prototype observations when there were any, spec-review's outcome, the ADR path, and the offer of the next step: issues for the build with the create-issues skill (`../create-issues/SKILL.md`), or the build itself with the implement skill (`../implement/SKILL.md`). Start either when the user says go. For example:

**Decision:** an invite carries one `status` field (`pending`, `accepted`, `expired`, `revoked`), changed only by `transition()` in `src/invites/invite.ts`; expiry is checked against `expires_at` when the invite is opened, so no background job is needed.

**Data shape:** `Invite { id, teamId, email, status, expiresAt }`, one row in `invites`. The invites module owns `status`; the teams module owns membership and adds the member when `transition()` returns `accepted`.

| Shape | One owner per state | Spec checks 3 and 4 | Cost |
| --- | --- | --- | --- |
| Status field and `transition()` (picked) | yes | pass | one migration |
| `accepted` and `revoked` flags | no: three handlers set them | check 4 fails | none now |
| Event log, status derived from it | yes | pass | a new table and replay code |

**Why not the others:** the flags let an invite be accepted and revoked at once, which decision 4 rules out; the event log adds a table and replay code for a record with four states.

**Review:** spec-review found one gap, now fixed: the design had no answer for an invite sent again after it expired. Sending again now creates a new invite and revokes the old one.

**ADR:** `docs/adr/0012-invite-status-field.md`, linked from the spec's Design section.

**Next:** want issues for the build with the create-issues skill, or should I start it with the implement skill?
