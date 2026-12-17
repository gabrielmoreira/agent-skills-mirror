# Fernly home screen: unslop-anything `treat`

```text
Dr. Unslopovich's diagnosis
Verdict: A well-kept greenhouse with the labels written in pencil: the schedule text is too faint to read, half the taps are undersized, and VoiceOver hears "S 13" where the screen shows who is thirsty.
Stack: Single-file HTML/CSS/JS mock-up of a native iPhone app (390x844). Judged as the iOS app it stands for. Profile: prototype or mock-up.
Reviewed: Home screen (Plants tab) and the New Plant sheet. Top tasks: see which plants need water and when; mark a plant watered; add a plant. Reviewed from code only (no simulator or browser available); before.png was used as the before screenshot.
Score before: 16/24 Outpatient  Task path 3 · Truth 3 · Native fit ~3 · States ~2 · Access ~1 · Specificity 4
Performance: Not profiled. Static leads: 12 rows re-rendered via innerHTML on every water tap. Fine at this size, not measured.
```

Detector (`detect.js --platform mobile`):
- before.html: **4 findings** (2 noticeable, 2 minor): `rtl-physical` :40, `status-dot` :62, `transition-all` :100, `focus-removed` :126.
- after.html: **0 findings**. One hit was silenced: `status-dot` on the week-strip dots, with an ignore comment, because those dots are a status (see Waived).

## Diagnosis (before.html)

Critical
- `before.html:12,85,69,95` `--ink-3` #98A29B is 2.6:1 on white and 2.35:1 on the background. It is used for the "In 18 days" / weekday schedule text (12px), section counts, the date and inactive tab labels, so the "when" for every plant outside "Needs water" is hard to read. -> Darken the token to #666F68 (4.65:1 on the background).
- `before.html:21,84` `--soon` #B9821A is 3.35:1 on white, and it carries "Due today" at 12px. -> #8A5F10 (5.6:1).
- `before.html:17,87` `--water` #2F7AD6 on `--water-soft` is 3.7:1, and it is the text of the main "Water" button. -> #1C64B8 (5.0:1).
- `before.html:89` The water button on non-due plants is 36x36pt, `:46` the add button is 40x40, `:119` the color swatches are 26x26, `:112` the sheet's Cancel/Add are about 22pt tall. All are below 44pt. -> Expand hit areas to 44 (pseudo-element hit area, or a 44pt min-height), without changing the visuals.
- `before.html:77-78` The plant name and the "species · room" line truncate with an ellipsis ("Calathea orbifolia · Bathro…"), and nothing on the screen lets the user read the rest. The room is how a user finds the plant. -> Let both wrap.
- `before.html:126` `outline: 0` on inputs, with no focus style anywhere on the page. -> Add a `:focus-visible` ring in the tint, and a tinted inset on the focused form row.
- `before.html:321,62` The week strip reads to VoiceOver as "S 13 M 14…" with no counts. The dots are empty `<i>` elements. -> Add spoken text per day ("Sunday 13, 2 plants due") and hide the visual glyphs.

