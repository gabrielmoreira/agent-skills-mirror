# Zones screen: unslop-anything `treat`

```text
Dr. Unslopovich's diagnosis
Verdict: A careful Material screen. The last zone's actions sit under the Add site button, sheets nobody opened can still be reached by keyboard and screen reader, and each row has a rainbow letter tile that doesn't tell you anything.
Stack: Single-file HTML/CSS/JS mockup standing for a native Android app (Material 3); judged as Android, detector run with --platform mobile
Reviewed: Zones main screen (list, filters, nameserver card), zone actions sheet, purge sheet, DNS records page, Add site page. Top tasks: see each zone's plan and status, purge a zone's cache, open DNS records, add a site. Code only. No browser, emulator or screenshots of the after (before.png, a committed dark-mode capture, was viewed)
Score (before): 14/24 Admitted  Task path 3 · Truth 3 · Native fit ~3 · States ~2 · Access ~1 · Specificity 2
Score (after):  19/24 Outpatient  Task path 4 · Truth 3 · Native fit ~3 · States ~3 · Access ~3 · Specificity 3
Performance: Not profiled. Static lead: 17 rows rendered with innerHTML on every keystroke in search. Fine at 17, not a pattern for hundreds of zones.

Critical
- before.html:110, 160 `.scroll` has padding-bottom 96px, which only clears the 80px nav bar. When the list is scrolled to the end, the FAB (bottom 96, 56 tall) covers the purge and more buttons of the last zone (velvetfern.com.au). That zone can't be purged or opened from its row. -> padding-bottom 168px (nav 80 + FAB 56 + 2×16).
- before.html:479 Each zone row is `role="button" tabindex="0"` with real buttons inside it (purge, more). Children of role=button are presentational, so screen readers can flatten or drop the row's purge and more controls. -> Row is a plain container; the name/meta area is a real `<button class="zmain">`; purge and more are sibling buttons.
- before.html:308, 311, 335, 349 Closed sheets and pages are moved off-screen with transform only. Tab and TalkBack still reach their radios, inputs and buttons with no visible result. When a sheet is open, the list behind the scrim can also still be reached. -> `inert` on every layer that isn't on top (`syncLayers()`). Focus moves into a sheet or page when it opens and goes back to the control that opened it when it closes.

Noticeable
- before.html:121, 153, 100, 124, 203, 96, 243 Touch targets under 48dp: nameserver copy buttons 36, row purge/more 44, chips 32, text and filled buttons 40, search clear 32, snackbar action 36. -> Copy and row buttons are now 48. Chips and buttons keep their Material visual size and get a 48dp hit area through `::after`. The chips row padding was moved so that hit area is not clipped.
- before.html:390, 415, 480 Every row starts with a letter tile whose color is hashed from the domain name. 12 unrelated colors carry no meaning and compete with the one zone that needs attention (icon-tile, color without a job). -> Tiles deleted. The domain name gets the room, and the truncated "req/24h" meta in before.png now fits.
- before.html:139-141, 107, 422-423 A green dot on 16 of 17 rows and dots on the Active/Pending chips repeat what the text already says (status-dot). -> Dots removed. Pending is now shown by a warning icon plus "Pending nameservers" in the warning color, so it doesn't depend on color alone.
- before.html:134 The zone list is a white card with a 1px gray border inside a 16px margin (new-default card). -> Full-bleed Material list with inset dividers. The DNS list follows (`.rec` padding).
- before.html:145, 484, 521, 184 Plan pills are `toUpperCase()` with letter-spacing, and stat labels in the zone sheet are tracked uppercase (tracked-caps-label). -> Sentence case at 12px. Plan colors kept, because they encode the plan.
- before.html:94 Search input has `outline: 0` and nothing replaces it (focus-removed). -> `.search:focus-within` draws a 2px primary ring.
- before.html:326 Custom-purge textarea has only a placeholder as its label (placeholder-label). -> `aria-label="URLs to purge, one per line"`. The placeholder now uses the zone's own domain.
- before.html:453, 651 "Re-check now" spins for 1.4s with the label unchanged, and the spin is the only sign that something is happening. -> Label reads "Checking…" while the check runs.
- No loading, error, offline or pull-to-refresh state for the zone list (data is in memory). Not fixed: it needs a data layer this mockup doesn't have. See Ask first.

Minor
- before.html:240 `transition: all` on the snackbar (transition-all). -> `transform, opacity`.
- No `prefers-reduced-motion` handling for the sheet, page and spinner motion. -> Reduced-motion block added.
- before.html:687 Em dash in the www validation message (em-dash). -> Period.
- before.html:299 Active nav item had no `aria-current`. -> Added.
- before.html:646 Keyboard handler for the old role=button row. -> Removed. The native button now handles Enter and Space.

Ask first
- before.html:363-365 Plan prices ($25/mo, $250/mo) and features ("100% SLA", "WAF, image optimization") are product claims. Confirm that they are real or mark them as placeholders.
- Zone list loading, error, offline and pull-to-refresh states. These need a decision on how fetching works.
- Analytics, SSL/TLS and "Open <domain>" in the zone sheet, "Add record" on the DNS page, and the Analytics/Security/Account tabs do nothing in the mockup. Confirm they're out of scope.
- Recheck started from the zone sheet while a filter hides the nameserver card gives no feedback until the snackbar appears 1.4s later.

Waived
- animate-layout on the extended FAB collapse (after.html, `.fab`): this matches the platform's ExtendedFloatingActionButton and moves one element, not the page layout. Silenced in place with a reason. Not yet recorded in a chart, because there is no `.unslop-anything/chart.md`.
- focus-removed on `textarea, .field input`: false positive. Focus is drawn as a 2px primary border on the next rule. Silenced in place.

Worth keeping
- The nameserver card. It's the right bright spot: the domain, the two nameservers with copy buttons, and "Re-check now". It is the screen's one warm color.
- Purge confirmation in a bottom sheet. "Purge everything" is shown as destructive, and "Custom purge" stays disabled until a URL is entered.
- The disabled purge on the pending zone explains itself ("Available once the zone is active").
- The Add site validation copy: root domain, duplicate zone, www.
- A real dark palette with its own tokens, and Material 3 structure: nav bar, extended FAB that shrinks on scroll, sheets, snackbar.

Not checked
- Nothing was rendered. No browser, emulator or device was available, so the after has no screenshots in light, dark or largest text, and nothing was tapped or tabbed through. Layout effects of the edits (full-bleed list, removed tiles, hit areas, 168px bottom padding) were worked out from the code and are not verified.
- The DOM probe was not run: contrast, clipping and target sizes come from reading the CSS.
- Screen-reader behavior of `inert` and the focus moves was not tested with TalkBack or any other screen reader.
- Text scaling: the mockup uses px. The native build must use sp.
- Performance: not profiled.
- The invented-numbers check was skipped because the zone data is declared sample data.
- Fresh-look sub-agent skipped, as instructed.
- The detector reads code patterns only. A clean run on after.html doesn't prove the screen is clean.
```

