# Zones screen: unslop-anything `treat`

```text
Dr. Unslopovich's diagnosis
Verdict: The nameserver card knows exactly what it is for. The list under it says "Active" sixteen times, gives every domain a made-up colored favicon, and nothing on the screen shows where keyboard focus is.
Stack: Single-file HTML/CSS/JS mock-up of an Android (Material 3) app, 412×915. Judged as the native app it stands for. Detector run with --platform mobile.
Reviewed: Zones main screen (after.html), plus the purge sheet, DNS records page and Add site page it opens. Top tasks: see each zone's plan and status (and spot the pending one), purge a zone's cache, open its DNS records, add a site. Reviewed from code only, plus the committed before.png (dark theme, possibly stale). No simulator or browser was run.
Score (before): 14/24 Admitted  Task path 3 · Truth 3 · Native fit ~3 · States ~2 · Access ~1 · Specificity 2
Performance: Not profiled. Static lead: 17 rows rendered with innerHTML on every keystroke in search. That's fine at this size, but a real list needs a virtualized list (LazyColumn).
```

## Findings (line numbers in before.html)

**Critical**
- before.html:66, 100: No focus indicator anywhere. Buttons get no focus style, and the search input sets `outline: none` with nothing to replace it. Keyboard, D-pad and Switch Access users can't see where they are. *Fix:* a global `:focus-visible` ring in `--primary`, and a `:focus-within` ring on the search field.
- before.html:166–167, 135, 105–106: Touch targets under 48dp. The DNS and Purge buttons on each row are 36px tall, the nameserver copy buttons are 36×36, and the filter chips are 32px with no larger hit area. These are the most-used controls on the screen. *Fix:* DNS and Purge become 48px tall, the copy buttons become 48 (the nameserver row is now 48 tall), and the chips get a 48px hit area through `::after`.

**Noticeable**
- before.html:16: `--text-3` #7a8494 on #f7f8fb has about 3.6:1 contrast. It's used for row meta, the account line, hints and chip counts, so small text fails 4.5:1 in light mode. *Fix:* #646d7c (about 5.0:1). Dark mode already passed.
- before.html:477: Every active row shows a green dot plus "Active". That's 16 repeats of what the "Active zones" header already says. Together with the plan pill it makes the meta line wrap ("· 38.1K / req/24h" breaks across two lines in before.png). *Fix:* remove them. Status comes from the section ("Needs action" or "Active zones"), so it is text, not color alone.
- before.html:144–147, 402, 432–434: A letter tile on every row with a color hashed from the domain [icon-tile]. These colors mean nothing, and the tile takes 48px of a row that is short on width. *Fix:* removed. The domain name is the identity.
- before.html:153–164: Plan pills in four tint colors (blue, purple, inverted), with raw hex and a separate dark-mode override block. Plan is a property, not a status. *Fix:* the plan is plain medium-weight text at the start of the meta line ("Business · 1.6M req/24h"). On the pending card it reads "Free plan".
- before.html:118–120: Section labels in small tracked capitals ("NEEDS ACTION", "ACTIVE ZONES") [tracked-caps-label]. *Fix:* 14px/500 sentence case in `--text-2`.
- before.html:243: Proxied records use #e3701b orange. That is about 3.1:1 on white, which fails for 12px text, and the orange cloud is another provider's signature. *Fix:* `--primary`. The "Proxied" or "DNS only" text label is still there.
- before.html:351: The purge-by-URL textarea has only a placeholder as its label [placeholder-label]. *Fix:* `aria-label="URLs to purge, one per line"`.

**Minor**
- before.html:602: An em dash joins two clauses in the snackbar [em-dash]. Rewritten.
- before.html:584: The domain error gave no next step. Rewritten.
- before.html:203–229: The sheet and page transitions ignore reduced motion. *Fix:* a `prefers-reduced-motion` block turns off transitions.
- before.html:605: The sheet and pushed pages have no Back equivalent apart from on-screen buttons. *Fix:* Escape closes the sheet, or else the top page. It stands in for system Back in the mock-up. In the app, use `BackHandler` or predictive back.
- before.html:186–189: At rest, the extended FAB covers the DNS and Purge buttons of the third visible row (see before.png). The rows can scroll clear of it, so this is not a block. *Suggestion (not applied):* collapse the FAB to an icon while the list scrolls, which is the standard Material behavior.

