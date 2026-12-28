---
name: shape-ux
description: Help the user settle how a product, screen, or flow should work and look, through questions and prototypes.
disable-model-invocation: true
compatibility: Works best with the Mobbin MCP, subagents, and a harness that renders HTML inline in the chat (T3 Code's html_render); otherwise opens the prototypes in the browser. Hands off to the domain-driven-design, recap, create-issues, implement, and implement-issues skills from the same plugin.
---

# Shape the UX

**Goal:** the user's doubts about the UX settled through prototypes, with a handoff an engineer can build from alone.

fstack skills live at `../<name>/SKILL.md` from this file. A calling skill's rules win over these. The user decides UX and behavior; you decide architecture.

`OUT` holds what lasts: `<project>/.shape-ux/<YYYYMMDD>-<slug>/`, with `.shape-ux/` added to the file `git rev-parse --git-path info/exclude` prints. `RUN` holds working files: the harness's scratchpad, else `OUT`. An **area** is one screen, component, or flow; a **variant** is one structural answer for it. Give subagents this file's path and their part, `decisions.md`, and `references.md`: one for research, one per prototype, and a fresh one for the checks.

1. **Map** what each affected screen does today, its rules and data, the components, tokens, icons, and glossary, before asking anything. Screenshot the app when you can start it. List what conflicts or is open in `RUN/decisions.md`.
2. **Interview**, asking only what would change the design, and proposing to split it into rounds when that takes more than about 15 questions. Ask about behavior, rules, scope, and edge cases, starting from what the user is unsure about. Leave layout to the prototypes, and don't ask about architecture. Name what the user will notice, put your recommendation first, and say when an option changes today's behavior. With little to go on, also ask who uses it, the main action, realistic volumes, constraints, and what is out of scope. Settle domain words with **domain-driven-design**'s language part. Keep the answers as numbered decisions; restate them for confirmation when any was free text.
3. **Gather inspiration**, during step 1 when the screens are already named: at least two references per area in `RUN/references.md`, with link, image, and what it lends.
   - Mobbin (look its tools up first): `search_screens`, `search_flows`, or `search_sections`, by pattern and kind of app. Show an `ai_usage_notice` word for word. It has web and iOS only; say when they stand in for another platform.
   - Without it, ask the user where to look: their links, apps they admire, galleries, or a web search.
4. **Pick a direction**, only when there is no component library or theme, or the user wants a new look. Show two or three that differ in structure, each with a name, a one-line thesis, linked references, and its trade-off, on one board (`RUN/directions.html`). Ask them to pick or mix, and wait.
5. **Prototype** each area as `RUN/<area>.html`, with 2 to 4 variants, as [references/prototyping.md](references/prototyping.md) says, and check each with its Review checklist before showing it. Every variant obeys the decisions.
6. **Let the user pick.** Render the prototypes without describing them. Reply with what they can't show (**Things to weigh**), the paths, and a one-line prompt: "1. Library: A popover · B side panel". Add a mix or change as a new letter, and ask again until each area has a pick. Record it in `decisions.md` and in `<body data-first-variant>`. Then confirm the decisions, picks, and exact glossary changes together with **recap**, unless the calling skill does it later.
7. **Hand off.** Copy the approved files to `OUT`. In the project's own format, else `OUT/spec.md`, write: the decisions and picks in words with a screenshot; each state and its trigger; each element's project component; each token, or **new**; every string, icon, and aria-label; interactions with keyboard and focus; the exact text of the approved glossary changes, for the build to write; open questions. `OUT` is local, so nothing may depend on it. File issues with **create-issues** when the project uses them, with the area's screenshot.

Ask before creating a component or icon that doesn't exist.

**Reply:** the paths or links, a three-line summary, and whether to build it now with **implement**, or with **implement-issues** when issues were filed.
