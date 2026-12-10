---
name: gas-design-shadcn-setup
description: Use for /gas-design-shadcn-setup. Use when adding shadcn/ui to a React project (Next.js, Vite, React Router, or similar) and you need init, components.json, aliases, and the first components installed correctly.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# shadcn/ui setup

shadcn/ui is not a dependency you import from npm. The CLI copies component source into your repo, and you own it.

## Workflow

1. Confirm the framework and Tailwind version in the repo (`package.json`, CSS entry). Current shadcn targets Tailwind v4 and React 19; older projects may still be on v3 configs.
2. Run the CLI from the app root:

```bash
npx shadcn@latest init
npx shadcn@latest add button card dialog input label
```

3. Read the generated `components.json`. It records style, base color, CSS file, aliases (`@/components`, `@/lib/utils`), and icon library. Commit it.
4. Check the `cn()` helper in `lib/utils` (clsx plus tailwind-merge).
5. Check the CSS file gained the theme variables (`:root`, `.dark`) and the Tailwind mapping.
6. Render one component on a page and verify light and dark.

## Working rules

- Treat `components/ui/*` as your code. Edit it, but keep upstream structure so later diffs are readable.
- Add components with the CLI, not by copying from the website by hand, so dependencies and registry metadata come along.
- Use `npx shadcn@latest diff` or re-add into a scratch branch to see upstream changes before updating.

## Pitfalls

- Path alias mismatch between `components.json` and `tsconfig.json`, so imports fail.
- Running init in a monorepo root instead of the app package.
- Mixing a v3 `tailwind.config.js` theme with v4 CSS-first config.

## Checklist

- [ ] `components.json` committed and aliases resolve
- [ ] Theme variables present in the global CSS
- [ ] One component renders in light and dark
- [ ] Components added via CLI

## Sources

- shadcn/ui installation: https://ui.shadcn.com/docs/installation
- shadcn/ui CLI: https://ui.shadcn.com/docs/cli
- components.json reference: https://ui.shadcn.com/docs/components-json
- Tailwind v4 notes for shadcn/ui: https://ui.shadcn.com/docs/tailwind-v4
