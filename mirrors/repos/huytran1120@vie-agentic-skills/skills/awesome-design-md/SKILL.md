---
name: awesome-design-md
description: "Use design-system examples from VoltAgent's awesome-design-md to write an original, project-owned DESIGN.md with semantic tokens, component rules, and checks for responsive and accessible UI."
category: design
tags: [design, design-system, design-md, frontend, accessibility]
risk: safe
license: MIT
author: Vie Agentic Skill contributors
source: local-original
source_repo: VoltAgent/awesome-design-md
source_revision: 2f5d1079d7401716c2fc6f49a7fa4e0974c28e61
source_path: README.md
---

# Write a project-owned DESIGN.md

Use this workflow when a product needs a small, reusable visual specification before an agent builds or restyles a screen. It is suitable for websites and app interfaces that already have a brand system or need a first set of design rules. The [VoltAgent reference collection](https://github.com/VoltAgent/awesome-design-md/tree/2f5d1079d7401716c2fc6f49a7fa4e0974c28e61/design-md) provides examples of how design rules can be documented. The VAS skill is a local runbook and includes its own template.

## 1. Gather project evidence

- Identify the target screen, audience, main task, and existing project design files. Read the current `DESIGN.md`, tokens, CSS, and component library where present.
- Choose a reference only if it answers a specific question, such as how to group tokens or describe variants. Pick patterns that suit the product, for example putting the primary action next to the information a person needs to decide.
- Keep the project's fonts, colors, copy, assets, and layout grounded in its own inputs and approved use rights. Avoid importing brand marks, source images, or exact external page layouts. Label missing tokens and unresolved decisions.

## 2. Write the specification

Use [the VAS starter template](references/project-design-template.md) as a checklist. Reuse current tokens before proposing new ones. For any new proposal, explain its purpose and mark the value as provisional.

1. State the product's main use and visual goals.
2. Map semantic names such as `surface`, `text`, `action-primary`, and `focus-ring` to the project's actual tokens. Add type roles, spacing, shape, and motion rules that affect the target screen.
3. Describe the normal, focus, disabled, loading, empty, and error states that users can reach. Define when the layout changes on a narrow viewport.
4. Record each inspiration source with a URL and the specific design decision it informed. Use project terminology so the rules remain useful when a reference repository changes.

## 3. Apply and verify

- Save or update the project's `DESIGN.md` in the location it already uses for design guidance. Preserve existing sections outside the request. If the user requested an audit, return suggested edits before editing.
- Pick one representative component or screen to test the spec. Inspect it at a narrow and a wide viewport. Check keyboard navigation, visible focus, text contrast, and reduced motion where motion is used.
- Identify the tested screen, evidence used, and any decisions still requiring approval. Keep design rules that can be checked on another screen.

## Example request

> Draft a DESIGN.md for our analytics dashboard using our current CSS tokens and component library. Use the linked examples to compare how they document spacing and states. Keep the dashboard's own style. Show which rules the current Filters panel already meets and what should change.

## Installation in VAS

```bash
./vas install awesome-design-md --target codex --mode link
```

Use `--target claude` for Claude Code. Installation copies or links this runbook and its template. Opening the upstream references needs network access; writing and using the local template does not.
