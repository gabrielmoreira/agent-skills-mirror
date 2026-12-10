---
name: gas-design-arch-shearing-layers
description: Use for /gas-design-arch-shearing-layers. Use when structuring a design system or app so parts that change at different speeds are decoupled, using Stewart Brand's shearing layers (site, structure, skin, services, space plan, stuff).
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Shearing layers

Stewart Brand's How Buildings Learn describes buildings as layers that change at different rates: site, structure, skin, services, space plan, stuff. Buildings that adapt well let fast layers change without tearing slow ones.

## Mapping to products

| Layer (slow to fast) | Product analog |
|---|---|
| Site | Platform and brand foundations |
| Structure | Information architecture, data model |
| Skin | Visual theme, tokens |
| Services | Core components and primitives |
| Space plan | Page layouts and flows |
| Stuff | Content, campaigns, experiments |

## Workflow

1. Classify each part of the system by its change rate.
2. Make dependencies point from fast to slow: pages depend on components, not the reverse.
3. Put fast-changing things behind stable interfaces (content in a CMS, themes in tokens).
4. Version slow layers carefully (`gas-design-ds-governance`).

## Checklist

- [ ] Parts classified by change rate
- [ ] Dependencies point fast to slow
- [ ] Fast layers swappable without touching slow ones

## Sources

- Shearing layers: https://en.wikipedia.org/wiki/Shearing_layers
