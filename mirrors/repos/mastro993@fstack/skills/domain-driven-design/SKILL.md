---
name: domain-driven-design
description: 'Settle a project''s shared language and decide its module and service boundaries.'
disable-model-invocation: true
compatibility: Works best with a question tool (AskUserQuestion or the harness's equivalent), subagents for mapping the code, and a harness that renders Mermaid. Hands off to the shape, recap, and implement skills from the same plugin.
---

# Domain-driven design

**Goal:** one shared language and clear module boundaries, written into the repository, with no more structure than each part earns.

fstack skills live at `../<name>/SKILL.md` from this file. A calling skill's rules win over these. The user is the domain expert: they own the words, the rules, and what makes the product worth building. You own the model.

Write the glossary and the context map only after the user approves their exact text. With nobody to answer, leave both as they are and put the changes in the reply.

Depth, per subdomain: **full** (its own context, aggregates, events, hexagonal), **light** (a glossary, value objects, rules kept out of the UI), or **buy** (a library or service behind an adapter).

## Inside another workflow

Run only the part the caller needs, and hand back to it. **Language**: [references/language.md](references/language.md), its questions joining the caller's round. **Architecture**: steps 1 and 3 to 6, reusing its grounding; return the exact text of the ADRs, for the caller to write, and the depths, contexts, architecture, and aggregates with their reasons. Return glossary and context map changes as proposals.

## Steps

Draft steps 2 to 6, then ask what only the expert knows and would change a term, boundary, or aggregate, in one round of at most five, with the draft. Ask with concrete scenarios and your recommendation first: "A sprint's committed items and the backlog disagree for a few seconds. Does anything go wrong?" Once they answer, confirm the model with **recap**, with the glossary and context map text, unless the calling skill does it later, then write the files.

1. **Ground**: the glossary, context map, every ADR, and docs; how modules are grouped and named; where rules live; external models coming in; shared tables; wide transactions. Judge the code against [references/review.md](references/review.md), with `file:line`.
2. **Language**: [references/language.md](references/language.md). A word with two right meanings goes to step 4.
3. **Investment**: classify each subdomain as core, supporting, or generic for the business, not the app, and give it a depth. Full only for a core one with complex, changing, or disputed rules. Most are light; say so.
4. **Boundaries**: [references/strategic.md](references/strategic.md). One context per subdomain, split where a term has two meanings or teams collide. Each owns its data and says what it doesn't own; each relationship has a direction, pattern, and style; each external model has a translator. A context is a module unless an ADR gives the reason for a service.
5. **Architecture**: [references/architecture.md](references/architecture.md). Hexagonal for full, the simplest layering for light. CQRS, event sourcing, and any change to the project's architecture need an ADR.
6. **Model**, full depth only: [references/tactical.md](references/tactical.md). Group only what one invariant must change together. Each aggregate names its invariants, references others by identity, and lists its events. Check it against review.md.
7. **Record**, in the project's places, else as [references/formats.md](references/formats.md) says: `GLOSSARY.md`, `docs/context-map.md` with a Mermaid diagram, and an ADR where a real alternative existed. Write no production code.

**Reply**, in about 800 plain words, explaining DDD terms once: Language (terms and code names to change), Map, Architecture, Model, Findings worst first with `file:line` and the change, Kept light, the glossary and context map text to approve (outside the 800 words), Files; then an offer of **shape**, or **implement** in a new session.
