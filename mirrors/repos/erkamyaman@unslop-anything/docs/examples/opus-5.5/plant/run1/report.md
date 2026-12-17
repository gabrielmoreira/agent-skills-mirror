# Fernly home screen: unslop-anything `treat`

## Diagnosis (before)

```text
Dr. Unslopovich's diagnosis
Verdict: A plant app that knows its own nouns, then prints "Due today" at 3:1 contrast and puts its most-used drop button on a 32-point target.
Stack: Single-file HTML/CSS/JS mock-up of a native iPhone app (390×844), judged as the iOS app it stands for. Detector run with --platform mobile.
Reviewed: before.html. Home screen ("Today" tab) and the Add-plant sheet. Top tasks: see what needs water and when, mark a plant watered, add a plant. Reviewed from code only (profile: prototype or mock-up). No simulator, no browser.
Score: 16/24 Outpatient  Task path 3 · Truth 3 · Native fit ~3 · States ~3 · Access ~1 · Specificity 3
Performance: Not profiled. Static leads: none of note. 12 rows rendered with innerHTML on each change; fine at this size.

Critical
- before.html:17-22, 51, 78, 135, 144 Text below 4.5:1. Water button label #2F7FC1 on #E2EEF8 is 3.6:1. "Overdue" pill #C2502F on #F7E4DC is 3.8:1. "Due today" pill #B7791F on #F6EBD6 is 3.1:1. The date, section counts, the hint and inactive tab labels use --ink-3 #95A097 on #F3F0E8, which is 2.4:1. These are the labels for the screen's main job. -> Darken --water, --late and --today to reach about 5:1 on their tints, and use --ink-2 for any text that has to be read. Keep --ink-3 for placeholders, disabled controls and the grabber.
- before.html:130, 105, 54 The core watering controls are below 44pt. The "water early" drop is 32×32, the Water button is 40 tall, and Add is 40×40. The same problem exists in the sheet: swatches are 26 (179), the stepper is 32 tall (198), and chips are about 33 tall (190). 6 controls in total. -> Make every hit area 44pt. Keep the 26pt swatch dot and put it inside a 44pt button.
- before.html:253, 256 The closed Add sheet sits off-screen through a transform, but it stays in the accessibility tree and the focus order. A VoiceOver user on Today can swipe into "Cancel", "Add", "Name"... on a sheet they cannot see. The hidden toast's Undo has the same problem. -> Make the sheet and Undo `inert` while hidden. While the sheet is open, make the screen behind it inert and set aria-modal. When it closes, return focus to Add.

Noticeable
- before.html:393 The upcoming list has a bar titled "Moisture left". It is computed from days left in the interval (384), not from any moisture reading. That is a measurement the product does not take, and it repeats "In N days" beside it. -> Remove it.
- before.html:234, 131 The row drop is a gray outline that looks like a status icon, so the screen adds a hint to explain it: "Watered one early? Tap the drop to log it." (narrated-ui). -> Give the drop the same water tint as the Water button so it reads as the same action, and remove the hint.
- before.html:253 The toast is not announced, so "Monty watered · next in 7 days" and Undo are silent to VoiceOver. -> Add role="status" with aria-live="polite".
- before.html:24-201 Reduce Motion is not honored. The card slide and collapse, the sheet slide and the toast slide always play. -> Add a prefers-reduced-motion block that removes transitions.
- before.html:65 The summary card has a decorative translucent circle (decorative-blob). -> Remove it.
- before.html:348 The summary joins phrases with an em dash: "2 overdue — start with Monty" (em-dash). -> Use two sentences.

Minor
- before.html:154 The toast uses `transition: all` (transition-all), and chips do too (191). -> Name the properties.
- before.html:86 The card collapses through max-height, padding and margin (animate-layout). It shows the plant leaving the list, so it stays. Reduce Motion now turns it off.
- before.html:353 The 12-segment health bar is read aloud as 12 empty spans. -> aria-hidden. The legend "8 of 12 happy" already says the same thing in text.
- before.html:238 The selected tab is not exposed to assistive tech. -> aria-current="page".
- before.html:447-451 The selected chip and swatch are shown by color only, with no state for assistive tech. -> aria-pressed.
- before.html (all) Text sizes are fixed px, so Dynamic Type is not represented. In the native build, use text styles. Not changed in the mock.

Ask first
- before.html:239-248 The Plants, Schedule and Profile tabs are buttons that do nothing. This was confirmed by the author's own note. -> Either build them, or ship Today alone without a tab bar until they exist. Either choice changes the navigation structure, so it is left as is.
- before.html:90, 325, 446 Every plant has the same leaf glyph in a tinted rounded square (the icon-tile tell). Its color is picked from 6 swatches that mean nothing ("Colour 1"–"Colour 6"). -> Options: use a photo of the plant (the native pattern in plant apps), or drop the tile and the colour picker, and let the name and the due state carry the row. Either one removes a field from the Add form, so it waits for the owner.
- before.html:81-110 "Needs water" is a stack of white cards with soft shadows. An inset grouped list like "Coming up" would be quieter and fit more on screen. This changes the layout, so it is offered as a suggestion only (light case).

Worth keeping
- The product's own nouns: "Needs water", "Coming up", "Overdue by 2 days", "Frond Lloyd".
- A real brand color (#2F5D46 fern green on a warm paper background) instead of the generic blue.
- Watering is one tap with a timed Undo, not a confirmation dialog. Add opens as a native-style sheet that has a disabled Add button until there is a name, plus a live "will need water on…" line.
- The 12-segment bar, one segment per plant. It is the screen's signature.
- The empty state ("All caught up") and correct plurals throughout.
- The tracked-caps date above the large title follows the App Store "Today" tab. It is kept as a native pattern, not as a label tell.
```

