---
name: gas-design-tailwind-v4-setup
description: Use for /gas-design-tailwind-v4-setup. Use when installing or upgrading to Tailwind CSS v4 (CSS-first config, @import, the Vite or PostCSS plugin, @source, @theme) or migrating a v3 tailwind.config.js.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Tailwind CSS v4 setup and migration

v4 moves configuration into CSS. There is usually no `tailwind.config.js`.

## New project

```bash
npm install tailwindcss @tailwindcss/vite   # or @tailwindcss/postcss for PostCSS setups
```

```ts
// vite.config.ts
import tailwindcss from '@tailwindcss/vite';
export default defineConfig({ plugins: [tailwindcss()] });
```

```css
/* app.css */
@import "tailwindcss";
@theme {
  --font-display: "Inter Variable", system-ui, sans-serif;
  --color-brand-500: oklch(0.62 0.19 260);
}
```

## Migrating from v3

1. Run the official upgrade tool on a clean branch: `npx @tailwindcss/upgrade`.
2. Read the diff. It rewrites the config into `@theme`, updates renamed utilities, and swaps `@tailwind` directives for `@import "tailwindcss"`.
3. Check the upgrade guide's list of changed defaults (border color, ring width, shadow and radius scale renames) against your screens.
4. Plugins load with `@plugin "..."` in CSS. A legacy JS config can still be loaded with `@config` while you migrate.
5. Content detection is automatic; add `@source "../packages/ui"` for files outside the default scan.

## Pitfalls

- Mixing v3 directives with v4 import.
- Classes built by string concatenation (`` `bg-${color}-500` ``) that the scanner cannot see. Map to full class names.
- Browser support: v4 targets modern browsers. Confirm the support matrix before upgrading a product with older targets.

## Checklist

- [ ] Single `@import "tailwindcss"` entry
- [ ] Theme in `@theme`, plugins in `@plugin`
- [ ] Upgrade tool diff reviewed screen by screen
- [ ] No dynamically built class names

## Sources

- Tailwind installation: https://tailwindcss.com/docs/installation
- Tailwind upgrade guide: https://tailwindcss.com/docs/upgrade-guide
- Detecting classes in source files: https://tailwindcss.com/docs/detecting-classes-in-source-files
- Functions and directives: https://tailwindcss.com/docs/functions-and-directives
