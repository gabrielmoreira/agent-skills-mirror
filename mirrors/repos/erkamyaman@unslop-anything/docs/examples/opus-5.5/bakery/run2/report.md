# Nine Loaves home page: unslop-anything `treat`

```text
Dr. Unslopovich's diagnosis
Verdict: A warm, well-fed bakery page that falls over on a phone, keeps the form on screen after the "reserved" message, and reports sell-outs it only guessed.
Stack: plain HTML, CSS and inline JS, one file; web, a site (persuade and act), no framework
Reviewed: before.html / after.html home page. Top tasks: see what is baked today and when, check opening hours, reserve a Saturday sourdough loaf. Code only, plus the existing before.png (1440 wide, Saturday after closing, possibly stale). Profile: prototype or mock-up with sample data.
Score: 14/24 Admitted  Task path 2 · Truth 2 · Native fit ~3 · States ~2 · Access ~2 · Specificity 3
Performance: Not profiled. Static leads: none worth reporting (11 rows, no images, no web fonts); the stock bar animated `width` (fixed).
```

## Diagnosis (before.html)

Critical
- before.html:34, 60, 66, 81, 157: no media queries at all. Fixed columns (`1fr 420px`, a 4-column bake row with 84 + 64 + 128 px tracks, a 7-column week, a 68 px one-row header with four links and the status pill) cannot fit 375 px, so the page scrolls sideways on a phone, and at 200% zoom on a laptop. People checking "is it open / what's out" do it on a phone. -> stack the grids below 960 px, re-flow header, bake rows, form and week below 640 px.
- before.html:114 + 437: `form.res { display: grid }` overrides the `hidden` attribute, so after "Hold my loaf" the form stays visible above the "Reserved" confirmation; it reads as if nothing happened and invites a double reservation. Same root cause at :72 + :199: the empty "next batch" box (`display: flex`) shows whenever it is meant to be hidden; before.png shows it as a blank bordered strip. -> `[hidden] { display: none !important; }`.
- before.html:243-245, 430: the confirmation promises "We'll text you Friday evening" and issues a code, but the submit handler sends nothing anywhere. A form that claims success when nothing was sent. Needs a backend; see Ask first.

Noticeable
- before.html:352-353: rows are struck through as "Sold out" from a hard-coded *typical* sell-out minute (:284 comment), and the board says "Updated by the bakers through the day" (:197) while the data is a static array. Both state as live what is an estimate. -> "Usually gone", no strikethrough; note says "Usual times for each batch".
- before.html:17: `--muted #85705e` on `--flour` is about 4.1:1 and lower on `--crumb` chips; it carries 13 px notes, item descriptions and the hours caption. -> `#74604f` (about 5.2:1 on flour, 4.6:1 on crumb).
- before.html:118: inputs at 15 px make iOS Safari zoom on focus in the reservation form. -> 16 px.
- before.html:239, 399, 205, 257, 320, 332, 173: meta joined with middle dots on nearly every line (detector `template-punctuation`). -> plain sentences.
- before.html:61: tracked-caps eyebrow used three times (date, reservation card, "Reserved") (detector `tracked-caps-label`). -> same rust color and weight, sentence case, no tracking.

Minor
- before.html:113: stock bar animates `width` (detector `animate-layout`); no reduced-motion fallback. -> `transform: scaleX`, plus `prefers-reduced-motion`.
- before.html:150: "Change or cancel" link button has 0 padding, about 20 px tall, under the 24 px floor. -> 6 px vertical padding.
- before.html:216: the name field's placeholder "Ada Ruiz" looks like an entered value. -> removed (the label already says Name).
- before.html:237: one shared error line, not tied to the fields. -> `aria-describedby="err"` on name and phone.
- before.html:203-208, 232-234, 401-402: stock "17 of 48" and per-window counts are hard-coded sample numbers, and the per-window counts do not drop when a loaf is held. -> marked as placeholders in comments; wiring them is Ask first.

Ask first
- before.html:414-439: reservation is not sent anywhere; the confirmation's text reminder and code are promises the page cannot keep. -> wire to the bakery's reservation list or SMS provider, or change the confirmation copy to what actually happens. Owner decision.
- before.html:178: "Wholesale" links to `#` and goes nowhere. -> link the real page or remove it from the nav (navigation change).
- On phones the reservation card sits under 11 bake rows. The nav link "Saturday sourdough" reaches it; moving the card above the board on small screens would change the page order, so not done.