**Ask first**
- before.html:309, 332: "Account" appears twice: as the avatar in the app bar and as a navigation tab. Removing one changes the navigation structure, so it was left as is.
- before.html:308, 330–332, 354 (Add record at 364): Notifications, Analytics, Security, Account and "Add record" do nothing in the mock-up. That's expected for a mock-up, but they need to be wired before anyone tests with users.

**Worth keeping**
- The pending zone at the top, in amber, with both nameservers in monospace and one-tap copy buttons, and with "Check nameservers" giving a loading state and an honest result. This is the screen's bright spot.
- The DNS and Purge actions sit right on each row, with accessible names that include the domain.
- Purge opens a bottom sheet with a choice of scope and a destructive button whose label matches the choice.
- Add site validates as you type, catches duplicates, and adds the new zone as pending.
- A real dark palette and a search empty state.

## Case and direction

**Case: light.** Task path and Truth are both 3. The structure is already native Material: a top app bar, a navigation bar, an extended FAB, a bottom sheet and pushed pages. The tells are in the zone rows and the labels, not the whole screen. So the work fixes the findings and keeps the palette, typeface, layout and navigation. The owner had already approved going ahead.

The direction is the existing design, sharpened:
- **Product.** Edgewise (a sample name) for someone running 17 sites on a DNS and CDN service.
- **Use.** Checked on a phone between other tasks, often one-handed, to find a zone and purge it or check it. That calls for dense rows, actions on the row, and 48dp targets.
- **Character.** Exact, operational, plain-spoken.
- **Bright spot.** The pending-nameserver card is the only warm color on the screen. Everything else is neutral, plus the blue accent for actions.
- **Signature.** Monospace for anything you would paste into a registrar or a DNS record: nameservers, record values and the purge URLs.

## What changed (after.html)

- **Tokens:** `--text-3` darkened for contrast. Added a global `:focus-visible` ring and a reduced-motion block.
- **Zone rows:** Removed the letter tiles, the per-row green dot, the per-row "Active" label and the tinted plan pills. The meta line is now `<b>Plan</b> · N req/24h` on a single line with tabular figures and an ellipsis instead of wrapping. The domain is now 16px. DNS and Purge are now 48px targets. Rows are 64px with even 16px start padding.
- **Pending card:** Removed the letter tile. The plan pill is now "Free plan" text beside the domain, and the status line sits under it. Nameserver rows and their copy buttons are now 48px.
- **Section labels:** Sentence case instead of tracked caps.
- **Chips:** 48px hit area, tabular counts. The amber dot on "Pending" stays (see Waived).
- **Search:** A visible focus ring.
- **Purge sheet:** The textarea now has an accessible label. Escape closes the sheet.
- **DNS page:** The proxied state uses `--primary` instead of raw orange.
- **Copy:** Two strings rewritten (see Rewritten).
- **Removed code:** The `COLORS` array, `colorFor()`, `fav()`, and the plan-tint CSS with its dark-mode override block.

**Waived**
- status-dot on the "Pending" chip (after.html, the `.chip .dot` rule) is kept because it carries real status. It matches the amber of the pending card, and the "Pending" label is the text backup. Silenced in place with a reason. There is no `.unslop-anything/chart.md` yet, so it isn't recorded there.

## Score

```text
Before: 14/24 Admitted    Task path 3 · Truth 3 · Native fit ~3 · States ~2 · Access ~1 · Specificity 2
After:  18/24 Outpatient  Task path 3 · Truth 3 · Native fit ~3 · States ~2 · Access ~3 · Specificity 4
```
- Task path 3 -> 3. The row actions are bigger targets, but the FAB still covers row actions at rest (the suggestion above is not applied).
- Truth 3 -> 3. No change. The data is declared sample data. The snackbars confirm purges that a mock-up can't actually perform.
- Native fit ~3 -> ~3. Escape stands in for Back. Real predictive back and insets can only be checked in the app.
- States ~2 -> ~2. Focus and reduced motion were added. There are still no loading, error or offline states for the zone list, because the mock-up has no fetch to attach them to.
- Access ~1 -> ~3. There's now a focus ring, 48dp targets, passing light-mode contrast for secondary text, and a label on the textarea. Text sizes are still px. The app would use sp.
- Specificity 2 -> 4. The tiles, pills, dots and tracked caps are gone. The color left on the screen is the pending card and the action blue, plus the monospace signature.

