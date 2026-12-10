---
name: game-themes
description: >-
  Choose and lock a game theme (setting, tone, fantasy rules, visual/audio
  pillars, player fantasy). Use when the user asks for game themes, atmosphere,
  genre mashups, art direction pillars, or a coherent world before building
  systems. Works for web, mobile, Unity, Godot, and Unreal.
category: game-development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Game themes

## When to use

- Greenfield pitch, GDD theme section, or "make it feel like X"
- Theme drift across UI, levels, and VFX
- Need 3–5 distinct theme options with tradeoffs

## Deliverable

Write a short theme lock:

1. **Player fantasy** — one sentence (who the player is / what power they feel)
2. **Setting + tone** — place, era, emotional register (grim, cozy, kinetic, uncanny)
3. **Fantasy rules** — 3 hard constraints the world never breaks
4. **Pillars** — visual, audio, interaction (one line each)
5. **Anti-pillars** — 3 things this game is not
6. **Motifs** — recurring props, UI metaphors, verbs

## Rules

- Prefer one sharp theme over a mashup of five references.
- Map theme to verbs (what the player does every 10 seconds).
- Theme must survive a grayscale mock: silhouette and motion carry the identity.
- Do not invent licensed IPs or copy another game's unique systems.

## Engine notes

- Web: theme shows in HUD metaphor, palette CSS variables, SFX palette.
- Unity/Godot/Unreal: theme drives materials, post stack, and UI toolkit tokens.
- Mobile: theme must read at phone scale; reduce clutter motifs.
