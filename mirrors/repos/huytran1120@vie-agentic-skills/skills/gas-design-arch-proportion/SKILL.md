---
name: gas-design-arch-proportion
description: Use for /gas-design-arch-proportion. Use when choosing proportions for layouts, cards, images, and type scales: ratios, modular scales, Le Corbusier's Modulor, aspect-ratio tokens, and consistent relationships over magic numbers.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Proportion systems

Architects use proportion systems so parts relate to each other and to the human body. Le Corbusier's Modulor combined human measurements with the golden ratio and Fibonacci series.

## In interfaces

- **Modular type scale**: sizes related by one ratio (`gas-design-type-scale`).
- **Spacing scale** on a base unit (`gas-design-spacing-system`).
- **Aspect-ratio tokens** for media: 1:1, 4:3, 3:2, 16:9, 21:9.
- **Human scale**: touch targets sized to fingers (`gas-design-ix-fitts`), reading measure sized to eyes.
- **Golden ratio** is one option; simple ratios (1:2, 2:3) are easier to apply and read just as well.

```css
:root { --ratio-photo: 3 / 2; --ratio-video: 16 / 9; }
.thumb { aspect-ratio: var(--ratio-photo); object-fit: cover; }
```

## Checklist

- [ ] One ratio for type, one base for space
- [ ] Aspect ratios tokenized
- [ ] Human-scale constraints respected

## Sources

- Modulor: https://en.wikipedia.org/wiki/Modulor
- Fondation Le Corbusier: https://www.fondationlecorbusier.fr/
- Golden ratio overview: https://en.wikipedia.org/wiki/Golden_ratio
