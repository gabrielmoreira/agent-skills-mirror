---
name: gas-design-art-swiss-style
description: Use for /gas-design-art-swiss-style. Use when applying the Swiss International Typographic Style to web and product design: modular grids, flush-left sans-serif type, asymmetric balance, scale contrast, and objective imagery.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Swiss International Typographic Style

Developed in Switzerland in the 1950s and 1960s (Josef Muller-Brockmann, Armin Hofmann, Emil Ruder and others). Clarity and objectivity through grids and type.

## Rules to apply

1. **Modular grid** for everything; content aligns to columns and baseline (`gas-design-layout-grids`).
2. **Sans-serif type** (grotesques like Helvetica, Akzidenz, or modern equivalents), flush left, ragged right.
3. **Asymmetric balance**: large empty areas balanced by dense type blocks.
4. **Scale contrast**: very large headlines against small text; few sizes.
5. **Objective imagery**: photography over illustration, cropped deliberately.
6. **Color**: limited, often one strong accent (red) with black and white.
7. **Hierarchy through position and size**, not decoration.

```css
.swiss { display: grid; grid-template-columns: repeat(12, 1fr); column-gap: 1.5rem; }
.swiss h1 { grid-column: 1 / 9; font-size: clamp(3rem, 8vw, 8rem); line-height: 0.95; letter-spacing: -0.03em; }
.swiss .meta { grid-column: 10 / 13; font-size: 0.875rem; }
```

## Pitfalls

- Using Helvetica and calling it Swiss without a grid.
- Huge type that breaks at small screens; use clamp and test reflow.

## Checklist

- [ ] Modular grid defined and followed
- [ ] Flush-left sans-serif type
- [ ] Asymmetric layout with real white space
- [ ] Few sizes with strong contrast

## Sources

- International Typographic Style: https://en.wikipedia.org/wiki/International_Typographic_Style
- Josef Muller-Brockmann: https://en.wikipedia.org/wiki/Josef_M%C3%BCller-Brockmann