Waived
- `status-dot` (before.html:56 / after.html:57): the dot in the open/closed pill is a real status with a text backup ("Open until 6 p.m." / "Closed. Opens…") and changes color with it. Kept. No chart exists to record it in; listed here.
- `edge-stripe`-like rust border on the "next out of the oven" notice (before.html:74): a notice, which the catalog excludes. Kept.

Worth keeping
- The content: real bake times, prices, descriptions, live open/closed status, a next-batch countdown, the Friday 6 p.m. cutoff logic. This is what makes it Nine Loaves and not a template.
- The flour/crust/rust palette, the serif headings with tabular times, the dark "ticket" reservation card as the one bright spot.
- Real `<label>`s, `fieldset`/`legend`, native radios styled as segments, `autocomplete`, `type="tel"`, `:focus-visible` rings in the palette, `role="alert"` errors, `aria-live` confirmation.

## Case and direction

Case: **heavy by the rule** (Task path 2, Truth 2), but the look is not the problem. The owner said to go ahead, so no wait. The direction keeps the existing brand and spends the work on the floor and on truth, not on a restyle.

- Product: the home page of a neighborhood bakery at 14 Mercer Street: today's bake times, the hours, and the Saturday sourdough reservation.
- Use: on a phone on the way over or at the door, often in a hurry before 9 a.m. on a Saturday; sometimes on a laptop the night before.
- Character: warm, plainspoken, a bit floury.
- The bright spot: the dark reservation card and the "next out of the oven" notice. Everything else stays quiet.
- Signature: the bake board as a timetable: serif clock times with small "a.m./p.m.", one line per batch. Kept as is.

## What changed (after.html)

Tokens
- `--muted` darkened to `#74604f` for contrast.
- Global `[hidden] { display: none !important; }` so the form and the empty next-batch box actually hide.

Layout (new, below 960 px and 640 px)
- Intro, main grid and hours strip stack to one column; the reservation card stops being sticky.
- Header wraps: brand, status pill, then the nav in its own row that scrolls sideways if it must. Nav items, order and links unchanged.
- Bake rows become time / item / price with the status chip on a second line; name and phone stack; hours become 4 then 2 columns; 16 px gutters; h1 34 px.

Form
- Inputs 16 px; name placeholder removed; `aria-describedby="err"` on name and phone.
- Script reads fields through `form.elements` (`f.name`, …) instead of `form.name`. Note: before.log calls `form.name` a bug that throws; per the HTML spec `HTMLFormElement` has `[LegacyOverrideBuiltIns]`, so it returns the input and probably worked. The change is for clarity and does not alter behavior. Not run in a browser.
- "Change or cancel" link gets a 24 px+ target.

Truth and copy
- "Sold out" (struck through) -> "Usually gone", no strikethrough; board note says the times are the usual ones.
- Middle-dot lines rewritten as sentences; eyebrows in sentence case without tracking.
- Placeholder comments on the hard-coded stock numbers.

Motion
- Stock bar animates `transform: scaleX` instead of `width`; transitions off under `prefers-reduced-motion`.

Untouched: business logic (hours, cutoff, bake states, stock arithmetic), every link, id and field, the palette, the type and the layout at desktop width.

## Self-check

1. Cover the logo: the bake timetable, the sourdough ticket card and the Mercer Street copy are not things another product would have. Passes.
2. Neighbor test: another bakery would get a hero and a menu grid; this keeps the timetable as the main content. No change needed.
3. Containers: same count at desktop; one fewer visible box (the empty next-batch box no longer shows).
4. Colors: rust = action and "soon", leaf = open / on the shelf, crust = selected / today / reserved, muted = past or gone. Each has a job.
5. Dots and pills: the open pill's dot and every status chip carry text, so color is never the only signal.
6. Task: the reserve form is in the same place at desktop; on phones it is below the board, reached by the nav link (see Ask first).
7. Detector and wiring: see below.
8. Fresh look: skipped, as instructed (no sub-agent).
9. Not checked: below.

## Score

