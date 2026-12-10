---
name: gas-design-ix-principles
description: Use for /gas-design-ix-principles. Use when an interface is confusing to operate and you need Norman's interaction principles (affordances, signifiers, mapping, feedback, constraints, conceptual model) to diagnose and fix it.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Interaction design fundamentals

From Don Norman's The Design of Everyday Things, adapted to screens.

| Principle | Question to ask | Screen example |
|---|---|---|
| Affordance | What actions are possible? | A slider can be dragged |
| Signifier | How does the user know? | Grip dots, a cursor change, a visible handle |
| Mapping | Does the control's layout match its effect? | Alignment controls ordered left, center, right |
| Feedback | Did the system respond, immediately? | Pressed state, spinner, toast |
| Constraints | What prevents wrong actions? | Disabled submit until required fields valid, date picker that blocks past dates |
| Conceptual model | Does the user's model match the system's? | "Save" versus autosave, "Archive" versus "Delete" |

## Workflow

1. Watch or imagine a first-time user on the screen. Note every hesitation.
2. Classify each hesitation: missing signifier, bad mapping, missing feedback, weak constraint, or model mismatch.
3. Fix with the cheapest change: a label, a visible state, a better default, a constraint.
4. Re-test with a person (`gas-design-hcd-usability-testing`).

## Two gulfs

- **Gulf of execution**: the user cannot figure out how to do it. Fix signifiers and mapping.
- **Gulf of evaluation**: the user cannot tell what happened. Fix feedback and state visibility.

## Checklist

- [ ] Every interactive element has a visible signifier
- [ ] Every action gives feedback within 100 ms
- [ ] Constraints prevent the common errors
- [ ] Labels match the user's model, not the database

## Sources

- Don Norman, The Design of Everyday Things (Basic Books): https://www.basicbooks.com/titles/don-norman/the-design-of-everyday-things/9780465050659/
- Affordance overview: https://en.wikipedia.org/wiki/Affordance
- Nielsen Norman Group, 10 Usability Heuristics: https://www.nngroup.com/articles/ten-usability-heuristics/
