---
name: gas-design-start
description: Use for /gas-design-start. Use when starting any frontend or design task in an existing app: read the stack and design system already in place, pick the right sub-pack, and route to two or three skills instead of loading the whole design category.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Start here: design and frontend router

## Step 1, read what exists (5 minutes)

```bash
cat package.json | rg -i '"(react|next|vite|tailwindcss|@radix-ui|@base-ui|class-variance-authority|three|@react-three|motion|framer-motion|storybook)'
ls components.json tailwind.config.* 2>/dev/null
rg -l '@theme|--primary|--background' --glob '*.css' | head
```

Write down: framework, styling (Tailwind version, CSS modules), component library (shadcn, Radix, MUI), tokens location, 3D libraries, test setup.

## Step 2, route

| The task is about | Open |
|---|---|
| Component structure, state, effects, server components | `react/ENGAGE.md` |
| shadcn components, theme, registry | `shadcn/ENGAGE.md` |
| Tailwind setup, tokens, responsive, states | `tailwind/ENGAGE.md` |
| Hierarchy, type, color, spacing, layout | `gui-visual/ENGAGE.md` |
| Apple platforms or Apple-quality controls and buttons | `apple-hig/ENGAGE.md` |
| A specific interaction pattern (forms, dialogs, drag, motion) | `interaction/ENGAGE.md` |
| Three.js, R3F, WebGPU, 3D sites | `3d-web/ENGAGE.md` |
| Brand look, art direction, movements | `art-design/ENGAGE.md` |
| Architecture principles applied to UI | `architecture-design/ENGAGE.md` |
| Research, usability, accessibility, ethics | `human-centered/ENGAGE.md` |
| Tokens, components API, docs, governance | `design-systems/ENGAGE.md` |

## Step 3, stay in their system

- Use the existing tokens and components first. Do not add a second component library.
- If the system is missing something, extend it the system's way (`gas-design-shadcn-customize`, `gas-design-tailwind-theme-tokens`).
- Before shipping, run `gas-design-critique`.

## Checklist

- [ ] Stack and design system written down
- [ ] Two or three skills chosen from the routers
- [ ] Changes use the existing tokens and components
- [ ] Critique pass done before shipping

## Sources

- React docs, Thinking in React: https://react.dev/learn/thinking-in-react
- Nielsen Norman Group, 10 Usability Heuristics: https://www.nngroup.com/articles/ten-usability-heuristics/