## Case and direction

**Light.** The screen is mostly designed: Material 3 structure, real nouns (zones, nameservers, purge), a proper dark palette, and a clear bright spot. I fixed only the findings and kept the palette, type and navigation. Because the case is light, no new five-line direction was written; the existing design is the direction. The owner had already approved going ahead.

Self-check:
1. **Cover the logo:** the content still says DNS/CDN (nameservers, plans, purge, req/24h). Removing the rainbow tiles took away the most template-like element.
2. **Neighbor test:** a competitor would likely get the colored letter avatars. That was the decision I changed.
3. **Containers:** fewer. The list card and border are gone, and so are 17 tiles.
4. **Colors:** the warning amber (pending), the plan tints (plan), primary (selection and actions). Every remaining color marks a state or a plan.
5. **Dots:** none left. Pending uses an icon plus text.
6. **Task:** purge and more are in the same place on each row and are now 48dp. The last row's actions are no longer under the FAB.
7. **Detector:** 0 findings after; two hits silenced with reasons (see Waived). `record.js --check`: everything kept.
8. **Fresh look:** skipped, as instructed.
9. **Not checked:** listed above.

## Detector counts (`--platform mobile`)

- **before.html:** 6 findings (3 noticeable, 3 minor): focus-removed ×2, placeholder-label, status-dot, animate-layout, transition-all.
- **after.html:** 0 findings ("Dr. Unslopovich found nothing in 1 file."). Two of the six were silenced with reasons rather than changed: animate-layout (waived) and focus-removed on the textarea (false positive). The other four were fixed.

## What changed (after.html)

**Tokens and shared components**
- Removed the `.fav`, `.st`, `.chip .dot` styles and the `COLORS`/`colorFor` palette.
- `.list` is now full-bleed with inset dividers; `.rec` padding adjusted to match.
- Added a 48dp hit-area rule for chips, text and filled buttons, search clear and the snackbar action. Row and copy buttons are now 48.
- Plan pill and stat label are sentence case with no letter-spacing.
- Added a focus ring on the search field, changed the snackbar transition to `transform, opacity`, and added a reduced-motion block.

**Zones screen**
- New row markup: `.zone` container → `button.zmain` (name and meta) plus purge and more buttons.
- Pending status shows a warning icon. Chips no longer have dots.
- `.scroll` padding-bottom is now 168px. The nav item has `aria-current="page"`.
- Nameserver card: the re-check label changes to "Checking…" while the check runs.

**Sheets and pages**
- `inert` on every hidden layer, managed by `syncLayers()`, `openPage()` and `closePage()`.
- Focus moves into a sheet or page when it opens and back to the opener when it closes.
- The zone sheet header lost its tile. The purge textarea has an aria-label and a placeholder per zone.

**Unchanged:** business logic, data, ids, handlers, copy apart from the list below, and navigation.

## Rewritten

- after.html:495, 556 "ENTERPRISE" / "BUSINESS" / "PRO" / "FREE" -> "Enterprise" / "Business" / "Pro" / "Free" (tracked-caps-label)
- after.html (`.stat .k`) "REQUESTS" / "CACHED" / "BANDWIDTH" (uppercase by CSS) -> "Requests" / "Cached" / "Bandwidth" (tracked-caps-label)
- after.html:688 "Re-check now" while running -> "Checking…" (missing loading state)
- after.html:722 "Add {domain} instead — www is added as a DNS record." -> "Add {domain} instead. www is added as a DNS record." (em-dash)
- after.html:339 textarea had no accessible name -> aria-label "URLs to purge, one per line" (placeholder-label)
- after.html:581 placeholder "https://example.com/styles/main.css" -> "https://{zone}/styles/main.css" when the sheet opens (specificity)

## record.js --check

```
Wiring kept: 2/2 links, 5/5 fields, 0/0 handlers, 0/0 test ids, 30/30 ids, 0/0 routes, 1/1 files.
```

before.html was not modified. It is still 44117 bytes with a 22:08 timestamp.
