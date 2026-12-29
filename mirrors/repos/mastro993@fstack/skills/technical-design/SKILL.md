---
name: technical-design
description: Use when the user asks to settle a technical decision before any code is written, not for a quick question about how to do something.
compatibility: Uses the domain-driven-design, spec-review, measure, and round-table skills from the same plugin when a decision calls for them, and offers the create-issues and implement skills for the build.
---

# Technical design

**Goal:** a decision on how the code will be shaped (data, types, signatures, boundaries) and why it beat the others. Change no file in the repository.

A calling skill's rules win over these.

1. Collect the constraints with their sources: the spec, the ADRs, the glossary, and today's code at `file:line`.
2. Shape the data first: the types, what is stored, and one owner for each piece of state.
3. When the code already settles the question, or one shape survives the constraints, that is the decision: cite it, with no alternatives and no ADR. Otherwise compare two or three shapes that differ in types, signatures, or boundaries against every constraint.
4. When only running it can tell, build a throwaway prototype in a scratch folder. Take numbers from the **measure** skill and boundaries, new modules, and aggregates from the **domain-driven-design** skill.
5. Send a decision that can't be undone (stored data, a public API, a migration) to the **spec-review** skill, and mention the **round-table** skill when strong alternatives remain. A break for a caller outside the repo is the user's choice: give options, costs, and your recommendation.
6. When there was a real alternative, draft an ADR for the build to write, in the project's format, else in the ADR format of the **domain-driven-design** skill, with the rejected shapes and any open question answered by your recommendation as an assumption. For an ADR it replaces, draft the change that marks it superseded too.

## Inside another workflow

Start from the caller's grounding, and hand back each decision with its reasons and its ADR's exact text or precedent, and any proposed glossary or context map changes.

**Reply:** the decision, the data shape, a short table of the shapes against the constraints, why the others lost, what a prototype or review showed, the path and exact text of the ADR and of any change to one it replaces, proposed glossary or context map changes, and an offer to file issues with the **create-issues** skill or build with the **implement** skill.
