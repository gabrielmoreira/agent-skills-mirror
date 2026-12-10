---
name: game-sequencing
description: >-
  Design beat maps, tutorials, mission sequences, cutscene timing, and
  onboarding flows. Use for level order, difficulty curves, narrative beats,
  unlock gates, and "what happens next" gameplay sequencing across web and
  native engines.
category: game-development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Game sequencing

## When to use

- Campaign / act structure, tutorial order, boss cadence
- Feature unlock gates and soft/hard gates
- Cutscene ↔ gameplay handoffs
- Onboarding that teaches one verb at a time

## Process

1. List **verbs** the player must master (move, shoot, craft…).
2. Build a **beat table**: Beat | Verb taught | Risk | Reward | Fail state | Duration.
3. Place **safety → agency → mastery** arcs; never teach two high-risk verbs at once.
4. Mark **optional vs required** content; optional never blocks the critical path.
5. Define **return loops** (hub revisit, daily, NG+) after the first climax.

## Beat table columns

| Beat | Intent | Teach | Pressure | Payoff | Exit |
|---|---|---|---|---|---|

## Rules

- First 3 minutes: one verb, one win, one clear next goal.
- Raise pressure by changing constraints, not by dumping new systems.
- Sequence failure: player must know what to try next.
- Cutscenes end on a player-controlled action, not a fade to black alone.

## Platform notes

- Web: keep load/transition under interactive budgets; stream next beat assets.
- Mobile: shorter beats; thumb-friendly confirmations; pause-friendly.
- Consoles/PC engines: respect save checkpoints at beat boundaries.
