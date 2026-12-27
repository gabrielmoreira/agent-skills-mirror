---
name: design
description: Decide how a change will be built, from an approved spec or a technical question, before any code is written.
disable-model-invocation: true
compatibility: Uses the domain-driven-design, spec-review, measure, and round-table skills from the same plugin when a decision calls for them, and offers the create-issues and implement skills for the build.
---

# Design

**Goal:** a decision on how the code will be shaped (data, types, signatures, boundaries) and why it beat the others. No production code.

fstack skills live at `../<name>/SKILL.md` from this file. A calling skill's rules win over these.

1. Collect the constraints with their sources: the spec, the ADRs, the glossary, and today's code at `file:line`.
2. Shape the data first: the types, what is stored, and one owner for each piece of state.
3. When the code already settles the question, or one shape survives the constraints, that is the decision: cite it, with no alternatives and no ADR. Otherwise compare two or three shapes that differ in types, signatures, or boundaries against every constraint.
4. When only running it can tell, build a throwaway prototype in a scratch folder. Take numbers from **measure** and boundaries, new modules, and aggregates from **domain-driven-design**.
5. Send a decision that can't be undone (stored data, a public API, a migration) to **spec-review**, and mention **round-table** when strong alternatives remain. A break for a caller outside the repo is the user's choice: give options, costs, and your recommendation.
6. When there was a real alternative, write an ADR in the project's format, else as [formats.md](../shape/references/formats.md) says, with the rejected shapes and any open question answered by your recommendation as an assumption. Link it from the spec, and mark an ADR it replaces as superseded.

## Inside another workflow

Start from the caller's grounding, and hand back each decision with its reasons and its ADR's exact text or precedent, for the caller to write, and any proposed glossary or context map changes.

**Reply:** the decision, the data shape, a short table of the shapes against the constraints, why the others lost, what a prototype or review showed, the ADR path, proposed glossary or context map changes, and an offer to file issues with **create-issues** or build with **implement**.
