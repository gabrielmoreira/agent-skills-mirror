# The design system document

Keep one authority. Copies elsewhere are how teams end up with three design systems.

## Sections to keep current

| Section | Holds |
|---|---|
| 0. Language | One visual language, its themes and how a theme is chosen (device setting, local clock, user switch). Screens never branch on a theme: components read tokens. |
| 1. Principles | Five to eight short rules, each with a reason. |
| 2. Tokens | Colour, type, spacing, radius, elevation, motion. One column per theme. |
| 2.x Contrast | Computed contrast for every text token on every surface it sits on, per theme. |
| 3. Components | The component layer, with semantic props. Screens pass layout only, never style. |
| 4. Patterns | Lists, forms, empty states, approvals, limits. |
| 5. Accessibility | Targets, type minimums, focus, motion and transparency preferences. |
| 6. Anti-patterns | What the product never uses, and any named exception. |

The document points to the code for mechanics (the token file) instead of copying values that will drift.

## Updating it after a decision

1. Draft in a task folder with a README and dated notes.
2. Add a version line: what it supersedes, why and who decided when.
3. Update token tables with values for every theme. Recompute contrast.
4. Mark superseded sections in older documents with a pointer to the new version.
5. Show the decider rendered options of what changes how screens look. Never ask them to read a diff.
6. Ship the document, the code and the guard tests' expectations in the same release.

## Design guard tests worth having

- Tokens exist at the root and in every theme scope.
- No inline styles in screens.
- No prototype-only elements leak into production.
- Every screen renders in every theme.
- Marketing pages keep their own tone switch separate from the app's.

## Dashboard defaults

Defaults for data-heavy screens. The brand may override any line in the design system document.

- A real typeface, not the system fallback.
- Monochrome, with colour kept for status only.
- Hairline borders and small radii.
- No saturated filled pills and no coloured big numbers.
- Motion only when it maps to a real event, with a caption that says what happened.
- Brainstorm before a new screen, and open the named references before drawing.
