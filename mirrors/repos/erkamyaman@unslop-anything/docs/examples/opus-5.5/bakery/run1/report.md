# Nine Loaves home page: unslop-anything `treat`

## Diagnosis (before.html, identical to after.html before treatment)

```text
Dr. Unslopovich's diagnosis
Verdict: A well-dressed bakery page that tells a phone visitor to scroll sideways, puts eight loaves "On the shelf" after the doors have shut, and confirms reservations it never sends.
Stack: Plain HTML, CSS and inline JS, one file. Website (a site that persuades someone to act, with one small app-like task: the reservation form).
Reviewed: Home page. Top tasks: see what is baked today and when, check the hours, reserve a Saturday sourdough. Code only, plus the existing before.png (1440 wide, light). Profile: prototype or mock-up.
Score: 14/24 Admitted  Task path 3 · Truth 2 · Native fit ~2 · States ~2 · Access ~2 · Specificity 3
Performance: Not profiled. Static leads: none of note. 8 list rows, no images, no web fonts, no dependencies.

Critical
- before.html:469-489 The form shows "You're on the shelf" with a code once the name and phone check pass, but nothing is sent or stored. The page claims a reservation was made when nothing was sent (high on sight). -> Needs a real endpoint. That changes data flow, so it is under Ask first and not fixed here.
- before.html:74-79, 127, 37 There is no media query anywhere. The grid is `1fr 420px` with 40px gutters and the hours row has two fixed columns, so at 375 wide the page scrolls sideways and the reservation panel sits off screen. Phone visitors are the main audience of a corner bakery. -> One column below 960px with the reservation right after the bake board, a 16px gutter and a stacked header below 640px.
- before.html:389-394 After closing time, or on Monday when the shop is closed all day, every item that is not sold out still shows "On the shelf" (before.png: "Closed · opens tomorrow 8 am" in the header above eight green "On the shelf" pills). That is wrong information. -> When the shop is closed for the day, drop the live pills and add "(closed now)" to the date.

Noticeable
- before.html:233 The status badge is hard-coded as "Open now · until 3:00 pm" until the script runs, so a slow or failed script states that the shop is open. -> Start hidden and empty, and let the script reveal it.
- before.html:250, 256 The bake board and the hours table are built only by script. Without JS the two things people come for are empty (`hidden-at-rest` in spirit). -> Not fixed. Rendering them in HTML would split the hours data between markup and the open/closed logic. Suggested: render on the server or at build time.
- before.html:15, 109, 139, 190 `--ink-3` #8a7b6c on the card #fffdf8 comes to about 4.0:1, used for 12-13px notes, meta, fine print and the "Sold out" pill. That is below 4.5:1. -> Darken the token to #6f6255 (about 5.9:1 on the card, 5.2:1 on the paper, 4.7:1 on the muted pill).
- before.html:178-182 Text and phone inputs are 14px, so iOS zooms the page on focus. -> 16px.
- before.html:469-489 After a successful submit, the focused submit button gets `display:none` and focus falls to the body. A screen reader user hears nothing reliable, because the live region was `display:none`. -> Give the confirmation `tabindex="-1"` and move focus to it. "Make another reservation" moves focus back to the name field.
- before.html:444 Loaf options read "Country · $9.00", which wraps mid-phrase in the 3-column grid (before.png: "Country · / $9.00", "Spelt & honey / · $10.00"). -> Name on its own line, then price, then stock.
- before.html:270, 147 A tracked-caps eyebrow "SATURDAY SOURDOUGH" over "Reserve a loaf for Dec 19" [tracked-caps-label]. -> Fold it into the heading.
- before.html:239, 70 "all morning" set in italic crust in the headline [accent-word]. -> Plain headline.

Minor
- before.html:322 Confirmation title is an inline-styled tracked-caps div [tracked-caps-label]. -> A serif paragraph styled by class.
- before.html:60 Colored dot inside the open/closed badge [status-dot]. It repeats the text and the badge color. -> Removed.
- before.html:254, 259 Hours and Find us are two more bordered cards, so four of four groups on the page are rounded cards with a 1px border (new default). -> Hours and Find us become plain sections under a rule. The bake board and the reservation keep their panels.
- before.html:240 "Check the board below for what's warm right now." narrates the page [narrated-ui]. -> Cut.
- before.html:415, 425 Middle-dot joins in the status text [template-punctuation]. -> Plain sentences.
- before.html:52, 175, 203 Links and buttons rely on the browser's default focus ring, while inputs and radios get a crust ring. -> One crust `:focus-visible` ring for links and buttons. Nav links get 10px vertical padding so they are easier targets.

Ask first
- before.html:469-489 Reservations go nowhere (see Critical). Wiring them to a backend, email or a booking service is a data-flow change and needs the owner.
- before.html:276, 469 "Closes Thu 6 pm" is shown but not enforced. The form accepts reservations at any time. Enforcing it is business logic.
- before.html:349 "Country sourdough: Saturday reservations only today" is shown sold out every day of the week, which is only true on Saturday. This is owner data.
- before.html:348, 359 Saturday opens at 7:30 (450) but croissants and country sourdough are listed at 7:00. Already noted in before.log. The owner needs to say which is right.
- before.html:276, 366 "17 of 60 loaves" and the per-loaf counts are fixed sample numbers in the script. Mark them as sample data until they come from the real stock.

Worth keeping
- Warm paper and crust palette, a serif for names and times, and the nine-dot logo. None of it is a template default.
- The bake board, with times in the serif and statuses in words ("In 25 min", "Out at 1 pm"), not color alone.
- Real radio groups, real labels, `autocomplete`, the 2-loaf limit enforced by the stepper, and errors in plain words.
- The header status computed from the hours table, including "opens tomorrow".

Not checked
- Nothing was rendered. No browser or simulator was available, so there are no screenshots at 375, 768, 1280 or 1920, no dark mode, no 200% zoom and no DOM probe. The layout at each width is estimated from the CSS.
- Contrast was computed by hand from hex values, not measured.
- Keyboard and screen reader passes were not run. The focus moves are reasoned from code.
- Performance: Not profiled.
- Dark mode: the page has no dark palette. Not added, because that changes the visual identity. Suggest it as a follow-up.
- Fresh-look sub-agent: skipped, as instructed.
```

