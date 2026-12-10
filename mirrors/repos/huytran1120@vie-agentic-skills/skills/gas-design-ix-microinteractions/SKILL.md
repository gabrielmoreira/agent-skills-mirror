---
name: gas-design-ix-microinteractions
description: Use for /gas-design-ix-microinteractions. Use when designing small single-purpose interactions (toggle, like, copy, pull to refresh) using the trigger, rules, feedback, and loops and modes structure.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Microinteractions

Dan Saffer's structure: **trigger** (what starts it), **rules** (what happens), **feedback** (how the user knows), **loops and modes** (what changes over time or repeated use).

## Workflow

1. Write the four parts for each microinteraction.

```text
Copy link
trigger:  click "Copy" button (or Cmd/Ctrl+C on focused field)
rules:    write URL to clipboard; on failure, select the text
feedback: icon swaps to a check and label "Copied" for 2 s; live region announces "Link copied"
loops:    repeated clicks reset the 2 s timer
```

2. Make feedback proportional: small action, small response.
3. Keep it fast: under about 300 ms for the visible response.
4. Make it accessible: keyboard trigger, screen reader announcement, reduced-motion variant.
5. Reuse: the same copy feedback everywhere in the product.

## Pitfalls

- Confetti for routine actions.
- Feedback only visible (no announcement) or only audible.
- Microinteractions that hide a slow backend instead of handling failure.

## Checklist

- [ ] Trigger, rules, feedback, loops written
- [ ] Failure path designed
- [ ] Announced to assistive tech
- [ ] Consistent across the product

## Sources

- Nielsen Norman Group, Microinteractions in User Experience: https://www.nngroup.com/articles/microinteractions/
- MDN, aria-live: https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-live
