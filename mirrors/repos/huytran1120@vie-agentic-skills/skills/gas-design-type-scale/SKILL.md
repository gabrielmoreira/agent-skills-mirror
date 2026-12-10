---
name: gas-design-type-scale
description: Use for /gas-design-type-scale. Use when defining a typographic scale (sizes, line heights, weights, measure) for an interface, including fluid type with clamp() and roles mapped to tokens.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Type scale and rhythm

## Workflow

1. **Choose a base size** for body text: 16 px is a sane web default; data-dense UIs may use 14 px for secondary text but keep body at 16.
2. **Pick a ratio** for steps (for example 1.2 for dense product UI, 1.25 to 1.333 for marketing). Generate 6 to 8 steps.
3. **Map steps to roles**, not to h1-h6: `display`, `title`, `heading`, `body`, `label`, `caption`. Components use roles.
4. **Line height** shrinks as size grows: about 1.5 for body, 1.2 to 1.3 for headings, 1 to 1.1 for display.
5. **Measure:** 45 to 75 characters per line for body.
6. **Fluid sizes** for large steps with `clamp()` so headings scale between viewport sizes without extra breakpoints.

```css
@theme {
  --text-body: 1rem;        --text-body--line-height: 1.5;
  --text-heading: 1.25rem;  --text-heading--line-height: 1.3;
  --text-title: clamp(1.5rem, 1.2rem + 1.2vw, 2rem);
  --text-display: clamp(2.25rem, 1.5rem + 3vw, 3.75rem); --text-display--line-height: 1.05;
}
```

## Rules

- Use rem so user font settings apply.
- Two weights often suffice (regular and semibold); a third for display.
- Use tabular figures for numbers that line up (`font-variant-numeric: tabular-nums`).
- Mix fluid `vw` with a rem term in `clamp()` so zoom still enlarges text.

## Checklist

- [ ] Base size, ratio, and roles documented
- [ ] Line height per role
- [ ] Body measure 45 to 75 characters
- [ ] Fluid steps keep a rem term

## Sources

- Butterick, Practical Typography: https://practicaltypography.com/
- Material Design 3, Typography: https://m3.material.io/styles/typography/overview
- Utopia fluid type and space calculators: https://utopia.fyi/
- MDN, clamp(): https://developer.mozilla.org/en-US/docs/Web/CSS/clamp
