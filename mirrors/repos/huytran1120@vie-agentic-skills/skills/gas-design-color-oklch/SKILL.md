---
name: gas-design-color-oklch
description: Use for /gas-design-color-oklch. Use when generating color ramps and themes in OKLCH for even perceived lightness, consistent hover states, color-mix() tints, and wide-gamut displays.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Palettes in OKLCH

OKLCH describes color as Lightness, Chroma, and Hue, in a space designed so equal lightness steps look equally different. Ramps built this way behave predictably across hues.

## Workflow

1. Fix the hue (H) for the brand.
2. Choose lightness stops for the ramp, for example L = 0.98, 0.95, 0.90, 0.82, 0.72, 0.62, 0.52, 0.44, 0.36, 0.28, 0.20.
3. Set chroma (C) per stop: lower at the extremes, highest near the middle. Reduce chroma where the color would leave the sRGB gamut, or provide a `@media (color-gamut: p3)` variant.
4. Repeat with the same L stops for other hues so step 600 of every hue has similar contrast against white.
5. Derive states with `color-mix()` or a fixed L delta instead of hand-picking.

```css
:root {
  --brand-50:  oklch(0.98 0.02 265);
  --brand-500: oklch(0.62 0.19 265);
  --brand-700: oklch(0.44 0.15 265);
  --brand-hover: color-mix(in oklch, var(--brand-500), black 10%);
  --brand-subtle: color-mix(in oklch, var(--brand-500) 12%, transparent);
}
```

## Pitfalls

- Equal HSL lightness values that look very different (yellow versus blue).
- High-chroma values that clip on sRGB screens.
- Assuming OKLCH lightness equals WCAG contrast. It helps, but always measure contrast.

## Checklist

- [ ] Same L stops across hues
- [ ] Chroma tapered and gamut-checked
- [ ] States derived, not hand-picked
- [ ] Contrast measured for text pairs

## Sources

- MDN, oklch(): https://developer.mozilla.org/en-US/docs/Web/CSS/color_value/oklch
- MDN, color-mix(): https://developer.mozilla.org/en-US/docs/Web/CSS/color_value/color-mix
- OKLCH color picker: https://oklch.com/
- Tailwind colors (OKLCH palette): https://tailwindcss.com/docs/colors
