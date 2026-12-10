---
name: gas-design-ix-navigation
description: Use for /gas-design-ix-navigation. Use when designing site or app navigation and information architecture: top-level structure, menus, breadcrumbs, current-location cues, and mobile navigation that does not hide everything.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Navigation and information architecture

## Workflow

1. **Inventory content** and tasks. Group with users through card sorting when the structure is uncertain.
2. **Name sections in users' words**, not org-chart words.
3. **Pick the pattern** by size: a top bar for 5 to 7 sections, a sidebar for larger apps, tabs for peer views, breadcrumbs for deep hierarchies.
4. **Show where the user is**: highlight the current item and set `aria-current="page"`.
5. **Mobile**: visible bottom or top navigation for the 3 to 5 most-used destinations; hide the rest in a menu, not everything.
6. **Make navigation landmarks**: `<nav aria-label="Main">`.

## Menus

- Menus of links are navigation lists, not ARIA `menu` widgets. Use the menu button pattern only for application-style action menus.
- Megamenus: group with headings, open on click or with a short hover intent delay, and close on Escape.

## Checklist

- [ ] Labels tested with users or analytics search terms
- [ ] Current location shown visually and with `aria-current`
- [ ] Most-used mobile destinations visible
- [ ] Navigation landmarks labeled

## Sources

- Nielsen Norman Group, Menu Design checklist: https://www.nngroup.com/articles/menu-design/
- WAI-ARIA APG, Menu Button Pattern: https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/
- HIG, Tab bars: https://developer.apple.com/design/human-interface-guidelines/tab-bars