## Case: Heavy (by the rule), treated close to light

Truth scored 2, and treatment.md calls any Truth score of 2 or less heavy. So every pass was run across the page. But the look is already this bakery's own, so the direction is built around the existing brand, and the palette, type and layout were kept.

## Direction

- **Product.** Nine Loaves' home page: what is baked today and when, the opening hours, and a hold on a Saturday sourdough that usually sells out.
- **Use.** Mostly on a phone, on the way over or at the door, often early on a Saturday. A glance, one thumb.
- **Character.** Warm, plain-spoken, exact about times.
- **The bright spot.** The bake board's times and statuses, and the reservation panel. Crust color stays there and on focus. Everything else stays paper and ink.
- **Signature.** Oven times set in the serif with a small am/pm, read like the board behind the counter (kept from the original).

The owner had already said to go ahead, so there was no wait.

## Score

| Dimension | Before | After | Reason for the after |
|---|---|---|---|
| Task path | 3 | 4 | Reservation follows the bake board on one column. No sideways scroll. |
| Truth | 2 | 3 | No false "On the shelf" or "Open now". The reservation still goes nowhere (Ask first). |
| Native fit | ~2 | ~3 | Fits phone widths, 16px inputs. Board and hours still need JS. |
| States and input | ~2 | ~3 | Closed state, focus moved on confirm and on "make another". There is still no sending or failure state, because there is no backend. |
| Access | ~2 | ~3 | Contrast token fixed, one focus ring, larger nav targets. Not verified with a screen reader. |
| Specificity | 3 | 4 | Accent word, eyebrows, dot and two of four cards removed. What is left is the board, the palette and the logo. |
| **Total** | **14 Admitted** | **20 Outpatient** | |

Task path 3 -> 4 · Truth 2 -> 3 · Native fit ~2 -> ~3 · States 2 -> 3 · Access ~2 -> ~3 · Specificity 3 -> 4

