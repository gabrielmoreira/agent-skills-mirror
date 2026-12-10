---
name: game-hud-panels
description: >-
  Design and implement game HUD panels, inventories, skill trees, dialog boxes,
  pause menus, and layered UI. Use for game panels, HUD layout, safe areas,
  modal stacks, and in-game chrome on web, Android, iOS, Unity UI Toolkit,
  Godot Control, and Unreal UMG.
category: game-development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Game HUD panels

## When to use

- HUD, inventory, quest log, skill tree, crafting, pause, settings
- Panel stacks, modal vs modeless, diegetic vs non-diegetic UI
- Safe-area / notch / ultrawide layout

## Panel stack model

1. **World** — gameplay view
2. **HUD** — always-on vitals / ammo / objective (non-blocking)
3. **Context** — interact prompts, tooltips
4. **Panel** — inventory, map (pausable or live)
5. **Modal** — confirm, shop, level-up (input exclusive)
6. **System** — pause, settings, OS overlays

Only one exclusive modal at a time. Escape / back pops the top exclusive layer.

## Layout rules

- Anchor vitals to corners; keep center sightline clear for action games.
- One primary action per panel; secondary actions quieter.
- Use theme tokens (colors, radius, type) consistent with `game-themes`.
- Touch: min 44×44 pt targets; leave thumb zones free on mobile.
- Safe areas: inset HUD from notches and home indicators.

## Implementation checklist

- [ ] Input routing per layer (gameplay blocked when modal open)
- [ ] Focus / gamepad navigation order
- [ ] Open/close animation under 200ms; interruptible
- [ ] Localization string growth (30%+)
- [ ] Colorblind-safe status (not color-only)

## Engine pointers

- Web: CSS layers + pointer-events; keep canvas + DOM z-order explicit.
- Unity: UI Toolkit panels or UGUI canvases with sorting orders.
- Godot: Control trees + CanvasLayer; mouse_filter Stop on modals.
- Unreal: UMG widget hierarchy + input mode GameAndUI / UIOnly.