## Case and direction

**Case: light.** The screen already looks designed. It uses the product's nouns, has its own palette and signature, and puts the task path first. The serious problems are access-floor failures: contrast, target size, and hidden UI left in the accessibility tree. There are also a few leftover tells. I fixed only the findings and kept the palette, type and layout.

**Direction.** In a light case, the direction is the existing brand. No new one was written. For the record:
- Product: Fernly tells one person which of their 12 houseplants needs water today and lets them log it in one tap.
- Use: One-handed, standing at the plants, often with a watering can in the other hand. Targets need to be large and the main action needs to be within thumb reach.
- Character: Warm, plainspoken, a little playful (the plant names).
- Bright spot: The green summary card and the overdue and due-today pills.
- Signature: The 12-segment bar, one segment per plant.

## What changed (after.html, Today screen and Add sheet)

Tokens
- `--water` #2F7FC1 → #24689F (5.0:1 on its tint). `--late` #C2502F → #A8401F (5.0:1). `--today` #B7791F → #8A5A12 (5.0:1). The hues are unchanged, only darker.
- Text now uses `--ink-2` everywhere: the date (51), section counts (74) and tab labels (136). `--ink-3` is commented as non-text only.

Controls
- Hit areas are now 44pt: Add (54), Water (101), the row drop (122), swatches (172; the 26pt dot now sits inside a 44pt button), chips (185) and the stepper (194).
- The row drop is now tinted like the Water button and has a pressed scale (122-126). The explanatory hint was removed.
- Chips got a pressed state (189).

States and access
- The Add sheet is `inert` and `aria-modal` while closed. While it is open, the scroll area and the tab bar behind it are inert. When the sheet closes, focus returns to Add (256, 470-483).
- The toast has `role="status" aria-live="polite"`. Undo is inert while the toast is hidden, through the new `hideToast()` (253, 410).
- Added `aria-current="page"` on Today, `aria-pressed` on the chips and swatches, and `aria-hidden` on the decorative bar.
- Added a Reduce Motion block (200).

Removed
- The decorative circle on the summary card.
- The "Moisture left" bar, its CSS, and the `pct` computation.
- The narrated hint, and the unused `.when .w` rule.
- `transition: all` on the toast and the chips.

Detector
- The input `outline: 0` (`focus-removed`) is silenced with a comment at 179. Native iOS text fields show the caret, not a ring. This is a confirmed false positive for the native app.

