# Parity review: porting an approved design to code

Tests can pass while a port still drops graphics, crowds a hero or breaks a layout. A parity review catches that.
`scripts/parity.mjs` does steps 1, 3 and 5 and most of 2. Do the rest by hand: hover, open menus, sign-in, motion.

## Steps

1. **Shoot both with the same settings.**
   - Headless browser, reduced motion on so you get the settled frame.
   - Desktop 1440 x 900 and phone 390 x 844, both at 2x pixel ratio.
   - Every theme the product has.
2. **Walk the page one section at a time.** For each source section, ask:
   - Is every drawing, figure, stage and motion of the source present in the port?
   - Does text sit where the source put it (over the art, beside it or below it)?
   - Are spacing, order and hierarchy the same?
   - Did any section shrink its art to make room?
3. **For canvas or generated art, diff the renderer output instead of judging by eye.** Render the same inputs through the source and the
   port and diff the pixel output or the drawing commands. Zero differences is the bar.
4. **Measure, do not guess.** Run an automated pass for contrast, sideways overflow and console errors on every page.
5. **Build one side-by-side page.** Source on the left, port on the right, per section and per width. The person who
   decides should see the difference drawn.
6. **Someone else looks.** The builder never approves their own port. Alone with a coding agent: the script compares, you look.

## Findings format

```markdown
Section: <name>
Width/theme: <1440 dark | 390 light | ...>
Missing or changed: <what>
Evidence: <shot file names>
Fix: <what to restore, in which component>
```

## Common misses

- Decorative graphics dropped because they had no test.
- A hero that gained extra copy or buttons and lost its art.
- A layout shell (sidebar, docs navigation) that broke at the phone width.
- Dark leftovers inside a light theme.
- Motion that runs on load when the source settled.
