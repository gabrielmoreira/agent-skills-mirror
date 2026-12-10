---
name: gas-design-gestalt
description: Use for /gas-design-gestalt. Use when grouping and separating interface elements with Gestalt principles (proximity, similarity, common region, continuity, closure, figure-ground) instead of extra borders and boxes.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Gestalt principles in UI

People perceive groups before they read. Use that.

| Principle | Interface use |
|---|---|
| Proximity | Items close together read as a group. Put labels near their fields, not equidistant between two |
| Similarity | Same color, shape, or size implies the same function. Links look alike; buttons look alike |
| Common region | A shared background or card groups items. Use it when proximity alone is not enough |
| Continuity | Aligned items read as a sequence (steps, timelines) |
| Closure | People complete partial shapes; carousels can show a cut-off next item to signal more |
| Figure-ground | Modals and popovers need clear separation from what is behind them (scrim, elevation) |
| Common fate | Elements that move together belong together; use it in animation |

## Workflow

1. Screenshot the screen and outline the groups you intend.
2. Remove borders and see if the groups survive with spacing alone.
3. Add common region (background) only where needed.
4. Make similar things look similar and different things look different. Two styles for one function is a bug.

## Pitfalls

- A label equally far from two inputs.
- Boxes inside boxes inside boxes.
- A non-clickable element styled like a link.

## Checklist

- [ ] Groups survive without borders
- [ ] One visual style per function
- [ ] Overlays separated from background

## Sources

- Nielsen Norman Group, Proximity Principle: https://www.nngroup.com/articles/gestalt-proximity/
- Nielsen Norman Group, Similarity Principle: https://www.nngroup.com/articles/gestalt-similarity/
- Gestalt psychology overview: https://en.wikipedia.org/wiki/Gestalt_psychology
