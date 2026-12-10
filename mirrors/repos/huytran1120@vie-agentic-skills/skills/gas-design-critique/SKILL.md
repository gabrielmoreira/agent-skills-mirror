---
name: gas-design-critique
description: Use for /gas-design-critique. Use when reviewing a finished screen or PR for design quality before shipping: hierarchy, consistency, states, accessibility, responsiveness, motion, and copy, with severity-ranked findings.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Design critique pass

Run this before calling UI work done. Look at real screenshots at mobile and desktop widths, light and dark.

## Passes

1. **Hierarchy**: squint test; one primary action (`gas-design-visual-hierarchy`).
2. **Consistency**: tokens only, one component per job, spacing on the scale (`gas-design-spacing-system`).
3. **States**: empty, loading, error, success, disabled, long text (`gas-design-ix-feedback-states`).
4. **Accessibility**: contrast, focus visible, keyboard path, labels, target size (`gas-design-hcd-wcag`).
5. **Responsive**: 320 px, tablet, wide; 200% zoom (`gas-design-tailwind-responsive`).
6. **Motion**: purposeful, short, reduced-motion path (`gas-design-ix-motion-timing`).
7. **Copy**: verbs on buttons, user vocabulary, helpful errors (`gas-design-ix-microcopy`).
8. **Distinctiveness**: does it look like this product, or like a template (`gas-design-art-direction`)?

## Report format

```text
| Sev | Where | Finding | Fix |
| 3 | Settings, mobile | Save button below fold, no sticky footer | Sticky action bar |
| 2 | Table | Numbers left-aligned | Right-align, tabular-nums |
| 1 | Toast | Copy says "Success!" | "Profile saved" |
```

Severity: 4 blocks use or excludes people, 3 major friction, 2 minor, 1 polish.

## Checklist

- [ ] All eight passes done on real screenshots
- [ ] Findings ranked by severity with fixes
- [ ] Severity 3 and 4 fixed before ship

## Sources

- Nielsen Norman Group, How to Conduct a Heuristic Evaluation: https://www.nngroup.com/articles/how-to-conduct-a-heuristic-evaluation/
- WCAG 2.2: https://www.w3.org/TR/WCAG22/