Logic, data and handlers: unchanged. Due-date math, sort order, watering, undo and add behave as before. The edits only added inert, focus and aria wiring around them.

## Self-check

1. **Cover the logo.** The after still belongs only to a plant app: plant names, "Overdue by 2 days", and the per-plant bar.
2. **Neighbor test.** A competitor would get green cards with leaf tiles. The leaf tile is the remaining generic piece, and it is in Ask first. The decision that stays Fernly's own is the one-segment-per-plant bar.
3. **Containers.** These went down: the blob is gone and the moisture track is gone. The card stack remains (suggested only).
4. **Colors.** Red means overdue, amber means due today, blue means the water action, green means brand and done. The 6 avatar tints carry no meaning (Ask first).
5. **Dots and pills.** Every pill has a text label. The bar segments have a text legend and are now hidden from VoiceOver.
6. **Task.** Water and the drop are in the same place, at 44pt, within thumb reach. Add stays top right, as iOS expects.
7. **Detector and record.** Below.
8. **Fresh look.** Skipped at the owner's instruction. No sub-agent was run.
9. **Not checked.** Below.

## Scores

| Dimension | Before | After | Why after |
|---|---|---|---|
| Task path | 3 | 4 | The core controls are 44pt, and the drop reads as the water action |
| Truth | 3 | 3 | Moisture claim removed. Three tabs still do nothing (Ask first) |
| Native fit | ~3 | ~3 | Sheet, tab bar and large title as before. Fixed px type instead of Dynamic Type |
| States and input | ~3 | ~3 | Reduce Motion and announced toast added. Nothing loads, so there are no loading, error or offline states to judge |
| Access | ~1 | ~3 | Contrast and targets meet the floor. Hidden UI is out of the tree. Dynamic Type is not represented |
| Specificity | 3 | 3 | Blob and hint gone. The icon tile on every row remains (Ask first) |
| **Total** | **16/24 Outpatient** | **19/24 Outpatient** | |

Task path 3 -> 4 · Truth 3 -> 3 · Native fit ~3 -> ~3 · States 3 -> 3 · Access ~1 -> ~3 · Specificity 3 -> 3

Contrast figures were computed from the hex values in code, not measured on a rendered screen.

## Detector

- before.html: **3 findings** (1 noticeable, 2 minor): `focus-removed` :185, `transition-all` :154, `animate-layout` :86.
- after.html: **1 finding** (1 minor): `animate-layout` :82. Kept: the card collapse shows the plant moving out of "Needs water", and Reduce Motion now disables it.

## record.js --check

```text
Wiring kept: 0/0 links, 0/0 fields, 0/0 handlers, 0/0 test ids, 26/26 ids, 0/0 routes, 1/1 files.
```

Nothing is missing. The recorder found no fields or handlers because the inputs have no `name` and listeners are attached in script. All 26 ids are intact, so every `getElementById` hook still resolves.

## Rewritten

- after.html:348 "`${late} overdue — start with ${name}`" -> "`${late} overdue. Start with ${name}.`" (em-dash)
- before.html:234 "Watered one early? Tap the drop to log it." -> removed (narrated-ui; the drop now looks like the Water action)
- before.html:393 title "Moisture left" -> removed with its bar (truth: no moisture is measured)

## Not checked

- Nothing was rendered. There was no simulator, no browser, no screenshots, and no DOM probe. Layout after the 44pt changes is unverified: card and row heights, how the swatches wrap, how the chips wrap, and whether the stepper row fits.
- Dark mode. Neither file has a dark palette. In the native build it needs one, from semantic colors.
- Largest Dynamic Type size, and VoiceOver order and announcements. The changes were made from code and never heard on a device.
- Whether `inert` and the focus return behave in the target browser. The JS was only checked to parse.
- Performance. Not profiled.
- Fresh-look sub-agent. Skipped as instructed.
- Haptics on Water and Add. They don't exist in an HTML mock and are expected in the native build.
- The invented-numbers check. The 12 plants are declared sample data.
- No `.unslop-anything/chart.md` exists. Running `chart` would record the tracked-caps date and the card collapse as accepted. No visit file was saved, because the owner asked for report.md instead.
