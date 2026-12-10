---
name: game-logic-architecture
description: >-
  Structure game logic: loops, state machines, ECS/components, events, saves,
  and deterministic simulation. Use for gameplay systems, rules engines,
  combat resolution, quest flags, and clean separation of view vs simulation
  on web, mobile, Unity, Godot, and Unreal.
category: game-development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Game logic architecture

## When to use

- New gameplay system or refactor of spaghetti tick code
- Need fixed-step sim, rollback, multiplayer-ready rules
- Save/load, quest flags, inventory rules living in UI code

## Defaults

1. **Simulation ≠ view** — rules mutate state; renderers read state.
2. **Fixed step** for physics/combat when determinism matters; interpolate view.
3. **Explicit state** — enums/FSMs for modes (Title, Play, Pause, Cutscene, Dead).
4. **Events for cross-system** — avoid circular Update dependencies.
5. **Data-driven** where content will grow (enemies, items, dialogs).

## Loop sketch

```
poll input → enqueue commands
fixedUpdate: apply commands, sim step, resolve collisions/rules
update view: sample state, animate, play one-shots
```

## System boundaries

| System | Owns | Must not own |
|---|---|---|
| Input | device → commands | scoring |
| Sim | HP, inventory, quests | draw calls |
| AI | decisions → commands | camera |
| UI | presentation, HUD commands | combat math |
| Audio | cues from events | gameplay gating |

## Rules

- Prefer pure functions for damage, loot rolls, economy (testable).
- Side effects (SFX, VFX, haptics) subscribe to events; never gate core rules.
- Saves serialize sim state only; rebuild view on load.
- Name cheat/debug toggles; keep them out of release paths.

## Engine notes

- Unity: ScriptableObjects / DOTS where appropriate; avoid Update spaghetti.
- Godot: signals + Autoloads sparingly; prefer scene-local ownership.
- Unreal: GameplayAbility / GameplayTags for complex combat.
- Web: single source of truth store; rAF for view; separate sim clock.