## Self-check

1. **Cover the logo:** The list is domains, request counts, nameservers and DNS records, so it couldn't be another product's screen.
2. **Neighbor test:** A competitor would get letter-tile favicons and colored plan pills. This screen drops both and keeps the warm color only for the zone that needs action.
3. **Containers:** Down. 17 tinted tiles and 17 tinted pills are gone. The list card and the pending card remain.
4. **Colors:** Blue means an action or the selected state. Amber means pending. Red is the destructive purge button. The user's avatar stays purple (that's identity, not meaning). There's no other color left.
5. **Dots:** One dot is left, on the Pending chip. It has a text label, so a color-blind user still gets it.
6. **Task controls:** DNS and Purge are in the same place on each row and are now 48dp. Add site is the same FAB.
7. **Detector and record:** The detector is clean. One hit is silenced with a reason (status-dot). `record.js --check` kept all wiring (below).
8. **Fresh look:** Skipped, as instructed. No sub-agent was run.
9. **Not checked:** See below.

## Detector counts (`--platform mobile`)

- **before.html:** 7 findings (4 noticeable, 3 minor): focus-removed ×3, status-dot ×2, tracked-caps-label ×1, placeholder-label ×1. Exit code 2.
- **after.html:** 0 findings ("Dr. Unslopovich found nothing in 1 file."). One status-dot is silenced in place with a reason. The two `focus-removed` hits on the textarea and the add-site input were not suppressed. They both already had focus border styles and now also sit under the global `:focus-visible` rule.

## Wiring check

`node record.js --check after.html`:
```
Wiring kept: 17/17 links, 5/5 fields, 0/0 handlers, 0/0 test ids, 44/44 ids, 0/0 routes, 1/1 files.
```

## Rewritten

- after.html:578 (was before.html:602) `"${d} added — update its nameservers to activate"` -> `"${d} added. Change its nameservers to activate it."` (em-dash)
- after.html:560 (was before.html:584) `"That doesn’t look like a valid domain"` -> `"Not a valid domain yet. Enter it like example.com"` (error with a cause and a next step)
- after.html:438 (pending card plan pill) `"Free"` -> `"Free plan"`: the text now comes from `${z.plan} plan` (a pill that was not a status, now text)
- after.html:341 (new accessible name, not visible) `aria-label="URLs to purge, one per line"` (placeholder-label)
- Removed from each active row: the label "Active" (it repeated the section header)
- "NEEDS ACTION" / "ACTIVE ZONES" were rendered from "Needs action" / "Active zones" by CSS uppercase. The source strings did not change. Only the capitals were removed.

## Not checked

- **No rendering.** No simulator, emulator or browser was run, so nothing was screenshotted after the change. All visual claims come from the code. The before.png in the folder (dark theme) was used for the before, and it may be stale. Light and dark, the largest text size, and other widths were not viewed. Native fit, States and Access are estimated (~).
- **Row width.** The row-width fit was worked out by hand (about 194px for the domain and meta beside DNS and Purge). Long domains, or "Enterprise · 18.9M req/24h", may ellipsize. This was not measured.
- **Contrast.** Ratios were calculated from hex values, not measured on screen.
- **Interaction.** No tap or keyboard walk-through was done. The page script passes `node --check`, but it was never executed.
- **DOM probe.** Not run, because no browser was available.
- **Performance.** Not profiled.
- **Fresh-look sub-agent.** Skipped, as instructed.
- **Truth.** The invented-numbers check was skipped because the data is declared sample data (the brand "Edgewise" is made up).
- **Platform specifics.** System Back, predictive back, window insets and `sp` text scaling only exist in the real Android app.
- **No chart.** There is no `.unslop-anything/chart.md`, so brand decisions and accepted exceptions were inferred. Run `chart` to record them.
- **before.html:** Left unchanged (34,131 bytes, mtime 22:07).
