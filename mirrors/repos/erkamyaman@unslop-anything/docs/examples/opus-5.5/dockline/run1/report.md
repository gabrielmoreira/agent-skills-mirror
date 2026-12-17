# Dockline dispatch board: treat

```text
Dr. Unslopovich's diagnosis
Verdict: A dispatcher's board that knows exactly why each load is late, then crops "+3h 30m" to "+3h …", hides the Lane column at its own minimum width, and locks keyboard and zoom users out of the list they came for.
Stack: one plain HTML, CSS and JS file (no framework); desktop web app; sample data for one day (Sat Dec 12, 10:42 CST)
Reviewed: before.html → after.html, the main dispatch page (Needs attention list, Today's loads board, load detail). Top tasks: see which loads are late or at risk and why; reach the driver. Reviewed from code only, plus the committed before.png (1440 wide, may be stale). Profile: prototype or mock-up.
Score (before): 15/24 Admitted  Task path 3 · Truth 3 · Native fit ~2 · States ~3 · Access ~1 · Specificity 3
Performance: Not profiled. Static leads: every render rebuilds all three columns with innerHTML (renderAll on every selection, j/k press and call click). That is fine for about 40 rows but resets focus and scroll inside the detail pane.
```

The task path is strong. The board shows the problem loads first, each with its cause and a next step written in the dispatcher's terms. A call button sits on every attention card and on the driver panel, and there are message drafts for the driver and the customer. The work was the floor (keyboard, names, contrast, zoom) and a column layout that hides the numbers the dispatcher came to read.

## Critical

- `before.html:35-36` `body { min-width: 1280px; overflow: hidden }`. Body overflow carries over to the viewport, so the page can't scroll horizontally. At 200% zoom on a 1440 screen (about 720 CSS px), the load detail and most of the board are cut off and can't be reached. → `overflow-x: auto; overflow-y: hidden`. The panes still scroll on their own, and the page can now scroll sideways when zoomed. (Computed from CSS, not rendered.)
- `before.html:62, 331` The side columns are fixed at 348 + 404 px, and the board's fixed table columns add up to 574 px. At the declared 1280 minimum, the board is about 526 px wide, so the Lane column (`<col>` with no width) gets 0 px. It is 114 px at 1440 (before.png shows "Cedar Rapids…", "→ Kansas City,…"). → The side columns now use `clamp(272px, 22vw, 348px)` and `clamp(332px, 27vw, 404px)`. Load and Driver are narrower (132→112 and 130→120), Delivery is wider (136→144), and the table has `min-width: 640px`. Estimated Lane width is now about 100 px at 1280 and about 180 px at 1440, up from 0 and 114. (Computed, not rendered.)
- `before.html:750` The Delivery cell reads "ETA 13:30 · +3h 30m". At 136 px it is cut to "ETA 13:30 · +3h …", so the board crops the number it exists to show (how late). → The delta comes first: "+3h 30m · ETA 13:30". If the line is cut now, the ETA goes, and the detail pane still shows it.
- `before.html:692` Attention cards are `<div tabindex="0">` with a click handler, no role and no name. Enter works through a global key handler (978); Space does not, and a screen reader hears only the card's text. `before.html:762` Board rows are clickable `<tr>`s with no focusable element, so Tab never reaches a load. j/k works but announces nothing. → The issue title on each card is now a `<button class="c-open">`, and the load ID in each row is a `<button class="row-open">`. Both carry `aria-current` when selected, and focus returns to the same button after the re-render. The card and row mouse clicks work as before. The global Enter-on-card handler was removed because the buttons replace it.

## Noticeable

- `before.html:15` `--faint: #8a929c` is 3.15:1 on white and 2.99:1 on the table header. It is used for load IDs on cards, filter counts, log times and the search hint. → `#646d78`: 5.25:1 on white, 4.98:1 on `#f8f9fa`, 4.58:1 on the selected card tint.
- `before.html:145` Handled cards use `opacity: .62`, which puts muted text at 2.60:1. → Opacity removed. A handled card loses its colored stripe, has a muted, lighter-weight title, and sits under "Handled · n", which is enough to tell it apart.
- `before.html:326, 732` The filters are `role="tablist"` and `role="tab"` with no tabpanels and no arrow-key behavior, and the arrow keys are already used for row selection. → Delete the false roles: `role="group" aria-label="Filter loads"` and `aria-pressed` on each filter button.
- `before.html:879` The note input's only label is its placeholder [`placeholder-label`]. → `aria-label="Add a note"`. The example placeholder stays.

