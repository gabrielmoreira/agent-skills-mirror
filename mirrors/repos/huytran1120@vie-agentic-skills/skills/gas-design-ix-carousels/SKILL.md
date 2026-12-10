---
name: gas-design-ix-carousels
description: Use for /gas-design-ix-carousels. Use when someone asks for a carousel or slider: decide if it is the right pattern, then build it with visible controls, no fast autoplay, pause, and the APG carousel semantics.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Carousels

Carousels often hide content: most users see only the first slide. Prefer a grid or a scrollable row when you can.

## If you build one

- **Visible previous and next controls** and slide indicators, large enough to hit.
- **Autoplay** only if necessary; slow, pausing on hover and focus, with a visible pause button (WCAG 2.2.2).
- **Show a peek** of the next item so people know there is more (`gas-design-gestalt` closure).
- **Content of each slide** stands alone; do not split one message across slides.
- **Semantics**: follow the APG carousel pattern (region with a label, slides as groups with "1 of 5" labels, live region off during autoplay).
- **Touch**: swipe plus buttons; CSS scroll snap works for simple cases.

```css
.row { display: grid; grid-auto-flow: column; grid-auto-columns: 80%; overflow-x: auto; scroll-snap-type: x mandatory; gap: 1rem; }
.row > * { scroll-snap-align: start; }
```

## Checklist

- [ ] Alternatives considered
- [ ] Visible controls and indicators
- [ ] No autoplay, or pausable and slow
- [ ] APG semantics

## Sources

- WAI-ARIA APG, Carousel Pattern: https://www.w3.org/WAI/ARIA/apg/patterns/carousel/
- Nielsen Norman Group, Designing Effective Carousels: https://www.nngroup.com/articles/designing-effective-carousels/
