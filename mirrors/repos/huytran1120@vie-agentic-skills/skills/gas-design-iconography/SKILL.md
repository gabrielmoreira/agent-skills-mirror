---
name: gas-design-iconography
description: Use for /gas-design-iconography. Use when choosing or drawing an icon set: one consistent library, grid and stroke rules, optical sizing, labels with icons, and accessible names for icon-only controls.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Iconography

## Workflow

1. **Use one icon family** per product (Lucide, Heroicons, Phosphor, SF Symbols on Apple platforms). Mixing families mixes stroke widths and corner styles.
2. **Fix the grid and stroke**: for example 24 px grid, 2 px stroke, round caps. Scale stroke down at 16 px if the library allows.
3. **Pair icons with labels** for anything not universally known. Icon-only is fine for close, search, menu, and a handful of others.
4. **Name icon-only controls**: `aria-label` on the button, `aria-hidden` on the SVG.
5. **Align optically**: icons next to text sit on the text's visual center, not its box center; nudge if needed.

```tsx
<button aria-label="Close" className="size-11 grid place-items-center">
  <X aria-hidden className="size-5" strokeWidth={2} />
</button>
```

## Drawing custom icons

- Follow the library's design guide so custom icons match (keylines, stroke, corner radius, padding).
- Test at the smallest size you ship.

## Pitfalls

- Clever metaphors nobody recognizes.
- Icons with `title` only and no accessible name on the control.
- Filled and outline styles mixed without meaning.

## Checklist

- [ ] One family, one stroke rule
- [ ] Labels on non-universal icons
- [ ] Icon-only controls named, SVGs hidden
- [ ] Custom icons match the library guide

## Sources

- Lucide icon design guide: https://lucide.dev/guide/design/icon-design-guide
- HIG, SF Symbols: https://developer.apple.com/design/human-interface-guidelines/sf-symbols
