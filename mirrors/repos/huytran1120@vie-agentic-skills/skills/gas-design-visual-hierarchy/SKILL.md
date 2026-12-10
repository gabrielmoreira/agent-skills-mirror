---
name: gas-design-visual-hierarchy
description: Use for /gas-design-visual-hierarchy. Use when a screen feels flat or busy and you need to rank content and apply size, weight, color, contrast, position, and space so the eye lands on the right thing first.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Visual hierarchy

Hierarchy tells people what matters, in what order, without reading everything.

## Workflow

1. **Rank the content.** Write the order: 1 the one thing (headline or primary number), 2 the action, 3 supporting info, 4 metadata.
2. **Assign levers per rank.** Use few levers, strongly:
   - Size and weight for rank 1.
   - Color and contrast for the action (one accent color for the primary action).
   - Lower contrast (muted foreground) for metadata.
   - Position: top and left get read first in left-to-right languages.
   - Space: more space around more important items.
3. **Squint test.** Blur the screenshot (or squint). The blobs that remain should match your ranking.
4. **Remove competitors.** If two things shout, demote one. Borders and boxes are often unnecessary; space groups too (`gas-design-gestalt`).
5. **Check scanning patterns.** Text-heavy pages are often scanned in an F-shape; put the information-carrying words first in headings and list items.

## Rules of thumb

- De-emphasize by lowering contrast, not by shrinking text below legibility.
- One primary button per view.
- Use 2 or 3 text colors (foreground, muted, accent), not 8 grays.

## Pitfalls

- Everything bold.
- Labels as loud as values in data displays.
- Decorative elements with more contrast than content.

## Checklist

- [ ] Content ranking written down
- [ ] Squint test matches the ranking
- [ ] One primary action per view
- [ ] Metadata visibly quieter than content

## Sources

- Nielsen Norman Group, Visual Hierarchy in UX: https://www.nngroup.com/articles/visual-hierarchy-ux-definition/
- Nielsen Norman Group, F-Shaped Pattern: https://www.nngroup.com/articles/f-shaped-pattern-reading-web-content/
