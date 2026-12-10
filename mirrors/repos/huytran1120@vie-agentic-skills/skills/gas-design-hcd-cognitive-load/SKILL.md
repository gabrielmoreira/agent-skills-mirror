---
name: gas-design-hcd-cognitive-load
description: Use for /gas-design-hcd-cognitive-load. Use when an interface demands too much thinking: reduce extraneous cognitive load with recognition over recall, chunking, defaults, consistency, and removing visual noise.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Cognitive load

Working memory is small. Every unnecessary decision, inconsistency, or distraction spends it.

## Techniques

- **Recognition over recall**: show options, recent items, and examples instead of asking people to remember.
- **Chunk** information into groups (`gas-design-gestalt`); phone numbers and codes in readable groups.
- **Defaults** for common choices (`gas-design-ix-hick-choice`).
- **Consistency**: same thing, same place, same name.
- **Remove noise**: decorative elements that compete with content.
- **Offload tasks**: autofill, calculations, remembering previous inputs.
- **Build on existing mental models** (`gas-design-hcd-mental-models`).

## Workflow

1. List every decision and memory demand in the flow.
2. For each, remove it, default it, or show it.
3. Test: can a new user complete the flow without notes?

## Checklist

- [ ] Memory demands listed and reduced
- [ ] Defaults and autofill applied
- [ ] Consistent naming and placement
- [ ] Visual noise removed

## Sources

- Nielsen Norman Group, Minimize Cognitive Load: https://www.nngroup.com/articles/minimize-cognitive-load/
- Nielsen Norman Group, 10 Usability Heuristics: https://www.nngroup.com/articles/ten-usability-heuristics/
