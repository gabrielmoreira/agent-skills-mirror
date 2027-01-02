# Frontend review checklist

Walk every line. Mark each pass, fail or not applicable, with a file and line for each fail.

## Scope
1. The diff stays inside the card's write list.
2. No unrelated reformatting or drive-by refactors.

## Styling and the design system
3. No literal colour, font size or radius in screens. Everything comes from tokens.
4. Primitives take semantic props (variant, size, tone), never raw style values.
5. The project's style guards are green and were not weakened to pass.
6. Ceilings your design doc sets are respected (for example a maximum corner radius, a minimum text size, a short
   list of font weights).
7. Accent and status colours are used only for the meaning the design doc gives them.

## Themes and contrast
8. Each text colour was measured for contrast against each background it appears on, per theme. Normal text meets 4.5:1
   and large text meets 3:1.
9. Light theme overrides also restate hover, focus, selected and open states, not only the base.
10. Native controls follow the theme (set `color-scheme` per theme).

## Phone and touch
11. No sideways scroll at 390px wide.
12. Touch targets are at least 44px tall. Form field text is at least 16px so phones do not zoom.

## Accessibility
13. Status is never shown by colour alone. A dot, icon or label goes with it.
14. Keyboard focus is visible on every interactive element.
15. Reduced motion shows a settled final frame. Pages still read without JavaScript where the site promises it.

## Data and safety
16. Screens show what the route returns. Over-sharing is fixed in the route, never filtered in the browser.
17. Client calls go through the project's shared fetch helper.
18. No secret, token or personal data in code, logs or screenshots.

## Tests and proof
19. Type check clean. Named tests green, with counts.
20. Before and after shots exist at desktop and phone widths in each theme.

## Performance

- No new dependency above the agreed size (for example 20 KB compressed) without a note in the verdict saying why.
- Images have width and height set and load lazily below the fold.
- No layout shift from content that arrives late (fonts, images, data). Reserve the space.
- Route bundle size recorded before and after the change. A growth over the agreed budget is a finding.

## Verdict template

```markdown
# Frontend review: <branch>

Card: FE-<n>
Commands: <command> -> <counts>

## Findings (most serious first)
1. <severity> <file:line> <issue>. Fix: <fix>.

## Checked and fine
- <what was checked and passed>

## Verdict
<approve | approve with fixes | send back>
```

## Filled verdict (invented)

```markdown
# Frontend review: feature/billing-page

Card: FE-12
Commands: type check -> 0 errors; style guards -> 0 hits; tests -> 41 passed, 0 failed
Bundle: /billing route 184 KB -> 211 KB compressed (budget 200 KB)

## Findings (most serious first)
1. High src/billing/PlanTable.tsx:48 imports a full date library (24 KB) for one format call. Fix: use the platform
   date formatter already in src/lib/format.ts.
2. Medium src/billing/Invoice.tsx:17 colour #1f6feb is a literal. Fix: use the token for the link colour.

## Checked and fine
- Desktop and phone widths in light and dark themes.
- Contrast of table text computed: 7.1 to 1.
- Images sized and lazy below the fold; no layout shift seen on a slow network run.

## Verdict
approve with fixes
```
