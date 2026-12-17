# Fernly home: unslop-anything `treat`

## Diagnosis (before)

```text
Dr. Unslopovich's diagnosis
Verdict: The Add plant button parks on top of the fourth Water button, and the screen tells you "4" four different ways before you get to the plants.
Stack: Single-file HTML/CSS/JS mock-up of a native iPhone app (390×844). Judged as iOS. Detector run with --platform mobile.
Reviewed: Home screen (Today tab) and the Add plant sheet. Top tasks: see what needs water today and mark it watered; add a plant. Code only, plus the existing before.png (dark mode, made earlier, not by me).
Score: 13/24 Admitted  Task path 2 · Truth 3 · Native fit ~2 · States ~2 · Access ~2 · Specificity 2
Performance: Not profiled. Static leads: 12 rows rendered at once (fine at this size); render() rebuilds both lists with innerHTML on every water tap.
```

### Critical
- `before.html:136-140, 252` The floating "Add plant" button (bottom-right, `bottom:104px`) sits over the right-hand column where every row's Water button lives. In before.png it covers the fourth row's Water button at rest. The top task's control is hidden by the third-most-important one. -> Move Add plant into the header's top-right slot (the iOS spot for "add to this list"), drop the FAB.
- `before.html:13` `--ink-3 #8C958F` on `--bg #F4F1EA` is 2.73:1 (3.08:1 on white). Used for the date, section counts, tab labels, hints and the disabled Save. Dark `--ink-3 #75817A` on the surface is 4.00:1. -> Darken to `#626B65` (4.89:1) light and `#848F88` (4.85:1 on surface) dark.
- `before.html:108, 398` Row meta is `nowrap` + ellipsis; in before.png "Living room · every 10 da…" is cut and can't be read anywhere else on the screen. -> Let meta wrap; give the Water button less of the row.
- `before.html:250, 525-526` After adding a plant the toast still shows "Undo", and tapping it does nothing (`undo = null`). A control that looks right and does nothing. -> Show Undo only when there is something to undo.

### Noticeable
- `before.html:278, 167-172` The closed sheet is only moved off-screen; its fields and buttons stay in the tab and VoiceOver order behind `aria-hidden="true"`. -> Hide it with `visibility` once it is off-screen.
- `before.html:225-237, 240, 245, 372-387` Count said four times: headline "4 plants are thirsty", ring "0/4", "0 of 4 watered today", and "4 left". The "12 plants" next to "Coming up" labels a section that holds 8. -> Keep the headline and one line of advice; drop the ring card and both side counts.
- `before.html:96-112` A card with a shadow per row, a pastel tile behind every glyph, and pill tags: the new generated default (tells §6: card per row, `icon-tile`, pills). -> One inset grouped list per section with separators; glyph bare in its leaf colour; status as coloured text.
- `before.html:72` Date in tracked uppercase gray (`tracked-caps-label`). -> Sentence case, secondary label colour.
- `before.html:383, 398, 419, 433, 452` Middle-dot meta and em dashes in short UI copy (`template-punctuation`, `em-dash`). -> Commas and full stops.
- `before.html:110, 114-115` Light-mode tag text (blue 3.64:1, terracotta 3.90:1 on their tints) and white on the Water blue (4.42:1) under 4.5:1. -> `--water #2A6FA6` (5.35:1 with white), `--late #A84A2B` (5.06:1 on bg); tints dropped.
- `before.html:115, 122, 188, 199, 160, 176` Targets under 44pt: Water 40, Water early 38, chips 36, stepper 40, Undo and sheet Cancel/Add ~28. -> 44pt.

### Minor
- `before.html:157` `transition: all` on the toast (detector `transition-all`). -> Transform and opacity only.
- No `prefers-reduced-motion` handling for the slide-out, sheet, and smooth scroll. -> Honour it.
- `before.html:345-349` Glyph colours chosen once from `matchMedia` at load, so they stay wrong after a light/dark switch. -> Move the colour into CSS.
- `before.html:431` Dead line `const n = later => later;`.

### Ask first
- `before.html:257-274` The tab bar's four tabs are buttons that do nothing (the mock's own notes say "for show only"). Wiring or removing them changes navigation structure. Left as it is.
- Removed the "MR" avatar (a `div` with `aria-label="Profile"`, not a control, invented initials) to make room for Add plant. If a profile entry is wanted, it belongs under Settings.
- Moved Add plant from a bottom-right FAB to the header. I judged it not a frequently used control (people with 12 plants add one rarely; watering is the daily task) and the move fixes the Critical overlap. Reverting is one block of markup.

