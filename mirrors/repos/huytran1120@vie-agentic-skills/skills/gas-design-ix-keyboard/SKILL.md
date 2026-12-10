---
name: gas-design-ix-keyboard
description: Use for /gas-design-ix-keyboard. Use when making an interface fully keyboard operable: tab order, focus visibility, roving tabindex in composite widgets, skip links, shortcuts, and focus management on route changes.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Keyboard interaction

## Workflow

1. **Unplug the mouse.** Complete every task with Tab, Shift+Tab, Enter, Space, arrows, and Escape.
2. **Tab order follows reading order.** Never use positive `tabindex`.
3. **Focus is always visible** (`gas-design-tailwind-states-variants`).
4. **Composite widgets** (tabs, menus, listboxes, grids, toolbars) are one Tab stop; arrows move inside, using roving `tabindex` or `aria-activedescendant`.
5. **Skip link** to main content as the first focusable element.
6. **Focus management**: on open of a dialog move focus in; on close restore it; on client-side route change move focus to the new page heading.
7. **Shortcuts**: document them, avoid single-key shortcuts unless they can be turned off or remapped (WCAG 2.1.4), and show them in tooltips and menus.

```tsx
// roving tabindex in a toolbar
<div role="toolbar" aria-label="Formatting" onKeyDown={onArrowKeys}>
  {tools.map((t, i) => <button key={t.id} tabIndex={i === active ? 0 : -1}>{t.label}</button>)}
</div>
```

## Pitfalls

- Focus lost to `body` after closing a dialog.
- Hover-only menus.
- Keyboard traps in embedded widgets.

## Checklist

- [ ] All tasks done keyboard-only
- [ ] Visible focus everywhere
- [ ] Composite widgets use arrows and are one Tab stop
- [ ] Focus handled on dialogs and route changes

## Sources

- WAI-ARIA APG, Developing a Keyboard Interface: https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/
- WCAG 2.2: https://www.w3.org/TR/WCAG22/
