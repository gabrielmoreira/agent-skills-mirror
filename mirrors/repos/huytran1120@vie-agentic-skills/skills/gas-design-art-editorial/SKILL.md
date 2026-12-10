---
name: gas-design-art-editorial
description: Use for /gas-design-art-editorial. Use when designing editorial and long-form layouts on the web: magazine-style grids, typographic hierarchy, pull quotes, image and caption systems, drop caps, and reading comfort.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Editorial design on the web

## Workflow

1. **Reading column** at 60 to 75 characters; wider grid for images and pull quotes to break out of (`gas-design-tailwind-typography`).
2. **Hierarchy**: kicker, headline, deck (subhead), byline, body. Each with a distinct role in the type scale (`gas-design-type-scale`).
3. **Grid with breakouts**: content, wide, and full-bleed tracks.

```css
.article { display: grid; grid-template-columns: [full-start] minmax(1rem, 1fr) [wide-start] minmax(0, 8rem) [content-start] min(65ch, 100% - 2rem) [content-end] minmax(0, 8rem) [wide-end] minmax(1rem, 1fr) [full-end]; }
.article > * { grid-column: content; }
.article > .wide { grid-column: wide; }
.article > .full { grid-column: full; }
```

4. **Images**: consistent caption style and credit, real alt text, aspect ratios set to avoid layout shift.
5. **Pull quotes** that repeat text are hidden from screen readers or marked as presentational to avoid double reading.
6. **Details**: hanging punctuation where supported, real quotes and dashes, old-style figures in body text if the font has them.

## Checklist

- [ ] Reading measure 60 to 75 characters
- [ ] Hierarchy roles defined
- [ ] Breakout grid
- [ ] Captions, credits, alt text, aspect ratios

## Sources

- Butterick, Practical Typography: https://practicaltypography.com/
- MDN, CSS grid layout: https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_grid_layout