## Detector

- before.html: **4 findings** (4 minor): status-dot :60, tracked-caps-label :147, accent-word :239, tracked-caps-label :322. All four were confirmed in context.
- after.html: **0 findings**. ("Dr. Unslopovich found nothing in 1 file.") An intermediate run flagged `focus-removed` on a `.confirm:focus { outline: none }` rule I had added. The rule was deleted rather than silenced.

## What changed (after.html, home page)

Tokens
- `--ink-3` #8a7b6c -> #6f6255 to pass 4.5:1 for small text.

Shared styles
- One `:focus-visible` ring in crust for all links and buttons.
- Inputs 14px -> 16px.
- `minmax(0, 1fr)` for the main grid column.
- Status badge dot removed.

Layout
- New breakpoint at 960px: one column. `.left-col` uses `display: contents` so the order is bake board, then reservation, then hours and Find us.
- New breakpoint at 640px: 16px gutter, the header wraps with the nav on its own scrollable row, a 32px headline, and bake rows drop the pill and price under the item name. Panel, form and confirmation padding drops to 16px, and the footer stacks.
- Hours and Find us lost their card background, border and radius. They are now sections under a top rule.

Copy and markup
- Headline accent removed.
- Narrating sentence cut.
- Eyebrow folded into the reservation heading.
- Confirmation title is a classed `<p>`, not an inline-styled caps div.
- Loaf options: name, price and stock on separate lines.

Behavior (presentation only. Data, prices, limits and validation are unchanged)
- `closedForDay` (closed all day, or past closing): no live pills on the bake board, and the date line adds "(closed now)". Before opening on an open day the board still counts down as before.
- The status badge starts `hidden` with no text, and the script fills it and shows it.
- Focus moves to the confirmation after a reservation, and to the name field after "make another reservation".

before.html was not edited. Its size is still 23,497 bytes.

## Self-check

1. Cover the logo: the board of oven times, the Saturday hold with pick-up windows, and the paper-and-crust palette would not fit a bank or a gym.
2. Neighbor test: another bakery might get a similar two-column page. The decision that differs is the order on phones, which puts the Saturday hold straight after the board because that loaf sells out.
3. Containers went from 4 cards to 2.
4. Colors: crust is used for the action, the selection, focus and stock. Green means on the shelf. Muted means sold out or closed. Nothing is decorative.
5. Dots and pills: the decorative dot is gone. Every pill states its status in words.
6. Top task: the reservation is in the same place on desktop and earlier on phones. The nav link "Reserve a loaf" is unchanged.
7. Detector: 0 hits. `record.js --check`: everything kept (below).
8. Fresh look: skipped, as instructed.
9. Not checked: see the list above. Nothing was rendered and performance was not profiled.

## Rewritten

- after.html:233 "Open now · until 3:00 pm" (static) -> "" with `hidden`, filled by the script (truth: a false state before JS)
- after.html (script, open branch) "Open now · until " + time -> "Open now until " + time (template-punctuation)
- after.html (script, closed branch) "Closed · opens " + next -> "Closed. Opens " + next (template-punctuation)
- after.html (script, bake board) item pill "On the shelf" / "In N min" / "Out at …" when the shop is closed for the day -> no pill, and the date gains " (closed now)" (truth)
- after.html:239 "Bread out of the oven <em>all morning</em>, on the corner of Mercer Street." -> "Bread out of the oven all morning, on the corner of Mercer Street." (accent-word)
- after.html:240 "…baked in small batches through the day. Check the board below for what's warm right now." -> "…baked in small batches through the day." (narrated-ui)
- after.html:270-271 "SATURDAY SOURDOUGH" + "Reserve a loaf for Dec 19" -> "Reserve Saturday sourdough for Dec 19" (tracked-caps-label)
- after.html (script, loaf options) "Country · $9.00" -> "Country" / "$9.00" on separate lines (template-punctuation, wrapping)

## record.js --check

```text
Wiring kept: 5/5 links, 7/7 fields, 0/0 handlers, 0/0 test ids, 33/33 ids, 0/0 routes, 1/1 files.
```
