---
name: web-game-architecture
description: >-
  Architecture for browser games: game loop, input, asset loading, audio,
  networking, and UI shell. Use for Phaser, Three.js, Pixi, Canvas/WebGL
  webapps, PWAs, and playable ads.
category: game-development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Web game architecture

## When to use

- New browser game or refactor of requestAnimationFrame spaghetti
- Choosing Phaser vs custom canvas vs Three.js
- PWA installability, mobile browser quirks

## Core shape

```
Boot → preload → title → play (fixed or rAF sim) → results
         └─ shared asset cache / audio bus / input map
```

## Priorities

1. **One clock owner** — decide fixed-step vs variable; document it.
2. **Input map** — keyboard/touch/gamepad → named actions (see game-logic-architecture).
3. **Asset pipeline** — manifest, progress UI, retry; decode off critical path when possible.
4. **Audio unlock** — resume AudioContext on first gesture.
5. **Focus** — blur pauses; visibilitychange handled.
6. **UI shell** — DOM or canvas HUD; avoid fighting pointer events with the canvas.
7. **Resize** — letterbox or cover with explicit design resolution.

## Mobile browser

- `viewport-fit=cover`; safe-area insets.
- Prevent overscroll / pull-to-refresh where gameplay needs it.
- Test iOS Safari audio + Chrome Android back gesture.

## Rules

- Prefer deterministic seeds for procedural content when sharing replays.
- Cap draw calls / particles for integrated GPUs.
- Feature-detect WebGL2 / WebGPU; provide fallback or clear error.

## Related skills

- `game-hud-panels`, `game-logic-architecture`, `game-sequencing`
- `phaser-*`, `threejs`, `vg-setup`, `capacitor-ios`, `android-game-ship`