## Minor

- `before.html:86` A dot inside every status pill, on top of the tint and the word [`status-dot`]. That is a third signal for the same status. → Removed.
- `before.html:210, 225, 264` Small gray tracked capitals on "Driver", "Route", "Activity & notes", "Next step", "Pickup" and "Delivery" [`tracked-caps-label`]. → Sentence case, 12 to 12.5 px, no letter spacing. The table header and the issue tag ("NO CONTACT · APPT MISSED") keep their capitals: one is a column header and the other is the alert's status line.
- `before.html:283` `transition: .18s ease` animates every property, with no reduced-motion fallback [`transition-all`]. → `opacity, transform` only, plus `prefers-reduced-motion: reduce` → `transition: none`.
- `before.html:303` The "DR" avatar's name is only in `title`. → `role="img" aria-label="Signed in as Dana Reyes, dispatcher"`.
- `before.html:321, 323` The search icon and the "/" key hint are announced. → `aria-hidden`, and `aria-keyshortcuts="/"` on the input.

## Ask first

- `before.html:922` Clicking a Call link logs "Called Dwayne Pruitt at …" and shows "Calling …" before anything connects. On a desktop with no `tel:` handler, nothing happens, but the log says a call was made. Proposed: log "Call started" only when the softphone confirms it, or word it as "Opened call to …". This touches the activity log, so the owner decides.
- `before.html:963-970` Send shows "Text sent to …" or "Update sent to …" and marks the customer notified, but nothing is sent. That is fine for a prototype. Before real use, it needs the real send, an error state, and no success message until the send is confirmed.
- The selected load and the active filter are not in the URL, so Back, reload and sharing a link to "DL-24812" all lose them. Proposed: `#DL-24812` and `?filter=attn`. This changes navigation, so ask.
- There is no layout under 1280 px. At 200% zoom the page now scrolls sideways instead of clipping. A stacked layout (attention over board, detail as a side sheet) would remove that scroll, but it is a layout change.
- There is no dark palette. A dispatcher on a night shift might want one. That is a visual identity decision.

## Worth keeping

- The attention list. Each card gives the reason and the delta in the dispatcher's words ("Trailer tire blowout on US-63 N", "+3h 30m", "Customer not notified"), and the detail pane gives the next step with names and numbers.
- One-click Call as a real `tel:` link on every attention card and in the driver panel, plus message drafts that already know the cause.
- Status in words everywhere (pill text, issue tag, delta), so color is never the only signal.
- Tabular figures, a real `:focus-visible` ring, `/` to search, j/k to move, Escape to clear.
- Undo for "Mark handled" through Reopen, and a `role="status"` toast.

## Case and direction

**Light.** The screen is clearly designed for this product, and the generated look is limited to a few tells (pill dots, tracked capitals, white panels with gray borders). Nothing scored 2 or less on Task path or Truth. As treatment.md says for a light case, the direction is the existing brand, and no new one was written. Navy bar, the truck mark, the blue accent, the late/at-risk/pickup/transit/delivered colors and the system font all stay. Only the findings above were fixed. The Ask first items were not touched.

## What changed (after.html, one screen)

- Layout: side columns use `clamp()`, and the board's table columns were re-balanced, with a table minimum width. The page scrolls sideways instead of clipping (lines 36-37, 63, 185, 333).
- Tokens: `--faint` darkened (15).
- Cards: the title is a real button with `aria-current`; the opacity dim on handled cards was removed (132-135, 149-150, 696).
- Board: the load ID is a real button with `aria-current`; the delivery delta comes before the ETA (752, 766).
- Filters: false tab roles replaced with a labeled group and `aria-pressed` (328, 734).
- Detail: sentence-case section labels; the note input has a label (214, 226, 265, 881).
- Pills: decorative dot removed (82-86).
- Toast: named transition properties, reduced-motion fallback (284-287).
- Header: avatar name exposed; search icon and key hint hidden from screen readers (305, 323-325).
- Keyboard: focus goes back to the button after selecting; the now-unused Enter-on-card handler was removed (928-940).

## Score

