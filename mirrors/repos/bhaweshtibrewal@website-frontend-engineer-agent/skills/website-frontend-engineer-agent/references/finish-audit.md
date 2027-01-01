# Whole-site finish audit

Run this before a page goes to review and before any launch. Automate it so it runs the same way every time: `node S/finish_audit.mjs <base-url> [path ...]` covers overflow,
console errors, broken images, missing metadata and contrast on computed colours at two widths in both tones. The dark run asks for `prefers-color-scheme: dark`. A site with its own switch needs `--theme-attr data-theme=dark` or
`--theme-attr class=dark`. If dark looks the same as light, the script says so and does not count it twice.

## Setup

- Headless browser, fresh profile.
- Widths: 1440 and 390.
- Reduced motion on, so you measure settled frames.
- Accept or decline the cookie banner first, so it does not cover content.
- Scroll each page step by step so lazy sections and chart layers render.

## What to measure on every page

1. **Contrast.** For every visible text node, the script lays every see-through layer on the colour the browser really paints. Text over a
   picture or a gradient it cannot judge: it says how many there are. Look at those yourself. Flag anything under 4.5:1 for normal text or 3:1 for large text.
2. **Tone leftovers.** In the light tone, flag elements whose computed background or text colour is still from the dark
   palette. Do the same check in the dark tone.
3. **Sideways overflow.** Flag any element wider than the viewport, and the page if `scrollWidth` exceeds the width.
4. **Console errors.** Record every error and failed request.
5. **Broken media.** Images that failed to load or have no alt text.
6. **Metadata.** Missing title, description, canonical or share image.

## Contact sheets

Save a full-page shot per page per width per tone and lay them out on one sheet. Read the sheet by eye. Some findings
are deliberate (a dimmed locked row, a page that is dark by design). Record those as known cases so the next run skips
them.

## Report format

```markdown
Page: /pricing  Width: 390  Tone: light
- contrast 3.2:1  .plan-card .note  (needs 4.5:1)
- overflow +24px  .compare-table
- console: TypeError in chart.js:118
```