Noticeable
- `before.html:107,198` The closed sheet only moves off screen, so its fields and buttons stay in the focus order and the accessibility tree. It has no dialog role and no Escape, and closing it blurs focus to nowhere. -> Add `visibility: hidden` when closed, `role="dialog" aria-modal`, Escape to close, and return focus to the + button.
- `before.html:100,195` The toast uses `transition: .25s` on every property (`transition-all`). It is not a live region, and the hidden Undo stays focusable. -> Transition only transform and opacity, add `role="status"`, hide it with visibility.
- `before.html:127` `direction: rtl` on the selects is used as a right-align hack. It makes the detector read the page as RTL, and it can reorder neutral characters in "2+ weeks ago". -> Use `text-align-last: right`.
- `before.html:8-23` No dark palette. Several colors are hard-coded outside the tokens (#EEEAE0, #F1EEE6, #CFC9BB, #DAD4C6, the thumb hues, and the toast on `--ink`, which would go white-on-white in dark). An iPhone app has to have a dark mode. -> Tokenize and add a real dark palette.
- `before.html:159` `aria-live` sits on the whole summary, so every water tap re-announces the whole week strip. -> Put it on the title and subtitle only. The ring "8/12" has no meaning when spoken. -> Give it the label "8 of 12 plants watered".

Minor
- `before.html:372` The swatches are labelled "Color 1…6" and have no selected state for assistive tech. -> Name the colors and add `aria-pressed`.
- `before.html:224` The stepper value change is not announced. -> Make `#every-label` polite live.
- `before.html:348,310` The middle dot is used as sentence punctuation in the toast and the summary subtitle. -> A period and a comma. (The "species · room" meta line keeps its dot. That is iOS's own convention for meta.)
- No Reduce Motion handling (sheet slide, ring, smooth scroll). -> Add a reduced-motion override.
- `before.html:180` The current tab has no `aria-current`.

Ask first
- `before.html:291` The "moisture" bar is computed from days-since-watering ÷ interval. It is an estimate drawn like a reading, and it restates the "when" text next to it. Proposal: drop it, or label it as time until the next watering. This changes the row's look, so it needs the owner's call. For now it is hidden from VoiceOver as a duplicate.
- `before.html:268` Every row starts with the same leaf glyph in a tinted square (the `icon-tile` look). It works as a per-plant avatar because the user picks the color. Proposal: a photo of the plant, with the tinted leaf as the fallback. This needs a camera/photo flow.
- `before.html:184-191` The Schedule and Settings tabs do nothing in the mock. That is expected for a single-screen mock-up; noted, not changed.

Worth keeping
- The whole structure is native: large title, + in the top bar, a three-tab bar, an inset grouped form in a sheet, Cancel/Add in the sheet bar, and a stepper the size of UIStepper.
- The top task is one tap. Watering re-sorts the list, flashes the row, and gives a timed Undo instead of a confirmation.
- Color has jobs: red overdue, amber due today, blue water, green brand. Each also has a text backup ("2 days overdue").
- Sections named in the product's own words ("Needs water", "This week", "Later"), a real empty state, and the live "will be due…" hint in the add sheet.
- The 7-day strip with overdue plants rolled into Today is the screen's signature.

## Case and direction

**Case: light.** The screen is designed. It has a brand (forest green on warm paper), native structure, its own nouns and a signature (the week strip). It has no generated looks to strip. Task path and Truth are both above 2. The failures are in the floor: contrast, targets, focus, screen-reader output and dark mode.

**Direction:** the existing brand, unchanged. The palette, type, layout and visuals stay. Only the token values that fail contrast are darkened, within their own hue. No new direction was written, and no approval wait was needed (the owner said to go ahead).

## What changed (after.html)

Tokens
- `--ink-3` #98A29B → #666F68. `--soon` #B9821A → #8A5F10. `--water` #2F7AD6 → #1C64B8. Hues kept, only darkened.
- New role tokens replace hard-coded values: `--tint`, `--track`, `--chip`, `--rule`, `--grab`, `--bar-bg`, `--toast-bg`, `--hue-0…5`.
- A full dark palette under `prefers-color-scheme: dark`, checked for contrast: secondary text 6.9:1, overdue 6.7:1, due today 8.2:1, water 7.1:1, tint 9.6:1.
- A reduced-motion override. Smooth scroll after adding a plant respects it.
- A global `:focus-visible` ring in `--tint`. Focused form rows get a tinted inset.

Home
- The add button is 44pt. Water buttons get a 44pt hit area (the visual stays 36pt).
- The name and meta lines wrap instead of truncating.
- Week strip: each day has spoken text, and the visual labels and dots are hidden from AT. The weekday labels go from .6 to .8 opacity (about 4.9:1 on the green).
- Summary: the live region now covers only the title and subtitle. The ring has `role="img"` and a spoken label.
- The moisture bar and the water-drop icon are hidden from AT.
- The tab bar uses `--bar-bg` and `--tint`. Plants has `aria-current="page"`.
- Toast: `role="status"`, transitions on transform and opacity only, hidden with visibility, 44pt Undo, dark-safe background.

New Plant sheet
- `role="dialog" aria-modal aria-labelledby`. Hidden with visibility when closed. Escape closes it, and focus returns to the + button.
- Cancel and Add are 44pt tall. Swatch hit areas are 44pt (gap 10 → 18), and swatches have names and `aria-pressed`.
- The input `outline: 0` is gone. The `direction: rtl` hack is replaced with `text-align-last: right`.
- The stepper value is announced.

Untouched: business logic, data, sort order, watering and undo, add-plant behavior, all copy except the lines below, before.html.

## Score after

`16/24 Outpatient → 21/24 Discharged`  Task path 4 · Truth 3 · Native fit ~4 · States ~3 · Access ~3 · Specificity 4

- Task path 3 -> 4: every control on the three tasks is now 44pt and readable, in the same place as before.
- Truth 3 -> 3: the moisture estimate still looks like a reading (Ask first).
- Native fit ~3 -> ~4: real dark mode, sheet semantics, Escape, focus return.
- States ~2 -> ~3: focus and reduced motion added. The mock has no loading or error state, because its data is local and in memory.
- Access ~1 -> ~3: contrast, targets and spoken output fixed. Text is still fixed px, so Dynamic Type is not represented.
- Specificity 4 -> 4: unchanged on purpose.

## Self-check

1. Cover the logo: the week strip with rolled-over plants, the leaf avatars and the green-on-paper palette still belong to a plant app, not a generic one.
2. Neighbor test: the week strip and the "will be due…" hint are product decisions, and a neighbor would not get them by default. No look was changed.
3. Containers: same count. No container added.
4. Colors: every color still has a job, and dark mode mirrors those jobs.
5. Dots: the week-strip dots count plants due that day. The count is the shape (1–3 dots, then "+N"), and it is now spoken. It does not rely on color.
6. Task: the Water button and + are in the same places and are now larger targets.
7. Detector: 4 → 0, one waived hit (status-dot). `record.js --check`: all wiring kept (below).
8. Fresh look: skipped at the owner's instruction (no sub-agent).
9. Not checked: see below.

## Waived

- `status-dot` (week strip, `after.html` CSS `.dots i`) is kept because the dots encode the number of plants due per day, with a shape count and spoken text. It is silenced with an inline ignore comment. There is no `.unslop-anything/chart.md` yet to record this in; offer `chart` to set one up.

## Rewritten

- `after.html:354` "2 overdue · 2 due today" -> "2 overdue, 2 due today" (template-punctuation)
- `after.html:394` "Monty watered · next in 7 days" -> "Monty watered. Next in 7 days." (template-punctuation)
- `after.html:284` + swatch label: "Color 1…6" -> "Green", "Olive", "Terracotta", "Blue", "Rose", "Violet" (accessible name)
- `after.html:359` new spoken label for the ring: "8 of 12 plants watered" (accessible name)
- `after.html:366` new spoken text per week day: "Sunday 13, 2 plants due" / "nothing due" (meaning carried by dots alone)

## Not checked

- No simulator, device or browser could be run. Nothing was rendered, tapped or screenshotted after the change. before.png is the only image. Native fit, States and Access are estimates (`~`).
- Light and dark appearance after the change. The dark palette is verified only by computed contrast ratios, not by looking at it.
- The largest Dynamic Type size. The mock uses fixed px text, so text scaling is not represented at all. A SwiftUI build should use text styles.
- VoiceOver and Full Keyboard Access: the reading order, the toast announcement timing with visibility, and the dialog modality were not exercised.
- Whether `text-align-last: right` right-aligns the select value in iOS Safari, as `direction: rtl` did.
- Smaller (SE) and larger (Pro Max) iPhones. The mock is fixed at 390x844.
- Performance: not profiled.
- DOM probe: not run (no browser).
- Fresh-look sub-agent: skipped at the owner's instruction.
- `record.js` saw 0 links, fields and handlers in this file. Its parser does not pick up the `on*` assignments or the unnamed inputs, so the wiring check covers ids (26/26) and the file only. Handlers were preserved by hand: every original handler is still assigned, and one Escape listener was added.

## record --check

```text
Wiring kept: 0/0 links, 0/0 fields, 0/0 handlers, 0/0 test ids, 26/26 ids, 0/0 routes, 1/1 files.
```