### Worth keeping
- The hand-drawn glyph per plant type (monstera, fern, trailing, succulent…). Nothing else in the category has them.
- The voice: "4 plants are thirsty today", "Everyone's had a drink", "Fern in the shower".
- Undo toast in place of a confirmation; overdue-first ordering; the "Next watering: …" hint in the sheet; the sheet itself (grabber, Cancel/Add, disabled Add until a name).
- A real dark palette, not an inversion.

## Case

**Heavy**, by the rule in treatment.md (Task path 2). The palette and voice are the product's own, so they stayed; layout, containers, punctuation and states changed.

## Direction

- **Product.** Fernly tells one person which of their twelve houseplants need water today and lets them log it in one tap.
- **Use.** A quick morning round, one-handed, watering can in the other hand, walking from room to room. Big Water targets on the right; every due plant visible without scrolling.
- **Character.** Practical, warm, a bit cheeky.
- **The bright spot.** The "Water today" list: overdue status in terracotta, Water buttons in water blue. Everything else is neutral.
- **Signature.** The per-plant leaf glyph, drawn bare in that plant's own green.

The owner said to go ahead, so I didn't wait for approval on the direction.

## What changed (after.html)

Tokens
- `--ink-3` light `#626B65`, dark `#848F88`; `--water` light `#2A6FA6`; `--late` light `#A84A2B`; `--line` a bit stronger so separators show. Dropped the unused `--shadow` and `--late-soft`. `after.html:8-41`
- Added a `prefers-reduced-motion` rule. `after.html:38-40`

Home screen
- Header: "Add plant" is now a 44pt tinted button at top-right (`id="addBtn"` kept, same handler, focus still returns to it when the sheet closes). FAB and avatar gone. `after.html:193-203`
- Date in sentence case, 15pt secondary. Headline 34pt (large title) with no forced `<br>`; one advice line under it ("2 overdue. Start with Monty."). Ring card, "N left" and "12 plants" removed. `after.html:204-206, 331-339`
- Rows: each section is one rounded inset list with hairline separators inset to the text; no card shadows. The glyph has no tile and its colour comes from CSS (`--h`), so it follows dark mode. `after.html:85-93, 314-317`
- Due rows: name (17pt), status as text ("2 days overdue" in terracotta, "Due today" in secondary), then "Living room, every 7 days" that wraps instead of truncating. Water button 44pt tall. `after.html:341-354`
- Coming-up rows: "Living room, last watered 5 days ago", wraps; Water early button 44×44; "Done ✓" uses a class, not an inline style. `after.html:368-376`
- Empty state left-aligned, icon beside the text. `after.html:113-116, 355`

Toast and sheet
- Toast animates transform and opacity only. Undo is hidden when nothing can be undone, which fixes the dead Undo after adding a plant. Undo target is 44pt. `after.html:135-139, 403-408, 478`
- Sheet is `visibility: hidden` once closed, so its fields leave the focus and VoiceOver order. Cancel/Add, chips and stepper buttons are 44pt. `after.html:148-151, 155, 166, 176-178`
- Smooth scroll to a new plant respects Reduce Motion. `after.html:481-483`
- Removed the dead `const n = later => later;`.

Unchanged: the data, due-date maths, sorting, grouping, watering and undo logic, the add-plant form fields, the tab bar, the status bar.

## Score

| Dimension | Before | After | Why after |
|---|---|---|---|
| Task path | 2 | 4 | Nothing covers the Water buttons; due plants come first, one tap, undo. |
| Truth | 3 | 4 | No dead Undo; no "12 plants" on an 8-plant section; sample data is declared as sample. |
| Native fit | ~2 | ~3 | Inset grouped list, add in the nav-bar spot, large title. The tab bar still does nothing (Ask first). Sheet has no drag-to-dismiss. |
| States and input | ~2 | ~3 | Hidden sheet leaves focus order, Reduce Motion handled, Undo state correct. No error/offline states, but there is no network in this mock. |
| Access | ~2 | ~3 | Contrast at or above 4.5:1 for text in both themes (computed), 44pt targets. Fixed px type: nothing follows Dynamic Type in the HTML mock. |
| Specificity | 2 | 3 | Card stack, tiles, pills, tracked caps and ring card gone; glyphs and voice carry the screen. |
| **Total** | **13/24 Admitted** | **20/24 Outpatient** | |

Task path 2 -> 4 · Truth 3 -> 4 · Native fit ~2 -> ~3 · States ~2 -> ~3 · Access ~2 -> ~3 · Specificity 2 -> 3

## Self-check

