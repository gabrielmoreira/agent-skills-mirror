# Design review checklist

Review every change people see before merge, side by side at desktop and phone widths, by someone other than the
builder.

## Review table

| Check | Rule |
|---|---|
| Signal colours | Each signal colour has one meaning, written in the system document. |
| Type | Only the system's families, sizes and weights. Nothing under the minimum size. |
| Surfaces | Each surface type follows the system's elevation rules. |
| Anti-patterns | None from the system's list. |
| Contrast | `scripts/contrast.py` passes for every theme. |
| Phone | Controls at least 44 px tall, field text at least 16 px, small controls with larger hit areas. |
| Components | Semantic props only. Screens pass layout, never style. |
| Words | Through the writer's checklist. |
| Names in pictures | Placeholders only. |

### Example rules from one design system: replace with yours

These are one product's choices, shown so you can see how specific a good rule is. They are not general rules.

- Anchored cards are flat: a surface and a hairline. Glass only on floating layers. Approval cards are anchored and
  opaque.
- The "needs a person" colour appears only where something waits for a person.
- Lists are flat rows unless each item carries live state.
- Monospace only for copyable values.

## Parity review (build against approved picture)

- [ ] Every section matches at about 1440 x 900 and 390 x 844, with full-page captures.
- [ ] Tablet sizes where the picture defines them.
- [ ] Every graphic exists: drawings, figures, motion. Right words with the wrong art fails.
- [ ] Motion matches, and reduced motion shows still frames.
- [ ] Floating layers checked open: menus, banners, sheets.
- [ ] No sideways scroll. No text under the minimum size.
- [ ] Behaviour and security reviewed too, not only pixels.

## Contrast by computation

Run `python3 scripts/contrast.py tokens.css` (or a JSON or CSV token file). It prints every text token on every
surface per theme and exits 1 if any pair is under 4.5:1 (3:1 for large text and icons).

- WCAG AA: 4.5:1 for body text, 3:1 for large text, icons and control borders.
- Compute on every surface and tint, in every theme. Checking one surface is how failures slip through.
- A brand colour that passes on dark often fails on light. Give it a darker text variant for light surfaces.
- Scope theme overrides carefully so the app's theme does not change marketing pages that share the same assets.

## Review record

```
Review: <branch or change>, <date>, by design lead (builder: <role>)
Shots: <paths at desktop and phone, each theme>
| # | Where | Finding | Rule broken | Severity | Owner |
Verdict: merge / fix first / needs a decision (rows ...)
```
