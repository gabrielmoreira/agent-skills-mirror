---
name: gas-design-ix-popovers-tooltips
description: Use for /gas-design-ix-popovers-tooltips. Use when adding tooltips, toggletips, and popovers: what content belongs in each, hover and focus behavior, the Popover API, anchor positioning, and touch support.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Tooltips and popovers

## Choose

| Content | Pattern |
|---|---|
| A short label for an icon button | Tooltip (supplements an accessible name) |
| An explanation the user asks for | Toggletip (click an info button) |
| Interactive content (form, links, menu) | Popover or menu, never a tooltip |

## Tooltip rules

- Appear on hover and on keyboard focus; dismiss on Escape; stay while hovered (WCAG 1.4.13 content on hover or focus).
- Short, non-essential text. If the user needs it to finish the task, put it on the page.
- Touch has no hover: make the info reachable another way.

## Popovers on the web platform

```html
<button popovertarget="filters">Filters</button>
<div id="filters" popover>
  <!-- light-dismiss, top layer, Escape closes -->
</div>
```

Use CSS anchor positioning where supported, or a positioning library, to place popovers next to their trigger and flip at viewport edges.

## Pitfalls

- Tooltips containing links or buttons.
- Tooltips with a long delay so keyboard users never see them.
- Popovers clipped by `overflow: hidden` parents (render in the top layer or a portal).

## Checklist

- [ ] Pattern matches content type
- [ ] Hover and focus both trigger, Escape dismisses
- [ ] Touch alternative for tooltip content
- [ ] Popover in top layer, flips at edges

## Sources

- WAI-ARIA APG, Tooltip Pattern: https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/
- MDN, Popover API: https://developer.mozilla.org/en-US/docs/Web/API/Popover_API
- MDN, CSS anchor positioning: https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_anchor_positioning
- Nielsen Norman Group, Tooltip Guidelines: https://www.nngroup.com/articles/tooltip-guidelines/
