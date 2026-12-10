---
name: gas-design-ix-hick-choice
description: Use for /gas-design-ix-hick-choice. Use when menus, settings, pricing pages, or onboarding offer too many options and you need Hick's law, chunking, defaults, and progressive disclosure to speed decisions.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Reducing choice cost

Hick's law: decision time grows with the number and complexity of choices. Choice overload makes people delay or abandon.

## Workflow

1. **Count** the choices on the screen at the moment of decision.
2. **Cut** options nobody picks (check analytics).
3. **Recommend a default**: preselect the most common safe option; mark one plan "Recommended".
4. **Chunk** long lists into labeled groups (Miller's chunking idea), alphabetical or by task.
5. **Disclose progressively**: advanced settings behind "More options" (`gas-design-ix-progressive-disclosure`).
6. **Offer search** when the list is long and users know what they want (`gas-design-ix-command-palette`).

## Pitfalls

- Navigation with 12 equal top-level items.
- Pricing tables with 5 tiers and 40 feature rows visible at once.
- Hiding the common option inside "Advanced".

## Checklist

- [ ] Choices at each decision point counted and justified
- [ ] Sensible default selected
- [ ] Long lists grouped or searchable

## Sources

- Laws of UX, Hick's Law: https://lawsofux.com/hicks-law/
- Hick's law overview: https://en.wikipedia.org/wiki/Hick%27s_law
- Nielsen Norman Group, Progressive Disclosure: https://www.nngroup.com/articles/progressive-disclosure/
