---
name: gas-design-elevation-depth
description: Use for /gas-design-elevation-depth. Use when expressing depth and layering with shadows, surface tints, borders, and z-order so overlays, cards, and menus read as stacked without visual noise.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Elevation and depth

## Workflow

1. **Define a few levels**: base (page), raised (cards), overlay (menus, popovers), modal (dialogs), toast. Map each to a z-index token and a visual treatment.
2. **Choose the treatment per theme**:
   - Light: soft layered shadows (an ambient wide blur plus a tight key shadow).
   - Dark: shadows barely show; use lighter surface tints for higher elevation, plus a subtle border.
3. **Use elevation for meaning**: higher means temporarily on top or interactive, not "important".

```css
:root {
  --shadow-raised: 0 1px 2px rgb(0 0 0 / 0.06), 0 1px 3px rgb(0 0 0 / 0.1);
  --shadow-overlay: 0 4px 6px -1px rgb(0 0 0 / 0.08), 0 12px 24px -4px rgb(0 0 0 / 0.14);
  --z-overlay: 50; --z-modal: 100; --z-toast: 200;
}
.dark { --surface-raised: oklch(0.22 0.02 260); --surface-overlay: oklch(0.26 0.02 260); }
```

## Rules

- Keep the light source consistent (shadows fall down).
- Avoid shadows on everything; flat plus spacing is often clearer.
- z-index only from tokens; portals for overlays.

## Checklist

- [ ] Elevation levels and z-index tokens defined
- [ ] Dark theme uses tints, not heavier shadows
- [ ] Overlays render in portals

## Sources

- Material Design 3, Elevation: https://m3.material.io/styles/elevation/overview
- MDN, box-shadow: https://developer.mozilla.org/en-US/docs/Web/CSS/box-shadow
