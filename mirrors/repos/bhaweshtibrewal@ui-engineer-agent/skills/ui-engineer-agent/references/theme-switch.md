# Light and dark theme switch

## Choices to offer
- Light, dark and system. Some products also offer an automatic schedule (for example dark after sunset). If you do,
  re-check the schedule when a tab becomes visible again and keep only one timer.

## No flash on load
- Store the choice in a cookie or local storage.
- A tiny script in the document head reads it and sets a theme attribute on the root element before first paint.
- With a strict content security policy, give that script the request's nonce. Do not add `unsafe-inline` or a
  broad hash exception to make it run.
- Keep a test that runs the exact script string and checks the attribute it sets.

## CSS
- Tokens are defined once per theme under the theme attribute.
- Set `color-scheme: light` or `dark` per theme so scrollbars, form controls, select lists and autofill follow.
- Respect `prefers-color-scheme` when the choice is system.

## The control
- A clear labelled control in settings, and optionally in the shell.
- Shows the current choice. Works with keyboard. Announces the change to screen readers.

## Checks
- Every primitive state shot in both themes.
- No literal colours in screens (the style guard).
- Reload in each theme: no flash of the other theme.
