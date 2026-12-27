---
name: design-system
description: Create, audit, or consolidate a design system and its spec, and plan how to build it.
disable-model-invocation: true
compatibility: Works best with a question tool (AskUserQuestion or the harness's equivalent), the Mobbin MCP for inspiration, subagents for the codebase sweep, Node for the DESIGN.md linter, and gh or a tracker MCP for issues. Hands off to the create-issues and implement skills from the same plugin, and to chef for issues.
---

# Design system

**Goal:** a design system and its spec, agreed with the user and written down so another session can build it. No production code here.

fstack skills live at `../<name>/SKILL.md` from this file. A calling skill's rules win over these. The user owns the look; you own how it is built. With a confirmed proposal and a delivery pick, go straight to step 8.

- **Module**: one flat, self-contained folder or package with the tokens, components, tests, and README. Components take plain props, read tokens, test alone, and import nothing from the app. A new outside library is a question for the user.
- **Spec files**: `DESIGN.md` and the theme token files. You create a missing `DESIGN.md`; any other change waits for a yes.
- **Tier**: atom, molecule, or organism, noted in the doc comment and the README, never in folders.
- **Opportunity**: app code the module should absorb, with every `file:line`: *duplicate*, *scattered* (one pattern inlined and drifted), *reinvented* (the UI library has it), *loose* (generic, in a feature folder), *off-token* (a raw value).

1. **Ground**: the stack and UI libraries, the existing module and how much of the app uses it, every spec file, tests, lint, and ADRs. Use MECHANICAL agents in parallel.
2. **Critique** every component of an existing module: app imports, bypassed tokens, tiers in folders, inconsistent props, missing states, keyboard support, or labels, missing tests, extra dependencies, a stale README. Each with `file:line` and the change.
3. **Direction**, only when there are no tokens or the user wants a new look: [references/direction.md](references/direction.md).
4. **Spec**: read [references/design-md.md](references/design-md.md). Write a missing `DESIGN.md` at the root from the tokens, else the direction, else the values used most; compare an existing one with the tokens and code. Lint it. List each proposed spec change with its reason, and apply none.
5. **Hunt** opportunities in every UI file, by content, name, and import. For a request about one component, only its pattern.
6. **Design** the module's place, how tokens reach the code, the catalog (tier, props, variants, tokens, what it absorbs, what it composes), the README outline ([references/formats.md](references/formats.md#readme)), and the slices: tokens, atoms, molecules, organisms, each with tests, migrated call sites, checks, and dependencies. Extend the project's UI library first. Leave an opportunity out only with a reason.
7. **Confirm** in about 600 words: what exists, the critique, the direction, each spec change, the opportunities (counts, worst offenders, the properties that drift), the catalog under **Atoms**, **Molecules**, and **Organisms**, and the slices. Then ask in one round: is this right; apply each spec change or not; and deliver as a plan, issues, or both. Wait.
8. **Deliver.** Apply the approved spec changes, then follow [references/handoff.md](references/handoff.md) for their pick.

**Reply:** step 7's message, then what the handoff asks for.