Before: 14/24 Admitted. After (estimated from code): **18/24 Outpatient**.

- Task path 2 -> 3 (fits phones in code; reserve still below the board on phones and still sends nothing)
- Truth 2 -> 3 (sell-outs and update claim now honest; confirmation still promises a text, Ask first)
- Native fit ~3 -> ~3 (dead Wholesale link remains, Ask first)
- States ~2 -> ~3 (hidden form and empty box fixed; no sending, failure or offline state because there is no request)
- Access ~2 -> ~3 (contrast, 16 px inputs, target, described-by errors, reflow at 200%; unverified in a browser)
- Specificity 3 -> 3 (tracked caps and middle dots gone; looks the same otherwise, on purpose)

## Detector

- before.html: **5 findings** (5 minor): status-dot :56, tracked-caps-label :61, animate-layout :113, template-punctuation :239, template-punctuation :399.
- after.html: **1 finding** (1 minor): status-dot :57, kept as a real status (see Waived).

Both run with `--platform web` (plain HTML, no package.json). Exit code 2 on both, meaning findings were printed.

## Wiring check

`node …/scripts/record.js --check after.html`:

```
Wiring kept: 7/7 links, 7/7 fields, 0/0 handlers, 0/0 test ids, 24/24 ids, 0/0 routes, 1/1 files.
```

The page script also parses (checked with `new Function` in Node; not executed against a DOM).

## Rewritten

- after.html:199 "Bakery · 14 Mercer Street" -> "Bakery, 14 Mercer Street" (template-punctuation)
- after.html:223 "Updated by the bakers through the day" -> "Usual times for each batch" (truth: static data presented as live)
- after.html:231 "Saturday sourdough · usually gone by 9" -> "Saturday sourdough, usually gone by 9 a.m." (template-punctuation, tracked-caps-label)
- after.html:235 "Country sourdough, 900 g · $9" -> "Country sourdough, 900 g, $9" (template-punctuation)
- after.html:243 placeholder "Ada Ruiz" -> removed (placeholder that reads as an entered value)
- after.html:250 "· limit 2 per household" -> "(limit 2 per household)" (template-punctuation)
- after.html:266 and :426 "Pay at pickup · held until 1 p.m. · reservations close Fri, Dec 18, 6 p.m." -> "Pay at pickup. We hold it until 1 p.m. Reservations close Fri, Dec 18 at 6 p.m." (template-punctuation)
- after.html:284 "Closed Mondays · we close early if we sell out" -> "Closed Mondays. We close early if we sell out." (template-punctuation)
- after.html:347 "Open now · until 6 p.m." -> "Open until 6 p.m." (template-punctuation)
- after.html:359 "Closed · Opens tomorrow at 8 a.m." -> "Closed. Opens tomorrow at 8 a.m." (template-punctuation)
- after.html:380 "Sold out" -> "Usually gone" (truth: estimated sell-out shown as fact)
- after.html:399 "Closed Mondays · this is Tuesday's bake" -> "Closed Mondays. This is Tuesday's bake." (template-punctuation)
- after.html:402 "<item> · 11:30 a.m." -> "<item> at 11:30 a.m." (template-punctuation)

## Not checked

- No browser or simulator was available: nothing was rendered, screenshotted or clicked. Layout at 375 / 768 / 1280 / 1920, 200% zoom, the header wrap, the bake-row reflow and the form's hide/show after submit are reasoned from the CSS, not seen. No before/after screenshot pair; before.png is from an earlier run and may be stale.
- Keyboard and screen-reader pass not run (Tab order, focus rings, `role="alert"` announcement).
- Contrast ratios computed by hand from the hex values, not measured on screen.
- The `form.name` question in before.log: resolved from the spec, not from a run.
- Dark mode: the page has no dark palette and none was added (brand identity); how a browser's forced dark mode treats it was not checked.
- Time-dependent states (before opening, open, after close, Monday, Saturday morning, Friday after 6 p.m.) were read in the code, not exercised.
- Performance: not profiled.
- The fresh-look sub-agent: skipped as instructed.
- The DOM probe was not run (no browser).
- No `.unslop-anything/chart.md` exists; `chart` can be run to record the waivers. The visit was not saved under `.unslop-anything/visits/`; this report.md is the record for this run.
