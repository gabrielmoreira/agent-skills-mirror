# Dockline loads page: treat

```text
Dr. Unslopovich's diagnosis
Verdict: A dispatcher's board that knows exactly why each truck is late, then locks out anyone who zooms in, tabs to a row, or reads its gray captions.
Stack: Plain HTML, CSS, and inline JS, one file (no package.json). Desktop web app. Detector run with --platform web.
Reviewed: before.html / after.html, the Loads page (list plus detail panel). Top tasks: see which loads are late or at risk and why; reach the driver (call or text). Code only: no browser was available.
Score before: 15/24 Admitted  Task path 3 · Truth 3 · Native fit ~2 · States ~3 · Access ~1 · Specificity 3
Score after:  18/24 Outpatient  Task path 3 · Truth 3 · Native fit ~3 · States ~3 · Access ~3 · Specificity 3
Performance: Not profiled. Static lead: renderTable() rebuilds all ~40 rows with innerHTML on every selection, filter, keystroke in search, and once a minute. Fine at 40 rows. Not measured.
```

Detector: **before.html 12 findings** (5 noticeable, 7 minor). **after.html 0 findings.** The 3 `status-dot` hits were judged false positives and silenced with a named ignore comment (see Waived). The other 9 were fixed.

## Findings (before)

Line numbers are in before.html.

### Critical

