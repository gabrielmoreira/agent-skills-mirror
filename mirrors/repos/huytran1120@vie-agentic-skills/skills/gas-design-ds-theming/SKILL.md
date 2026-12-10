---
name: gas-design-ds-theming
description: Use for /gas-design-ds-theming. Use when one design system must serve several themes or brands (light and dark, white-label, sub-brands, high contrast) through semantic token modes without forking components.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Theming and multi-brand

## Workflow

1. **Components consume semantic tokens only** (`gas-design-ds-tokens`).
2. **Define modes** as sets of semantic values: `light`, `dark`, `brand-b-light`, `high-contrast`.
3. **Switch at a root** with a class or data attribute; nested themes for sections (a dark hero on a light page).

```css
[data-theme="brand-b"] { --primary: oklch(0.6 0.18 150); --radius: 0.25rem; --font-display: "Fraunces", serif; }
[data-theme="brand-b"].dark { --primary: oklch(0.75 0.14 150); }
```

4. **Allow structural tokens** too (radius, font family, density), not only color.
5. **Test each theme** with visual regression and contrast checks.
6. **Respect user preferences**: `prefers-color-scheme`, `prefers-contrast`, forced colors mode.

## Checklist

- [ ] No raw values in components
- [ ] Modes defined and switchable at any root
- [ ] Each theme passes contrast and visual tests
- [ ] Forced colors and high contrast checked

## Sources

- shadcn/ui theming: https://ui.shadcn.com/docs/theming
- Material Design 3, Design tokens: https://m3.material.io/foundations/design-tokens/overview
- MDN, prefers-color-scheme: https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-color-scheme
