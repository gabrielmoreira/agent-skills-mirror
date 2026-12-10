---
name: gas-design-layout-grids
description: Use for /gas-design-layout-grids. Use when structuring pages with column grids, CSS Grid templates, intrinsic layouts, and editorial or dashboard grids that adapt without breakpoint soup.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Layout grids

## Workflow

1. Choose the grid type from the content:
   - **Column grid** (4 mobile, 8 tablet, 12 desktop) for marketing and editorial pages.
   - **Modular grid** for galleries and dashboards (rows and columns of equal modules).
   - **Intrinsic layout** where components size themselves (`auto-fit`, `minmax`).
2. Set margins and gutters from the spacing scale.
3. Use CSS Grid named areas for page shells; use subgrid when children must align to the parent tracks.
4. Let content define breakpoints.

```css
.cards { display: grid; gap: 1.5rem; grid-template-columns: repeat(auto-fit, minmax(min(18rem, 100%), 1fr)); }

.shell {
  display: grid;
  grid-template-columns: 16rem 1fr;
  grid-template-areas: "nav main";
  min-height: 100dvh;
}
@media (max-width: 48rem) { .shell { grid-template-columns: 1fr; grid-template-areas: "main"; } }
```

## Rules

- Align to the grid, then break it on purpose for emphasis (`gas-design-art-swiss-style`).
- Content width for reading stays near 65ch even on a 12-column page.
- Visual order must match DOM order for keyboard and screen readers; avoid reordering with `order` or grid placement in ways that break reading.

## Checklist

- [ ] Grid type chosen from content
- [ ] Gutters and margins from tokens
- [ ] Intrinsic patterns before breakpoints
- [ ] DOM order matches visual order

## Sources

- MDN, CSS grid layout: https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_grid_layout
- Every Layout: https://every-layout.dev/
- Josef Muller-Brockmann (grid systems): https://en.wikipedia.org/wiki/Josef_M%C3%BCller-Brockmann
