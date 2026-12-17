# Nine Loaves home page: treat

```text
Dr. Unslopovich's diagnosis
Verdict: A bakery page that knows exactly what came out of the oven at 9:30, and then makes a phone scroll sideways to reserve a loaf.
Stack: Plain HTML, CSS and inline JS in one file. A web site, not an app: one page, no framework, no package.json (detector run with --platform web).
Reviewed: before.html / after.html home page. Top tasks: see today's bakes and hours; reserve a Saturday sourdough. Reviewed from code only (plus the existing 1440×900 before.png). Profile: prototype/mock-up with declared sample data.
Score (before): 14/24 Admitted  Task path 2 · Truth 3 · Native fit ~2 · States ~2 · Access ~2 · Specificity 3
Performance: Not profiled. Static leads: none. One file, no web fonts, no images, no third-party scripts, a 10-row list.
```

## Diagnosis (before.html)

Critical
- before.html:57, :65, :34. There are no media queries. The main grid is `1fr 420px`, bake rows use fixed columns (`82px 1fr 70px 128px`) and the gutter is 40px, so at 375 wide, or at 200% zoom on a laptop, the page scrolls sideways. The reservation card ends up off to the right, and the header (logo, five links, address, pill) can't wrap. Phone visitors, the likely majority for "is the sourdough gone?", can't do the main task without scrolling sideways. -> Collapse to one column below 960px, wrap the header, let the nav scroll on its own row, and give bake rows a two-line layout below 600px.
- before.html:12, :71, :95, :109, :61. `--ink-3` (#8a7a6c) is used for every secondary line (bake descriptions, prices in the loaf picker, "Counter updated", the fine print, "Sold out"). It measures 3.98:1 on the card, 3.65:1 on the page and 3.33:1 on the sold-out pill, all below 4.5:1 for 12–13px text. `--amber` "6 left" is 4.01:1. -> Darken `--ink-3` to #74655a (5.39 / 4.94 / 4.51) and `--amber` to #7f520e (5.47).
- before.html:98–103. Input, select, stepper and radio-row borders are `--line` #e4d8c6 on white, 1.41:1. On a phone the fields are hard to find (non-text contrast needs 3:1). -> A `--field` token, #9a8672 (3.48:1), for control borders only. `--line` stays for dividers.

Noticeable
- before.html:44, :108. Hover styles exist and focus styles don't, except on inputs, so keyboard users get only the browser default on the nav, the submit button, the stepper and the "Make another reservation" link [hover-no-focus]. -> A global `:focus-visible` ring in the crust color.
- before.html:198, :207. "Loaf" and "How many" are `<label>` elements tied to nothing. Screen readers hear three unnamed radio buttons and "Fewer"/"More" with no context. -> `fieldset`/`legend` for the loaves, a labelled group for the stepper, and stepper labels "One fewer loaf"/"One more loaf".
- before.html:286–296. Validation shows one message above the button and doesn't mark the field. After a successful reservation the focused submit button is hidden, so focus falls to the page body and the `aria-live` region inside a `display:none` box may never be read. -> Mark the failing field `aria-invalid` and point it at the message. Move focus to "You're on the list" on success, and back to the loaf choice on "Make another reservation".
- before.html:100, :104. Inputs are 14px, so iOS zooms on focus. Fields and the stepper are 38px high and the radio rows about 38px. -> 16px text, 44px fields, stepper buttons and radio rows, and a 48px submit button.

Minor
- before.html:47. A green dot inside the green "Open now" pill repeats what the words already say [status-dot]. -> Remove it.
- before.html:77, :122. "NOW · 11:20" and the CSS-generated "TODAY" in the hours are tracked capitals [tracked-caps-label]. The "Today" tag is also CSS `content`, which not every screen reader reads. -> Sentence case, and "today" as real text.
- before.html:191. An em dash in "Pay at the counter — no card needed." [em-dash].
- before.html:258, :150, :160, :229, :164. Middle dots join everything (footer, pill, date line, submit label), the notice link ends in a typed "→" [template-punctuation], and the footer email isn't a link.
- Before: three bordered cards side by side (schedule, reserve, hours). The hours didn't need a container.

Ask first
- before.html:145–146. "Wholesale" and "About" go to `#` and do nothing. I didn't remove them because that changes the navigation. Either link the real pages or drop the two items until those pages exist.
- before.html:289. `left -= qty` has no floor. After enough reservations in one session the page reads "-1 of 60 left" and the form still takes orders. A sold-out state (disable the form and say "All 60 are reserved. Walk-in loaves go on the shelf at 6:30 am.") changes the reservation logic, so it waits for the owner, as does the wording.
- before.html:282–297. The form confirms a reservation and says "We'll text a reminder" with nothing sent. That's declared sample data in a mock-up, so it isn't scored as a Truth failure, but it must not ship like this. A real endpoint needs sending, failure and offline states.
- No dark palette. The page has no dark mode, which is fine for a bakery site. Adding one would change the visual identity, so it's a suggestion only.

Worth keeping
- The bake schedule with a "now" line splitting what's out from what's coming. It's the signature and the most product-specific thing on the page.
- The sold-out notice next to the headline, linking straight to the reservation.
- The live price in the submit label, the "23 of 60 left" bar, and the pickup code on confirmation.
- The palette (crust, paper, flour) and the serif and system-sans pairing. It's the brand and it stays.
- Real controls throughout: native radios, select, `tel` input with `autocomplete`, `tel:` link, and status pills that carry text as well as color.

## Case and direction

Case: **heavy** by the rule (Task path 2: the main task breaks on a phone), though visually this is light. The page already has a brand, so the direction keeps it and the work is mostly floor fixes, not restyling. The owner had already said go ahead, so I didn't wait.

- **Product.** A neighborhood bakery's home page that says what is baked today, when, until what time it's open, and takes Saturday sourdough reservations.
- **Use.** Mostly a phone, one-handed, often on the way over or in the queue, checking whether something is still there. Sometimes a laptop on Thursday night to reserve.
- **Character.** Warm, exact, unfussy: a chalkboard written by someone who knows the times.
- **The bright spot.** The bake schedule (times, what's left, the "now" line) and the one crust-colored reserve button.
- **Signature.** The "now" line through the bake schedule. Kept, and its voice (crust color, plain sentence case) reused for the "today" tag in the hours.

## What changed (after.html)

Tokens
- `--ink-3` #8a7a6c → #74655a and `--amber` #9a6512 → #7f520e, for contrast. New `--field` #9a8672 for control borders only. No new colors.

Layout and spacing
- Below 960px: one column, the reservation follows the bake list, the nav moves to its own row and scrolls sideways inside itself, and the gutter is 24px.
- Below 600px: 16px gutter, a 32px headline, bake rows on two lines (time | name and description | price over status), name and phone stacked, and the header address hidden (it's still in the hours and the footer).
- Header, intro, card heads, address row and footer wrap instead of overflowing. Grid columns use `minmax(0, 1fr)`.
- Hours drop their card and sit on the page under the reservation, so there are 2 cards instead of 3.

States, focus and access
- A global `:focus-visible` ring in crust. Pressed states on the submit button and the stepper.
- A loaf `fieldset`/`legend`, a stepper group labelled "How many", stepper labels "One fewer loaf"/"One more loaf", and a polite live count.
- Errors set `aria-invalid` and `aria-describedby` on the failing field, which gets a red border. The empty error line takes no space.
- Success moves focus to "You're on the list". "Make another reservation" returns focus to the loaf choice.
- Inputs at 16px. Fields, stepper and radio rows at 44px, submit at 48px, and the nav links and the link button get padded hit areas.
- Inline styles on the radio labels and the confirmation heading moved into the stylesheet.

Details
- Removed the dot in the "Open now" pill. "Now" and "today" are sentence case, and "today" is real text, not CSS `content`. The footer email is a `mailto:` link.

Business logic (prices, limit of 2, the stock count, validation rules, the confirmation code) is unchanged. All ids, links and fields are kept.

## Score after

`~` = estimated from code.

```text
Score (after): 19/24 Outpatient  Task path 3 · Truth 3 · Native fit ~3 · States ~3 · Access ~3 · Specificity 4
Task path 2 -> 3   (reserve reachable on a phone without sideways scrolling; dead nav links still there, Ask first)
Truth 3 -> 3       (stock can still go negative; confirmation is a mock, Ask first)
Native fit ~2 -> ~3 (reflows and has a visible focus ring; still two href="#" links)
States ~2 -> ~3    (field-level error marking, focus after success; no sold-out, sending or failure state)
Access ~2 -> ~3    (contrast fixed by calculation, labelled groups, 44px targets; not tested with a screen reader)
Specificity 3 -> 4 (template punctuation and tracked caps gone, a container removed, the now-line signature carried into the hours)
```

Self-check
1. Cover the logo: the timed bake list with a "now" line, "Sold out at 10:05" and "23 of 60 left" only make sense for this bakery.
2. Neighbor test: another bakery would get cards and a menu. This page is still built around the oven schedule, and the one changed decision was taking the hours out of a card.
3. Containers: 3 cards → 2. No tints added.
4. Colors: green = available or open, amber = few left, crust = coming, now and the action, grey strike = sold out, red = error. No decorative color.
5. Dots: the one decorative dot was removed. Every pill has a word in it.
6. Task: the reserve form is in the same place on desktop and directly under the bake list on a phone. The header and notice links reach it, and focus moves through it in order.
7. Detector: before 5, after 0 (see below). record --check: all wiring kept.
8. Fresh look: skipped, as instructed (no sub-agent).
9. Not checked: see below.

## Detector

- `detect.js before.html --platform web`: **5 findings** (5 minor). status-dot :47, tracked-caps-label :77 and :122, em-dash :191, template-punctuation :258. Exit code 2.
- `detect.js after.html --platform web`: **0 findings**. "Dr. Unslopovich found nothing in 1 file."

## Rewritten

```text
Rewritten
- after.html:181 "Open now · until 4 pm" -> "Open now, until 4 pm" (template-punctuation)
- after.html:191 "Saturday, 12 December · Everything is baked here, in small batches, through the day." -> "Saturday, 12 December. Everything is baked here, in small batches, through the day." (template-punctuation)
- after.html:195 "Reserve one for next Saturday →" -> "Reserve one for next Saturday" (template-punctuation)
- after.html:211 "Now · 11:20" (rendered as NOW · 11:20) -> "11:20 now" (tracked-caps-label, template-punctuation)
- after.html:222 "For pickup Saturday, 19 December. Pay at the counter — no card needed." -> "For pickup Saturday, 19 December. Pay at the counter. No card needed." (em-dash)
- after.html:229 legend "Loaf" (was an unattached <label>, same words) (form labels)
- after.html:240 aria-label "Fewer" -> "One fewer loaf" (unlabelled control context)
- after.html:242 aria-label "More" -> "One more loaf" (unlabelled control context)
- after.html:260 and :307 "Reserve 1 loaf · $11" / `Reserve ${n} · $${…}` -> "Reserve 1 loaf ($11)" / `Reserve ${n} ($${…})` (template-punctuation)
- after.html:278 CSS ::after "Today" (rendered TODAY) -> text "today" after "Saturday" (tracked-caps-label, generated content)
- after.html:289 "Nine Loaves · 14 Mercer Street · hello@nineloaves.example" -> "Nine Loaves, 14 Mercer Street, hello@nineloaves.example" with the email as a mailto: link (template-punctuation)
```

## Not checked

- No browser or simulator was available, so this was reviewed from code only. No screenshots at 375, 768, 1280 or 1920, and none in dark mode (the page has no dark mode) or at 200% zoom. The reflow fixes are reasoned from the CSS and haven't been seen.
- I didn't tab through the page or use a screen reader. Focus order, the live-region announcements and the focus moves on success and reset are untested.
- The DOM probe didn't run (it needs a browser). Contrast was calculated from the hex values for the pairs listed above, not measured on the page.
- Performance: not profiled.
- Fresh-look sub-agent: skipped, as instructed.
- The invented-numbers check was skipped: the stock, times, prices and phone numbers are declared sample data (before.log), not verified.
- The script was checked only for syntax (it parses). No reservation was run through it.

## record.js --check

```text
Wiring kept: 8/8 links, 3/3 fields, 0/0 handlers, 0/0 test ids, 22/22 ids, 0/0 routes, 1/1 files.
```

before.html is unchanged (17386 bytes, modified 22:06).
