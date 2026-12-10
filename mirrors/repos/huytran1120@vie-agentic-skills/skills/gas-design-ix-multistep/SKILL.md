---
name: gas-design-ix-multistep
description: Use for /gas-design-ix-multistep. Use when a long task needs a wizard or multi-step flow: step count and labels, progress indicators, saving progress, back navigation, and review before submit.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Multi-step flows and wizards

## When a wizard fits

- A long linear task done rarely by novices (setup, application, checkout).
- Not for tasks experts repeat often; they want one page.

## Rules

- **Show progress**: "Step 2 of 4: Shipping" with step names.
- **Group logically**: each step one topic.
- **Back works** and keeps entered data; browser back should not lose everything.
- **Save progress** for long flows; let people resume.
- **Validate per step**, but do not block going back.
- **Review step** before final submit, with edit links to each step.
- **Move focus** to the new step heading on each step change.

```tsx
<nav aria-label="Checkout progress">
  <ol>
    <li aria-current="step">Shipping</li>
    <li>Payment</li>
    <li>Review</li>
  </ol>
</nav>
```

## Checklist

- [ ] Wizard justified versus one page
- [ ] Named steps with progress
- [ ] Back keeps data; progress saved
- [ ] Review step with edit links
- [ ] Focus moved on step change

## Sources

- Nielsen Norman Group, Wizards: Definition and Design Recommendations: https://www.nngroup.com/articles/wizards/
- W3C WAI Forms Tutorial, multi-page forms: https://www.w3.org/WAI/tutorials/forms/
