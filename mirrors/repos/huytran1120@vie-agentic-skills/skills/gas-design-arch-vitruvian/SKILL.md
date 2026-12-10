---
name: gas-design-arch-vitruvian
description: Use for /gas-design-arch-vitruvian. Use when evaluating a product or interface with the Vitruvian triad translated to software: firmitas (soundness), utilitas (usefulness), and venustas (delight), and balancing them in design reviews.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# The Vitruvian triad for interfaces

Vitruvius (De architectura, 1st century BCE) said a building should have firmitas, utilitas, and venustas: firmness, commodity, and delight.

| Quality | In a product | Review questions |
|---|---|---|
| Firmitas (soundness) | Robust, fast, accessible, secure, works across devices | Does it break at edge cases, slow networks, zoom, screen readers? |
| Utilitas (usefulness) | Solves the user's job efficiently | Can people finish the key tasks quickly and without errors? |
| Venustas (delight) | Visual and emotional quality | Is it pleasant, coherent, distinctive? |

## Workflow

1. Score each quality 1 to 5 for the screen or flow, with evidence.
2. Fix the weakest first; delight cannot compensate for unsoundness.
3. Look for changes that raise two at once (a clearer layout is often more useful and more beautiful).

## Checklist

- [ ] All three qualities scored with evidence
- [ ] Weakest quality addressed first

## Sources

- Vitruvius, De architectura (Bill Thayer's edition): https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Vitruvius/home.html
- De architectura overview: https://en.wikipedia.org/wiki/De_Architectura