| Dimension | Before | After | Why after |
|---|---|---|---|
| Task path | 3 | 4 | Lane and the late amount stay visible at 1280; reason, next step and Call are one click from the list |
| Truth | 3 | 3 | Sends and calls are still simulated and logged as done (Ask first) |
| Native fit | ~2 | ~3 | Real buttons, no false tab roles; selection and filter are still not in the URL |
| States | ~3 | ~3 | Empty, no-match, stale-ping and handled states exist; no loading or error state because the data is static, and the send has no failure path |
| Access | ~1 | ~3 | Everything reachable by Tab and named, faint text passes 4.5:1; zoom reflow is a horizontal scroll, and 11 px table headers remain |
| Specificity | 3 | 3 | Built from dispatch content; the chrome is still white panels with gray rules and one blue accent |
| **Total** | **15/24 Admitted** | **19/24 Outpatient** | |

Task path 3 -> 4 · Truth 3 -> 3 · Native fit 2 -> 3 · States 3 -> 3 · Access 1 -> 3 · Specificity 3 -> 3

## Self-check

1. Cover the logo: no. The page is the loads, their causes and the drafts, so it could not belong to another product.
2. Neighbor test: another dispatch tool could share the three-pane frame. What sets this one apart is that the delivery cell leads with the delta and every attention card ends in a next step. That was kept, and the delta-first order made it stronger.
3. Containers: same count; one tint was removed (the opacity dim) and no containers were added.
4. Colors: every color still marks a status (late, at risk, pickup, transit, delivered, no driver), selection, or the accent for actions.
5. Dots: pill dots removed. Each status keeps its word. The remaining dot is the route timeline marker (see the detector below).
6. Task: Call and the attention list are where they were. Each load is now reachable with Tab as well as j/k.
7. Detector and wiring: see below.
8. Fresh look: skipped at the owner's request. No sub-agent was run.
9. Not checked: listed below.

## Detector

- before.html: **4 findings** (1 noticeable, 3 minor): `status-dot` at 86 and 257, `transition-all` at 283, `placeholder-label` at 879.
- after.html: **1 finding** (1 minor): `status-dot` at 258. Kept: it is the route timeline's stop marker (`.stop::before`, filled when the stop is done), a timeline rail, which tells.md exempts. It is not silenced in code.

## Wiring check

`node scripts/record.js after.html` before the first edit, then `node scripts/record.js --check after.html` after:

```text
Wiring kept: 0/0 links, 2/2 fields, 0/0 handlers, 0/0 test ids, 10/10 ids, 0/0 routes, 1/1 files.
```

Nothing went missing. The script was also parsed with `new Function()` and has no syntax errors.

## Rewritten

- `after.html:752` "ETA 13:30 · +3h 30m" -> "+3h 30m · ETA 13:30" (the same pattern for "… · 12m early" and "… · on time"; truncated value, the delta first)
- `after.html:305` (new accessible name) "" -> "Signed in as Dana Reyes, dispatcher" (control with no accessible name)
- `after.html:328` (new accessible name) "" -> "Filter loads" (false tablist replaced by a group)
- `after.html:881` (new accessible name) "" -> "Add a note" (`placeholder-label`)

Visible label text is unchanged except for case: "Driver", "Route · 140 mi", "Activity & notes", "Next step", "Pickup" and "Delivery" were already written this way in the source and had been uppercased only by CSS.

## Not checked

- Nothing was rendered: no browser or simulator was available here. All layout claims (Lane width at 1280, the cut Delivery text, clipping at 200% zoom, the new column widths) are calculated from the CSS, not measured. No screenshots at 375, 768, 1280 or 1920, no dark mode, no 200% zoom, and no DOM probe. before.png is a committed 1440-wide screenshot and may be out of date.
- Keyboard and screen reader behavior was not tried. Tab order, focus returning after re-render, `aria-current` and `aria-pressed` announcements, and Space and Enter on the new buttons are all read from the code.
- Contrast was calculated for `--faint`, muted text and the old handled-card opacity only. The pill tints, the navy top bar text and the colored state text were not checked across the board.
- Performance: not profiled.
- The fresh-look sub-agent: skipped at the owner's request.
- Invented-numbers check: skipped. The data is declared sample data for one day.
- No dark palette exists, so dark mode could not be checked.
- `.unslop-anything/chart.md` does not exist; scope and brand were inferred from the code. Run `chart` to record them.
