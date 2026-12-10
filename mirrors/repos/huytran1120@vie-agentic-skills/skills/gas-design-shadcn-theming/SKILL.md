---
name: gas-design-shadcn-theming
description: Use for /gas-design-shadcn-theming. Use when restyling shadcn/ui to a brand: semantic CSS variables (background, foreground, primary, muted, ring, radius), OKLCH palettes, and light and dark themes that keep contrast.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Theming shadcn/ui

shadcn components read semantic CSS variables. Rebrand by changing variables, not by editing every component.

## The variable contract

Pairs: each surface has a foreground. `background/foreground`, `card/card-foreground`, `popover/popover-foreground`, `primary/primary-foreground`, `secondary/...`, `muted/muted-foreground`, `accent/...`, `destructive`, plus `border`, `input`, `ring`, `radius`, and chart and sidebar colors.

```css
:root {
  --radius: 0.625rem;
  --background: oklch(1 0 0);
  --foreground: oklch(0.15 0.02 260);
  --primary: oklch(0.55 0.2 265);
  --primary-foreground: oklch(0.98 0.01 265);
  --muted: oklch(0.96 0.01 260);
  --muted-foreground: oklch(0.45 0.02 260);
  --ring: oklch(0.55 0.2 265);
}
.dark {
  --background: oklch(0.15 0.02 260);
  --foreground: oklch(0.97 0.01 260);
  --primary: oklch(0.7 0.16 265);
  --primary-foreground: oklch(0.15 0.02 265);
}
@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
}
```

## Workflow

1. Pick the brand hue and build a ramp in OKLCH (`gas-design-color-oklch`).
2. Map ramp steps to the semantic variables for light, then dark. Dark is its own design, not an inversion (`gas-design-dark-theme`).
3. Check every pair for contrast: body text 4.5:1, large text and UI parts 3:1 (`gas-design-contrast`).
4. Set `--radius` once; components derive smaller radii from it.
5. Add new semantic tokens (for example `--success`) the same way: variable, dark value, `@theme inline` mapping.

## Pitfalls

- Using raw palette classes (`bg-blue-600`) inside components, which bypasses the theme.
- Changing `--primary` without its `-foreground`.
- Forgetting `--ring`, so focus rings stay the default color.

## Checklist

- [ ] Every surface variable has a matching foreground
- [ ] Contrast verified for each pair in both themes
- [ ] Components use semantic classes only
- [ ] New tokens mapped in `@theme inline`

## Sources

- shadcn/ui theming: https://ui.shadcn.com/docs/theming
- Tailwind CSS theme variables: https://tailwindcss.com/docs/theme
- MDN, oklch(): https://developer.mozilla.org/en-US/docs/Web/CSS/color_value/oklch
