---
name: gas-design-ix-fitts
description: Use for /gas-design-ix-fitts. Use when sizing and placing click and touch targets with Fitts's law: larger and closer targets for frequent actions, edge and corner placement, and WCAG target size minimums.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Fitts's law in practice

Time to acquire a target grows with distance and shrinks with target size. Frequent and important actions should be big and near; dangerous ones can be smaller and farther.

## Rules

- **Minimum sizes:** WCAG 2.2 AA requires 24x24 CSS px targets (or enough spacing); Apple recommends 44x44 pt; Material recommends 48x48 dp. Aim for 44 px or more on touch.
- **Make the whole row clickable** in lists, not just the text.
- **Labels enlarge checkboxes and radios**: wrap the input in its `<label>`.
- **Screen edges and corners** are fast to hit with a mouse (infinite edge), less so with touch.
- **Thumb zones on phones:** primary actions within easy reach at the bottom; destructive ones away from the primary action.
- **Keep related actions close** to the content they act on.

```css
.icon-button { position: relative; inline-size: 2rem; block-size: 2rem; }
.icon-button::after { content: ""; position: absolute; inset: -0.375rem; } /* 44px hit area */
```

## Pitfalls

- Tiny close buttons on dialogs and toasts.
- Two adjacent small targets with no spacing (mis-taps).
- Primary action at the top of a long mobile form.

## Checklist

- [ ] All targets at least 24 px, touch targets about 44 px
- [ ] Rows and labels clickable
- [ ] Primary actions within reach; destructive ones separated

## Sources

- Laws of UX, Fitts's Law: https://lawsofux.com/fittss-law/
- WCAG 2.2 Understanding Target Size (Minimum): https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
- Fitts's law overview: https://en.wikipedia.org/wiki/Fitts%27s_law
