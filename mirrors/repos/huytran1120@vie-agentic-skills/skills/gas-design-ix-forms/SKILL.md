---
name: gas-design-ix-forms
description: Use for /gas-design-ix-forms. Use when designing forms: field order, labels above fields, one column, input types and autocomplete, sensible defaults, optional versus required marking, and mobile keyboards.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Form design

## Rules

1. **Ask less.** Remove every field you cannot justify.
2. **One column** for most forms; people scan straight down.
3. **Labels above fields**, always visible. Placeholders disappear when typing and are not labels.
4. **Group** related fields with `fieldset` and `legend` (address, payment).
5. **Right input types** and `autocomplete` tokens so browsers and password managers fill fields and mobile keyboards fit: `type="email"`, `inputmode="numeric"`, `autocomplete="postal-code"`.
6. **Mark the minority**: if most fields are required, mark optional ones "(optional)".
7. **Field width hints length**: a ZIP field is short, a street field long.
8. **Primary action** at the end, aligned with the fields; one primary.
9. **Do not split** phone numbers or dates into many boxes unless there is a strong reason.

```html
<label for="email">Email</label>
<input id="email" name="email" type="email" autocomplete="email" required aria-describedby="email-hint" />
<p id="email-hint">We send the receipt here.</p>
```

## Pitfalls

- Placeholder-only labels.
- Clearing the whole form on one error.
- Custom selects where a native one works.

## Checklist

- [ ] Every field justified
- [ ] Visible labels, grouped with fieldsets
- [ ] Input types and autocomplete set
- [ ] Optional fields marked

## Sources

- W3C WAI Forms Tutorial: https://www.w3.org/WAI/tutorials/forms/
- MDN, autocomplete attribute: https://developer.mozilla.org/en-US/docs/Web/HTML/Attributes/autocomplete
- Nielsen Norman Group, Placeholders in Form Fields Are Harmful: https://www.nngroup.com/articles/form-design-placeholders/