1. **Cover the logo.** The leaf glyphs, "thirsty", and watering-can rows only fit a plant app. Passes.
2. **Neighbour test.** A competitor would get a card per plant with a photo tile and a progress ring. The changed decision: glyphs drawn bare in each plant's own green, with no tile and no ring.
3. **Containers.** Down from 13 cards + 1 summary card + ~12 pill tags + 12 tiles to 2–6 grouped lists (one per section or day group).
4. **Colours.** Green = brand and done, blue = water action, terracotta = overdue. The glyph hues tell plants apart and sit in one family.
5. **Dots and pills.** None left. Overdue is text ("2 days overdue") as well as colour.
6. **The task.** The Water buttons stay on the right, in thumb reach, and nothing covers them any more. Add plant moved to the top-right (see Ask first).
7. **Detector and record.** Detector after: 0 findings. record --check: 5 ids gone, all deliberate (below).
8. **Fresh look.** Skipped, as instructed.
9. **Not checked.** Listed below.

## Detector

`node …/scripts/detect.js <file> --platform mobile`

- before.html: **1 finding** (1 minor): `before.html:157 minor transition-all Transition on every property`. Exit 2.
- after.html: **0 findings**. "Dr. Unslopovich found nothing in 1 file." Exit 0.

Many of the tells above (card per row, tiles, tracked date, middle dots in JS template strings, em dashes, contrast) were found by reading the code; the detector did not flag them.

## record.js --check

```text
Wiring kept: 0/0 links, 0/0 fields, 0/0 handlers, 0/0 test ids, 25/30 ids, 0/0 routes, 1/1 files.

Missing:
  id       ringArc   was at after.html:229
  id       ringText   was at after.html:231
  id       sumTitle   was at after.html:234
  id       todayCount   was at after.html:240
  id       plantCount   was at after.html:245
```

Exit 2. All five were removed on purpose and only this file's own `render()` used them. `ringArc`, `ringText`, `sumTitle` belonged to the progress ring card, which repeated the headline's count. `todayCount` ("4 left") repeated the headline too. `plantCount` showed "12 plants" beside a section that holds 8. If anything outside this mock-up uses these ids, put the ring back: it is the one block in before.html at lines 225-237. Every other id, including `addBtn`, `undoBtn`, `sumSub`, the sheet and every form field, is still there and wired.

## Rewritten

- `after.html:333` "N plants are<br>thirsty today" -> "N plants are thirsty today" (forced line break removed, so the text can wrap at any size)
- `after.html:334` "Everyone's<br>had a drink" -> "Everyone's had a drink" (same)
- `after.html:338` "${overdue} overdue · start with ${name}" -> "${overdue} overdue. Start with ${name}." (template-punctuation)
- `after.html:338` "Nothing overdue — nice work" -> "Nothing overdue. Nice work." (em-dash)
- `after.html:337-339` (removed) "Next up: ${name}, ${day}" as the subline when nothing is due, because the empty state says the same thing (duplicate copy)
- `before.html:381` (removed) "${done} of ${total} watered today" / "All done for today" (stat card repeating the headline)
- `before.html:386` (removed) "${n} left" (duplicate count)
- `before.html:387` (removed) "${plants.length} plants" (wrong count for the section it labelled)
- `after.html:344` tag "N days overdue" / "Due today": wording unchanged, now plain status text instead of pills (static pill)
- `after.html:351` "${room} · every N days" -> "${room}, every N days" (template-punctuation)
- `after.html:371` "${room} · Last watered N days ago" -> "${room}, last watered N days ago" (template-punctuation)
- `after.html:384` "${name} is next — ${day}." -> "${name} is next, ${day}." (em-dash)
- `after.html:403` "${name} watered · next in N days" -> "${name} watered. Next in N days." (template-punctuation)
- `after.html:202` FAB "Add plant" with aria-label "Add a plant" -> header button "Add plant", which is now its accessible name too (label matches what is shown)
- `before.html:220` (removed) avatar "MR" (placeholder initials)

All the copy is inline in this file; there is no translation file.

## Not checked

- **Nothing was rendered.** No simulator or browser is available here. There are no after screenshots, and nothing was checked in light mode, dark mode, at the largest text size, or on an SE-width screen. Layout claims, such as all four due rows fitting above the tab bar, are estimated from CSS. before.png (dark, made earlier) is the only image of either version.
- No control was tapped or tabbed through. The watering flow, Undo, the sheet's open/close, focus return, and Escape were checked by reading the code. The inline script parses (checked with `new Function`), but it was not executed.
- **Dynamic Type.** The mock uses fixed px sizes. Sizes now follow the iOS text-style sizes (large title 34, title3 20, body 17, subheadline 15, footnote 13), but a native build needs real text styles for the screen to scale.
- **Contrast** was computed from hex token pairs with a script, not measured on rendered pixels. The glyph HSL colours and translucent separators were not measured.
- **VoiceOver order and announcements** were not tested.
- **Performance.** Not profiled.
- The DOM probe was not run (no browser).
- The fresh-look sub-agent was skipped, as instructed.
- The tab bar still does nothing (Ask first).
- The sheet has no drag-to-dismiss or detents. In a native build, use a system sheet.
