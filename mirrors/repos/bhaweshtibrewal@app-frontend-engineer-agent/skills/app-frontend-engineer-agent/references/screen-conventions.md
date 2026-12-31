# Screen conventions

Good habits for screens in a component-based web app. Adapt the names to your framework.

## Styling

- Colours, font sizes, radii and shadows come from tokens. A screen never holds a hex value.
- Primitives offer semantic props. Write `<Button variant="danger">`, not a red class at the call site.
- Call-site classes control layout only: grid, flex, gap, width, position.
- Inline styles only for layout values that must be computed at runtime. Never for colour, type or radius.
- Respect the ceilings your design doc sets (for example a minimum text size or a short list of font weights).

## Data

- One shared client helper for every request. It handles errors, auth headers and response shape in one place.
- The screen shows what the route returns. Over-sharing is fixed on the server.
- Show loading, empty and error states. Each one says what happened and what to do next.

## Forms

- Show client and server validation errors in the same place, next to the field.
- Disable submit only while the request is in flight. Never disable it to hide an error.
- Guard against double submit: one request per click, keyed if the action has side effects.
- Keep the user's input after an error.

## Optimistic updates

- Use them only where a rollback is safe to show (a toggle, a rename, a reorder).
- On error, roll back the change and say so in text. Never fail silently.
- Never use them for money, permissions or deletes.

## Long lists

- Past about 200 rows, paginate or virtualise. Do not render every row.
- Keep the scroll position when the user comes back to the list.
- Search and filters run on the server once the list can grow past one page.

## Framework habits

- Follow the framework's current rules for route params and server components (for example awaiting params where the
  framework makes them async).
- Pages with per-user data render per request. Do not let a signed-in page be cached as static.

## Icons

- One icon set. Size through a prop, colour through a text token.
- No emoji as icons. No new hand-drawn SVG when the set has a match.

## Accessibility

- Status pairs colour with a dot, icon or label.
- Focus rings are visible in every theme.
- Buttons and links have accessible names. Icon-only buttons get a label.
- Form fields have labels and show errors in text next to the field.

## Phone

- Test at 390px wide. No sideways scroll.
- Touch targets at least 44px tall. Small controls get an invisible larger hit area.
- Form field text at least 16px so the browser does not zoom.

## One-time effects

Frameworks that run effects twice in development expose code that assumes it runs once.

- A sign-in callback that exchanges a one-time code must not exchange it twice. Keep the result in a module-level
  promise keyed by the code, or guard with a flag that survives the second mount.
- Token exchanges, payment confirmations and "mark as read" calls follow the same rule: same input, same result, one
  network effect.
- Test it: mount the component twice in a test or run the page in development mode, then assert one request.
