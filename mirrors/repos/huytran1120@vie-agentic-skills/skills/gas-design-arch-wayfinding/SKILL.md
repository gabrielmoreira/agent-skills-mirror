---
name: gas-design-arch-wayfinding
description: Use for /gas-design-arch-wayfinding. Use when users get lost in a large app or site: Kevin Lynch's paths, edges, districts, nodes, and landmarks, plus wayfinding signage principles, applied to navigation and orientation cues.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Wayfinding

Kevin Lynch's The Image of the City (1960) found that people build mental maps from paths, edges, districts, nodes, and landmarks. Wayfinding design in buildings applies the same ideas.

| City element | Interface analog |
|---|---|
| Paths | Navigation routes, flows |
| Edges | Boundaries between sections (header, sidebar, modal) |
| Districts | Areas with a distinct character (Settings looks like settings; Billing has its own accent) |
| Nodes | Hubs where paths meet (dashboard, search, home) |
| Landmarks | Memorable, consistent elements (logo home link, a distinctive page header) |

## Workflow

1. Map the app as a city: districts, main paths, nodes.
2. Give each district a consistent identity cue (title style, icon, subtle color).
3. Provide "you are here" cues: active navigation, breadcrumbs, page titles that match the link clicked.
4. Provide a node to reorient (home, search, command palette).
5. Test with tree tests or first-click tests (`gas-design-hcd-usability-testing`).

## Checklist

- [ ] Districts identified with consistent cues
- [ ] You-are-here signals on every page
- [ ] Reorientation hub available
- [ ] Navigation tested with real users

## Sources

- The Image of the City: https://en.wikipedia.org/wiki/The_Image_of_the_City
- Wayfinding: https://en.wikipedia.org/wiki/Wayfinding
- SEGD (Society for Experiential Graphic Design): https://segd.org/
