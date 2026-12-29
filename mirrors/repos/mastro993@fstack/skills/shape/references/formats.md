# File formats

The project's own location, numbering, and template win. Create a file only when there is something to write.

## Glossary: `GLOSSARY.md`

One entry per term, with a section per bounded context once there are several:

```md
**Renew**:
Push a loan's due date back by one loan period; allowed once, and not while a hold waits.
_Code_: `loan.renew()` · _Avoid_: extend
```

One or two sentences on what it is in the domain, the type, method, or event that carries it, and the words not to use.

## ADR: `docs/adr/NNNN-slug.md`

Numbered after the highest existing one. A title that states the decision, then one to three sentences: the context, the decision, and why. Add **Considered** for rejected options worth remembering, above all the ones the user turned down, and a status only when it isn't simply accepted: `superseded by [NNNN](…)` on the old record, `supersedes [NNNN](…)` on the new one.

## Spec

```md
# {Feature name}

## Problem
Who has it, what happens today, and the evidence.

## Outcome
What success looks like for the user, and how we will know.

## Scope
In, and explicitly out.

## Behavior
The numbered decisions as rules, then each flow step by step: what the user does, what they see,
and every state (first use, empty, loading, error, limits). Edge cases with the agreed result.

## Domain
The terms the feature relies on, each with its definition from the glossary or the proposed one.

## UX
Screens or surfaces touched, with the mockup, diagram, or prototype path that settled each choice.

## Design
How it is built, in plain words, with a diagram of the parts. Data that is added or changed,
interfaces, and how it rolls out. Each technical decision in one line, naming its ADR.

## Assumptions
What was decided without asking, and what would change if it is wrong.

## Acceptance
Checks that prove the feature works, written so a test or a person can run them.

## Slices
In implementation order. Each: what it delivers end to end, its acceptance checks, and what it
depends on.

## Docs
What the build writes, each with its path and the slice that writes it: the exact text of new and
changed ADRs, glossary and context map entries, `DESIGN.md`, and `SECURITY.md`, and what to change
in any other page. Mark glossary and context map changes the user hasn't approved **proposed**.

## Open questions
Ideally none. Anything here blocks the slice that needs it.
```

Use the glossary's terms throughout, and name ADRs instead of repeating their reasoning.
