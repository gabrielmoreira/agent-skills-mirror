# Dockline dispatch board: unslop-anything `treat`

```text
Dr. Unslopovich's diagnosis
Verdict: The board knows why every load is late, but a keyboard can't open a single one, and the driver's two-hour silence is cut off at "ping 2h 14m a…".
Stack: single-file HTML, CSS and vanilla JS; desktop web app (dispatcher at a desk)
Reviewed: before.html / after.html, the Board screen and its load drawer. Top tasks: see which loads are late or at risk and why; reach the driver. Reviewed from code only, plus the existing before.png (1440 wide, light). Profile: prototype with declared sample data.
Score: 15/24 Admitted  Task path 3 · Truth 3 · Native fit ~2 · States ~3 · Access ~1 · Specificity 3
Performance: Not profiled. Static leads: 40 rows, full re-render via innerHTML on every action and on each search keystroke. That's cheap at this size and isn't a concern for 40 loads.

Critical
- before.html:430, before.html:493 The only way to open a load's details is a click handler on <article> and <tr>. Keyboard and screen-reader users can't reach the drawer, so they can't see the stops, hours left, activity log or "Mark resolved". -> Make the load number a real <button data-open> in each card and row.
- before.html:89 Card driver meta is nowrap + ellipsis, so the stale-ping warning, the reason DL-48230 is flagged, is the part that gets cut ("ping 2h 14m a…" in before.png). -> Let the meta line wrap.
- before.html:107, before.html:497, before.html:113 Table cells are nowrap + ellipsis with no way to read the full value: the lane shows as "Marysville, …", status notes as "Checked in, waitin" and progress as "105/14…" at 1440 wide. -> Let the lane and customer wrap onto the row's second line, add a title to status notes, and narrow the progress bar so the miles fit.
- before.html:20, before.html:55, before.html:46 body has overflow:hidden, the height is calc(100vh - 114px) with a fixed-height top bar and strip, and the search box is a fixed 300px. Below about 1100px, or at 200% zoom, the stat strip and the right part of the board are clipped with no scroll. -> Use a flex column shell, a wrapping strip, and a stacked, scrollable layout under 1100px.
- before.html:34, before.html:163 The search and note inputs use outline:none with only a 1px border change. No control on the page has a focus style in the palette. -> Use a global :focus-visible ring in the accent color, light blue on the dark top bar.
- before.html:10 --ink-3 #7a838e is about 3.9:1 on white and lower on #fafbfc, and it's used for 12px body text: ping times, table subs, card meta, column labels. -> Change it to #646c76 (about 5.3:1).

Noticeable
- before.html:124, before.html:539-544 The drawer isn't a dialog, focus stays behind it when it opens, and when it closes its old content stays offscreen and in the Tab order. Re-renders inside it drop focus to <body>. -> role="dialog" aria-modal; move focus to the load heading on open and back to the load's button on close; make the drawer inert while closed and the page behind it inert while open; keep focus on the control just used after an action.
- before.html:184, before.html:579 The search and note fields have only a placeholder as a label. -> Add visually hidden <label>s.
- before.html:428, before.html:562, before.html:601 "Assign driver" silently assigns Lena Park. The label doesn't say what happens. -> Label it "Assign Lena Park", which is what the code does and what the card's Next line suggests.
- before.html:66-70 Three signals say the same thing on each flagged card: a 4px colored stripe, the colored chip and the group heading [edge-stripe]. -> Drop the stripe; the chip and the heading carry the status in words.
- before.html:65, before.html:137 Tracked small-caps eyebrows ("LATE · 4", "DRIVER", "STOPS", "ACTIVITY") [tracked-caps-label]. -> Use sentence-case 13px semibold headings.

Minor
- before.html:46 All six counts in the strip are boxed, so containers compete with the two that matter. -> Only "late" and "at risk" keep a tinted box; the rest become plain counts.
- before.html:485 Tabs don't expose which one is on. -> aria-pressed.
- before.html:176 The current nav item isn't announced. -> aria-current="page".
- before.html:530, before.html:548 Em dashes in interface strings [em-dash]. -> Use a comma.
- before.html:579 The "Add" button. -> "Add note".
- before.html:122-124 Transitions have no reduced-motion fallback. -> Turn transitions off under prefers-reduced-motion.

Ask first
- before.html:450 "10 not yet handled" counts only contacts made on this page, so DL-48230 (two logged voicemail calls) and DL-48197 (receiver already called) still count as not handled. Deciding what counts as handled changes the logic. Proposal: count a flagged load as handled when its log has a dispatcher entry since it was flagged.
- before.html:606-610 "Mark resolved" moves a load off the attention list with no undo. Proposal: an "Undo" toast for about 8 seconds.
- before.html:176-180 Nav links are href="#" (the other pages don't exist in this prototype). Fill in the real routes when they exist.
- before.html:172 The blue truck mark and the #1d4ed8 accent follow the generic "one blue accent" look, but they're the product's only brand marks, so I kept them. Confirm whether Dockline has a brand color.
- The tab and search state isn't in the URL, so it's lost on reload or back. Proposal: ?tab= and ?q=. This changes the URL behavior.

Worth keeping
- Each flagged card says why ("Held at shipper 3h 20m", "No GPS ping for 2h 14m") and what to do next. This is the product's signature and it's specific to dispatch.
- Call and Text are real tel:/sms: links, one click away on every flagged card, and contact is recorded on the card ("✓ Called 1:48 PM").
- Flagged loads sit on the left and everything else is in a dense table: density that fits 40 loads a day.
- Status is always a word (chip text), never color alone. Tabular figures. The `/` shortcut focuses search. Escape closes the drawer. Search has empty states.

Not checked
- No browser or simulator was available, so this was reviewed from code. Rendering, light/dark, the widths 375/768/1280/1920 and 200% zoom weren't checked visually. The narrow-layout fix is untested.
- No dark mode exists (light only, as before). I didn't add one.
- Keyboard walk-through, screen reader output and focus order: reasoned from code, not tested.
- The DOM probe wasn't run (it needs a browser).
- Performance: not profiled.
- The invented-numbers check was skipped: the data is declared as sample data (the clock is a demo).
- The fresh-look sub-agent was skipped, as instructed.
- The script was syntax-checked only (`new Function` over the <script> body: OK). It wasn't executed in a DOM.
```

