---
name: gas-design-ix-validation
description: Use for /gas-design-ix-validation. Use when designing form validation timing and messages: validate on blur, re-validate on input after an error, error summaries, specific fix-it messages, and accessible error association.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Validation that helps

## Timing

- **Do not validate while the user is still typing** the first time.
- **Validate on blur** (leaving the field) for format errors.
- **After an error, validate on input** so the error clears as soon as it is fixed.
- **Validate on submit** for everything, and move focus to the first error or to an error summary.
- **Server validation** always, client validation for speed.

## Messages

- Say what is wrong and how to fix it: "Enter a date in the future", not "Invalid date".
- Put the message next to the field, below the label or input.
- Do not use color alone: add an icon and text.
- Keep the user's input.

## Accessibility

```html
<input id="dob" aria-invalid="true" aria-describedby="dob-error" />
<p id="dob-error">Enter your date of birth, for example 27 3 1990</p>
```

For long forms, add an error summary at the top with links to each field, and focus it on submit.

## Pitfalls

- Red borders with no text.
- Errors that appear for empty required fields before the user reached them.
- Errors announced repeatedly on every keystroke.

## Checklist

- [ ] Blur, then input-after-error, then submit timing
- [ ] Specific fix-it messages
- [ ] `aria-invalid` and `aria-describedby` wired
- [ ] Focus moves to the first error on submit

## Sources

- Nielsen Norman Group, Error Messages in Forms: https://www.nngroup.com/articles/errors-forms-design-guidelines/
- W3C WAI Forms Tutorial: https://www.w3.org/WAI/tutorials/forms/
