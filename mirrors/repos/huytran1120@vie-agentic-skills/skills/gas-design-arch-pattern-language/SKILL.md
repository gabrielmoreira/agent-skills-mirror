---
name: gas-design-arch-pattern-language
description: Use for /gas-design-arch-pattern-language. Use when structuring a design system or product around Christopher Alexander's pattern language: named patterns with context, problem, forces, and solution, linked from large scale to small.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Pattern languages

Christopher Alexander's A Pattern Language (1977) described architecture as a network of named patterns, each solving a recurring problem in a context. Software design patterns and design systems descend from it.

## Pattern template

```text
Name:     Inline undo
Context:  Users perform reversible destructive actions often
Problem:  Confirmation dialogs slow everyone and get clicked through
Forces:   speed versus safety, habit, accessibility
Solution: Perform the action, show a toast with Undo for several seconds
Links:    larger: Toasts; smaller: Soft delete, Live region
```

## Workflow

1. Write recurring UI problems as patterns with this template.
2. Link patterns by scale: page patterns contain section patterns contain component patterns.
3. Use the network to generate new screens: start large, pick patterns, refine down.
4. Put the language in the design-system docs (`gas-design-ds-storybook`) next to components.

## Checklist

- [ ] Patterns written with context, problem, forces, solution
- [ ] Linked by scale
- [ ] Published with the design system

## Sources

- A Pattern Language overview: https://en.wikipedia.org/wiki/A_Pattern_Language
- Pattern Language site: https://www.patternlanguage.com/