## Case and direction

**Case: light.** The screen is mostly designed: real dispatch nouns, a reason and a next step for every flagged load, and a dense table. Neither Task path nor Truth is 2 or lower. The generated tells are few (a stripe, eyebrows, boxed stats). The failures are in access and the web floor, not in identity. I kept the palette, type, layout and brand, and fixed only the findings.

Direction (the existing product, restated rather than invented):
- **Product.** A board that shows a small trucking company's dispatcher which of today's ~40 loads are late or at risk, why, and how to reach the driver.
- **Use.** At a desk all day, mouse and keyboard, glanced at between phone calls. It stays dense.
- **Character.** Plain-spoken, exact, a little urgent.
- **The bright spot.** The Needs attention column: late red and at-risk amber live there and in the two counts that match it. Everything else stays neutral.
- **Signature.** The "why / Next:" pair on every flagged load.

## Score

| Dimension | Before | After | Reason after |
|---|---|---|---|
| Task path | 3 | 4 | Every load opens from the keyboard. Call/Text are unchanged and in place. The flagging reason is no longer clipped. |
| Truth | 3 | 3 | The Assign button now says who it assigns. The "not yet handled" count still ignores logged calls (Ask first). |
| Native fit | ~2 | ~3 | Real buttons, a dialog with focus management, a labelled search, aria-current. URLs still don't hold the tab or search. |
| States and input | ~3 | ~3 | Focus, hover, pressed and empty states are present. There's no undo on resolve. Loading and error don't apply to static data. |
| Access | ~1 | ~3 | Focus rings, 5.3:1 secondary text, labels, reduced motion and a reflow layout. Not verified in a browser. |
| Specificity | 3 | 3 | Fewer containers and no eyebrows. The one-blue-accent brand is kept pending Ask first. |
| **Total** | **15/24 Admitted** | **19/24 Outpatient** | |

Task path 3 -> 4 · Truth 3 -> 3 · Native fit ~2 -> ~3 · States ~3 -> ~3 · Access ~1 -> ~3 · Specificity 3 -> 3

## Detector

- before.html: **8 findings** (4 noticeable, 4 minor): focus-removed ×2, placeholder-label ×2, tracked-caps-label ×2, status-dot ×1, template-punctuation ×1.
- after.html: **2 findings** (2 minor). Both were checked and kept:
  - `status-dot` (the `.stop:before` rule): these are the stop markers on the drawer's pickup → delivery timeline rail, filled for done and blue for current. A timeline rail is excluded from this tell.
  - `template-punctuation` (the drawer driver meta line, "(614) 555-0142 · Truck T-114 · Trailer V-2207"): labelled operational data, not decorative meta.
- An intermediate run also flagged `vague-button` on the new load-number buttons (accessible name "DL-48213 details"). I changed the name to "Open DL-48213" and it cleared.

## What changed (after.html, Board screen and drawer)

