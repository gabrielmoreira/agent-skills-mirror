---
name: gas-design-tailwind-dark-mode
description: Use for /gas-design-tailwind-dark-mode. Use when adding dark mode with Tailwind v4: system preference versus a class toggle, @custom-variant, semantic tokens, color-scheme, and avoiding a flash of the wrong theme.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Dark mode in Tailwind v4

## Choose the trigger

- **System only:** default `dark:` uses `prefers-color-scheme`. No code.
- **User toggle:** override the variant to follow a class or data attribute:

```css
@import "tailwindcss";
@custom-variant dark (&:where(.dark, .dark *));
```

## Prefer semantic tokens over `dark:` everywhere

```css
:root { --surface: oklch(0.99 0 0); --text: oklch(0.2 0.02 260); color-scheme: light; }
.dark { --surface: oklch(0.17 0.02 260); --text: oklch(0.95 0.01 260); color-scheme: dark; }
@theme inline { --color-surface: var(--surface); --color-text: var(--text); }
```

Components then use `bg-surface text-text` and switch automatically. Reserve `dark:` for real exceptions (an image that needs a different treatment).

## Avoid the flash

Set the class before first paint with a tiny inline script in `<head>` that reads the stored choice or `matchMedia('(prefers-color-scheme: dark)')`. Frameworks have helpers (for example `next-themes`).

## Rules

- Offer three choices: light, dark, system.
- Set `color-scheme` so form controls and scrollbars match.
- Re-check contrast in dark; mid-gray text that passes on white often fails on near-black (`gas-design-dark-theme`).

## Checklist

- [ ] Trigger chosen (system or class) and documented
- [ ] Semantic tokens switch, components unchanged
- [ ] No flash of the wrong theme on load
- [ ] `color-scheme` set per theme

## Sources

- Tailwind dark mode: https://tailwindcss.com/docs/dark-mode
- MDN, color-scheme: https://developer.mozilla.org/en-US/docs/Web/CSS/color-scheme
- MDN, prefers-color-scheme: https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-color-scheme
- shadcn/ui dark mode with Next.js: https://ui.shadcn.com/docs/dark-mode/next