- `before.html:35, 42` `body { overflow: hidden }` plus `.app { min-width: 1200px }`. Below 1200 CSS px wide (a 1280 screen at 200% zoom gives 640), the right side of the page, including the whole detail panel with Call and Text, is cut off and cannot be scrolled to. -> Below 1200px the panes stack, the page scrolls, and the table scrolls sideways inside its own box.
- `before.html:693` The phone button for each available driver is an icon with no text and no `aria-label`. A screen reader announces it as "link". -> `aria-label="Call <name>"`.
- `before.html:595-604, 776-780` Load rows are `<div>`s with a click handler. Tab can't reach a row. Arrow keys work globally, but a screen reader user gets no control and no selected state. -> The load ID becomes a real `<button>`. Only the selected row's button is in the tab order (roving tabindex, so you don't have to Tab past 40 rows), it carries `aria-current`, and focus comes back after each re-render.
- `before.html:62, 195, 229` `outline: none` on search, message, and note fields, with only a 1px border-color change in its place. No `:focus-visible` style anywhere. -> A global `:focus-visible` ring in the brand blue (a lighter blue on the dark header). The `outline: none` lines are gone.
- `before.html:13, 22` `--ink-3 #80868d` gives 3.2 to 3.7:1 on every surface it sits on. It is used for every caption: truck numbers, "delivery/eta", last contact, column labels. `--risk #b86e00` gives 3.6 to 4.0:1, used for "12m buffer", "HOS", "Temp". Both are under 4.5:1 for 11 to 12.5px text. -> `--ink-3 #62676e` (5.0 to 5.3:1), `--risk #9a5a00` (5.0 to 5.5:1), `--ok #2a7047` (5.3:1 on its pill; it was 4.46). Search placeholder `#9aa1a9` (5.2:1; it was 4.29).

### Noticeable

- `before.html:844` The **C** shortcut, hinted as "call", only opens the "How did the call go?" bar. It never dials. -> C now clicks the Call link, so it dials and then asks for the outcome, the same as the button.
- `before.html:735, 745, 259-261` The note field, message box, and search take their only label from a placeholder. The search `<label>` holds only an icon. -> Added `aria-label`s: "Note for DL-…", "Message to …", and "Search loads".
- `before.html:591` An unknown ETA was shown as a red "?" alone, which a screen reader reads as "question mark". -> "Unknown", the same word the detail panel already uses.
- `before.html:274, 760` The toast ("Text sent to …", "… assigned to …") is not announced to screen readers. -> `role="status" aria-live="polite"`.
- `before.html:787-818` After Reached, No answer, Send, Cancel, or Assign, the panel re-renders and keyboard focus drops to `<body>`. -> Focus moves to the load heading (`tabindex="-1"`).
- `before.html:153-169, 205-208` The detail panel stacked four white rounded cards with gray borders on an off-white background, each with a tracked small-caps eyebrow ("DRIVER", "RECEIVER", "ROUTE", "ACTIVITY", "WHY IT'S LATE", "DELIVERY APPT"). This is the generated default, and it competed with the one block that should stand out. -> The panel is now white. Sections are separated by hairlines and headed in 13px semibold sentence case. The tinted "Why it's late" block stays as the only box.

### Minor

- `before.html:240` `transition: .2s` on the toast animates every property. -> Only `opacity` and `transform` are animated.
- `before.html:226` The new-log-entry flash has no reduced-motion fallback. -> Off under `prefers-reduced-motion`, and so is the toast slide.
- `before.html:560, 616` The filter chips and the Delivered Show/Hide toggle don't expose their state. -> `aria-pressed` on the chips, `aria-expanded` on the toggle. The decorative SVGs get `aria-hidden`. The Loads tab gets `aria-current="page"`.
- Single-key shortcuts (C, T, J, K) can't be turned off (WCAG 2.1.4). Not changed. They only fire when focus is outside a text field.

### Ask first

- `before.html:584` Every delivered load says "POD pending upload". That line is hard-coded in the renderer, not stored in the data, so it is a claim nothing backs. -> Either add a POD status to the load data and show it from there, or drop the line. Left unchanged.
- `before.html:253-256` Drivers, Customers, and Billing are `href="#"` and go nowhere. The selected load and the filter are not in the URL, so Back and a shared link lose them. -> Put `?load=DL-24811&filter=late` in the URL. This changes navigation, so it was not done.

### Waived

- `status-dot` on `.chip .dot` and `.group .gdot`: each dot sits beside its status word (Late, At risk, On track…) and matches the row stripe, so it is a status with a text backup, not decoration. On `.stop .mk`: this is the marker on the route timeline. Silenced in after.html with `/* unslop-anything-ignore status-dot */`. No chart exists, so this was not written to `.unslop-anything/chart.md`.
- The colored stripe at the left edge of each row is a status column in a table, backed by the group heading and the variance text. It is not the `edge-stripe` tell.

### Worth keeping

- The table puts late loads first, sorted by how late they are. Each row has the variance, a one-line reason, and when the driver was last reached. This is the product.
- "Why it's late" says what happened, the effect on the appointment, and a concrete next step with names and numbers.
- Call outcome logging, quick-reply texts, a prefilled receiver update, and available drivers ranked by distance for unassigned loads.
- The dark top bar, system font stack, tabular figures, and quiet chrome.

## Case and direction

**Case: light.** The page is designed for its job. Task path and Truth are 3, and the generated tells are confined to the detail panel's cards and eyebrows. Almost everything wrong was on the access and web floor. So the plan was to fix the findings and keep the palette, type, layout, and nav. The owner had already said to go ahead.

For a light case the direction is the existing design, written down:

- **Product.** A dispatch board that shows a small trucking company's dispatcher which of about 40 loads today are late or at risk, why, and how to reach the driver.
- **Use.** At a desk all day, keyboard and mouse, scanning one dense table and acting from a side panel. Dense is right.
- **Character.** Terse, exact, a little weathered: dispatcher shorthand ("Out of HOS · rolls 11:50").
- **The bright spot.** The late and at-risk rows and the "Why it's late" block. That is where the red and amber go.
- **Signature.** The status column: a colored edge on the row plus the variance in words ("+2h 55m", "12m buffer", "HOS"), so state never depends on color alone.

## What changed (after.html)

Tokens
- `--ink-3`, `--risk`, `--ok`, and the search placeholder darkened (or, for the placeholder, lightened) to pass 4.5:1. The hues are unchanged.
- A global `:focus-visible` ring using `--accent`.

Load list
- The load ID cell is a `<button>` with a roving tabindex and `aria-current`. Enter and Space select the row, and the arrow keys keep focus on the selected row.
- Focus is restored after every table re-render, including the once-a-minute clock tick, which used to throw focus away.
- An unknown ETA shows "Unknown" instead of "?".
- Filter chips have `aria-pressed`. The Delivered toggle has `aria-expanded`.

Detail panel
- The four bordered cards became hairline-separated sections on white. Eyebrows are in sentence case. The tinted "Why" block is now the only container.
- The icon-only call link has an `aria-label`. The note field and message box have `aria-label`s. Focus goes to the load heading after a panel action.

Page
- Below 1200px the panes stack and the page scrolls, so nothing is clipped at 200% zoom. The table scrolls sideways inside its own box.
- The toast is a live region. Reduced motion turns off the flash and the toast slide.
- The C shortcut dials, like the Call button.

Not changed: data, sorting, grouping, filters, every handler's logic, nav links, and the order and position of the controls.

## Self-check

1. Cover the logo: it still could not be anything but a dispatch board. HOS, reefer temps, detention, receivers.
2. Neighbor test: the decision kept is the status column with the variance in words. A generic TMS template would give a status badge column.
3. Containers: down from 5 bordered boxes in the panel to 1 (the Why block). Inline compose and call bars appear only on demand.
4. Colors: red means late, amber means at risk, green means on track, blue means action or selection. Avatar colors only tell drivers apart.
5. Dots: the chip and group dots each sit beside their status word. Timeline markers are filled when the stop is done. None carries meaning alone.
6. Task: Call and Text are in the same place. The first Tab into the table lands on the selected load. C now dials.
7. Detector: before.html 12, after.html 0 (3 silenced as waived above). The `record.js --check` result is below.
8. Fresh look: skipped on instruction. No sub-agent was run.
9. Not checked: see below.

## Not checked

- **Nothing was rendered.** No browser or simulator was available, so this review is from code only. No screenshots were taken at 375, 768, 1280, or 1920, in dark mode, or at 200% zoom. The new stacked layout below 1200px, the hairline sections, and the focus ring are unverified by eye. Native fit, States, and Access are estimated (`~`).
- Dark mode: the page has no dark palette, and that was not added or checked.
- No real keyboard or screen reader pass. Tab order, the roving tabindex, focus restore, and what gets announced were reasoned from the code, not tested. The script passes `node --check`. Nothing more was run.
- No DOM probe was run. Contrast was computed from the hex tokens against their own backgrounds, not from rendered pixels. Inline colors such as `#3b3f44` on the Why block were not all audited.
- Performance: not profiled.
- Invented-numbers check: skipped. The loads, drivers, and phone numbers are declared sample data (555 numbers).
- Loading, error, and offline states for live data: there is no data layer in this prototype, so there is nothing to check.
- Before and after screenshots: before.png exists, but no after screenshot could be taken.

## Rewritten

- `after.html:616` "?" -> "Unknown" (ETA cell when there is no ETA. Fixes meaning by color and glyph alone.)
- `after.html:286` (new) `aria-label="Search loads"` (placeholder-label)
- `after.html:721` (new) `aria-label="Call ${c.nm}"` (control with no accessible name)
- `after.html:763` (new) `aria-label="Note for ${l.id}"` (placeholder-label)
- `after.html:773` (new) `aria-label="Message to ${to}"` (placeholder-label)
- `after.html:296` (new) `aria-label="Load details"` on the detail panel
- CSS only, the text itself unchanged: "WHY IT'S LATE", "DRIVER", "RECEIVER", "ROUTE", "ACTIVITY", "DELIVERY APPT", "PICKUP"/"DELIVERY" now display in sentence case (tracked-caps-label)

## record.js --check

```text
Wiring kept: 4/4 links, 0/0 fields, 0/0 handlers, 0/0 test ids, 9/9 ids, 0/0 routes, 1/1 files.
```

Nothing went missing. before.html is unchanged (57335 bytes, last modified 22:11).