Tokens and shell
- `--ink-3` is #7a838e → #646c76, for contrast.
- Global `:focus-visible` ring (accent; #60a5fa on the dark top bar). Removed `outline:none` from the search and note inputs. Added a `.sr` visually hidden utility.
- The body is a flex column, and `.main` uses `flex:1` instead of `calc(100vh - 114px)`. The top bar and stat strip have a min-height and the strip wraps. Added `minmax(0,1fr)`.
- Under 1100px (narrow windows, 200% zoom) the page scrolls, the top bar wraps, the search goes full width, the two columns stack, and the table scrolls sideways at a 960px minimum width.
- Transitions are off under `prefers-reduced-motion`. The drawer is `max-width:100%`.

Needs attention cards
- Removed the 4px colored left stripe. Group headings are sentence case at 13px semibold instead of tracked 11px caps.
- The load number is a `<button data-open>` (screen-reader name "Open DL-…"). The whole card stays clickable with the mouse.
- The driver meta line wraps, so the stale-ping warning is no longer truncated.
- "Assign driver" → "Assign Lena Park".

Summary strip
- Only "late" and "at risk" keep tinted boxes; the other four counts are unboxed.

Loads table
- The load number is a `<button data-open>`. Customer and lane wrap (lane on two lines, origin → / destination), matching the two-line rows. Status notes keep the ellipsis but carry a `title` with the full text. The progress bar is 70 → 48px so the "x/y mi" fits.
- Tabs expose `aria-pressed` and keep focus after switching.

Top bar
- The search has a hidden `<label>` "Search loads (press /)". The Board link has `aria-current="page"`. The search icon is `aria-hidden`.

Drawer
- `role="dialog" aria-modal="true"`. Focus moves to the load heading on open. Close (button, Escape, scrim) returns focus to the load's button. The drawer is `inert` and `visibility:hidden` when closed, and the page behind it is `inert` while it's open. After Call, Text, Notify or Resolve inside the drawer, focus returns to the same control, or to the heading if that control is gone.
- The close button has `aria-label="Close"`. The note field has a hidden label. Section headings are sentence case.

Not changed: data, counts, status logic, the actions' effects, tel:/sms: links, nav, brand mark, accent color, layout order.

## Self-check

1. Cover the logo: the why/Next lines, HOS, reefer temps, POD and detention could only belong to a dispatch board. Yes, it's this product.
2. Neighbor test: another dispatch tool could get the same table. The changed decision is that status color now lives only in words (chips and counts), not in stripes.
3. Containers: down. The 10 card stripes are gone and 4 stat boxes were unboxed.
4. Colors: red = late, amber = at risk/stale/POD missing, green = delivered/contacted, blue = in transit and the accent, purple = at a stop. Each one is a status.
5. Dots: only the timeline markers, which have text backup (Pickup / On the road / Delivery with times).
6. Task: Call/Text haven't moved. Opening a load is now one Tab stop per load.
7. Detector 8 → 2, both explained. record --check: all wiring kept.
8. Fresh look: skipped, as instructed.
9. Not checked: see above, including performance.

## Rewritten

- after.html (card driver row, `card()`) "Assign driver" -> "Assign Lena Park" (button says what happens / vague-button)
- after.html (drawer, no-driver block) "Assign driver" -> "Assign Lena Park" (same)
- after.html (drawer problem title) "Late — ETA unknown" -> "Late, ETA unknown" (em-dash)
- after.html (`logFor`) "Delivered — POD not uploaded yet" -> "Delivered, POD not uploaded yet" (em-dash)
- after.html (note form button) "Add" -> "Add note" (vague-button)
- after.html (note input placeholder) "Add a note (e.g. receiver moved appt to 3:30)" -> "e.g. receiver moved appt to 3:30" (placeholder-label: the instruction moved to a real label)
- after.html (new hidden label) "Note on DL-…" (placeholder-label)
- after.html (new hidden label) "Search loads (press /)" (placeholder-label)
- after.html (new hidden text on load buttons) "Open DL-…" (clickable-div fix)
- after.html (close button) aria-label "Close" added (icon-only control)
- after.html (group headings) "LATE · 4" / "AT RISK · 6" rendered via CSS caps -> "Late · 4" / "At risk · 6". The text is unchanged; only the caps styling was removed (tracked-caps-label).
- after.html (drawer headings) "DRIVER" / "STOPS" / "ACTIVITY" via CSS caps -> "Driver" / "Stops" / "Activity" (tracked-caps-label, styling only)

The sample data strings (why/next/log text, which use em dashes) were left as they are: they're sample data, not interface copy.

## record.js --check

```
Wiring kept: 5/5 links, 1/1 fields, 0/0 handlers, 0/0 test ids, 15/15 ids, 0/0 routes, 1/1 files.
```

before.html was left unchanged (46120 bytes, modified 22:10, before the run).
