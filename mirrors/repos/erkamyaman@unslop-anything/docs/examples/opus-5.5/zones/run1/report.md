# Zones screen: treat

```text
Dr. Unslopovich's diagnosis
Verdict: A well-planned Zones screen where the purge button uses the same refresh arrow as "Re-check now", and a keyboard or screen-reader user tabs straight into sheets that aren't open.
Stack: Single-file HTML/CSS/JS mock-up of a native Android (Material 3) app. Judged as that Android app. Detector run with --platform mobile.
Reviewed: Zones (main screen), the purge-cache sheet and confirm dialog, the add-site sheet, and the DNS records screen. Top tasks: check a zone's plan and status, purge a zone's cache, open DNS records, add a site. Reviewed from code only (profile: prototype or mock-up). No browser or emulator was available.
Score (before): 15/24 Admitted  Task path 3 · Truth 3 · Native fit ~3 · States ~2 · Access ~1 · Specificity 3
Score (after):  20/24 Outpatient Task path 4 · Truth 3 · Native fit ~4 · States ~3 · Access ~3 · Specificity 3
Performance: Not profiled. Static leads: all 17 rows are rebuilt with innerHTML on every keystroke in search (before.html:390, :337). That is fine at 17 rows. A real app needs a lazy list (LazyColumn) once accounts get large.
```

## Diagnosis (before.html)

Critical
- before.html:52, :127 `outline: none` on the search input and on the sheet inputs, with nothing to replace it. The search pill shows no focus at all. The text fields fake focus by always having a 1.5px primary border, so a focused field looks the same as an unfocused one. This hurts keyboard and switch-access users. -> Focus ring on the pill (`:focus-within`), an outline-colored field border that turns primary when focused, and a global `:focus-visible` ring.
- before.html:115, :139 Closed sheets and the DNS screen are only moved off screen with `transform`. They stay in the accessibility tree and the tab order. TalkBack reads "Purge cache… Add a site… DNS records" on the main screen, and Tab walks into invisible controls. While a sheet is open, everything behind the scrim can still be reached. -> `visibility: hidden` after the slide-out, `inert` on every layer except the top one, focus moved into the opened layer and back to the control that opened it.

Noticeable
- before.html:330, :312 The row's "Purge cache" button uses the circular refresh arrow (`#i-purge`). That is the same icon as "Re-check now" on the pending card and the same shape Android uses for "refresh". Purge is a top task, and its icon reads as "reload this row". -> A separate sweep icon (`#i-sweep`, Material "delete_sweep") for purge, in the row and in the sheet. The refresh arrow stays on Re-check.
- before.html:91, :47, :69 Touch targets: the row DNS and purge buttons are 40px, the app-bar buttons 44px and the nameserver copy buttons 36px. All are below 48dp. -> 48px each. Text buttons and chips keep their visual height and get an expanded hit area of 48px.
- before.html (whole file) No pressed state on chips, buttons, the FAB, nav items or copy buttons. Only `.icon-btn` and `.opt` had one. -> A Material state layer (12% currentColor on `:active`).
- before.html:8–25 and hard-coded hex at :56, :67, :84–86, :110, :117, :146, :150–152 Light only, and raw hex in components. An Android app is expected to have a designed dark theme. -> Every component color moved to a role token, and a dark palette added under `prefers-color-scheme: dark`.
- before.html:103 FAB shadow tinted blue (`rgba(20,50,110,.3)`), which reads as a glow. -> Neutral Material level-3 elevation token.
- before.html:396–404 The add-site form has no keyboard submit action. Its error text is not tied to the input or announced, and the field border doesn't change on error. -> `enterkeyhint="go"` and Enter submits, `aria-describedby` plus `aria-live` on the help text, and a danger-colored border and label on error.

Minor
- before.html:150 `transition: .18s` on the snackbar animates every property. -> `opacity, transform` only.
- before.html:57 Chip counts at 75% opacity drop to about 3.5:1 contrast. -> Full muted color.
- before.html:336 The empty state reads `No zones match “”` when a filter (not a search) is empty. -> "No pending zones" / "No active zones".
- before.html:265 The snackbar is not a live region, so "Cache purged" is never announced. -> `role="status"`.
- before.html:206 Selected nav item not exposed. -> `aria-current="page"`.
- before.html:229, :246, :253 Sheets and the dialog lack `aria-modal`. -> Added.
- before.html:313 Pending card button "DNS" is vaguer than the row's "DNS records for …". -> "DNS records".
- No Back handling. On Android, system Back should close the top sheet, then pop the DNS screen. -> Escape stands in for system Back in the mock-up.

Ask first
- after.html:233, :312, :330 (record check) Two of three `#i-purge` icon links were replaced on purpose by `#i-sweep` (row purge button and "Purge everything" option), so purge no longer shares the refresh icon. `#i-purge` is still used by "Re-check now". Revert if the refresh arrow is the brand's purge icon.
- before.html:79, :287–288, :323 The letter tiles take their color from a hash of the domain: 8 colors with no meaning, and "N" appears on three zones. Suggest dropping them, or one neutral tone, so the domain name gets the width. Not changed: this would change the look in a light case.
- before.html:319, :326 The meta line shows the 24h request count ("· 4.2M"), but its column header "Requests 24h" sits at the far right above the action buttons. Suggest putting the unit next to the value. Not changed.
- before.html:186, :187, :207–209, :218 Notifications, Account, the Analytics/Security/Account tabs and "Add record" do nothing in the mock-up. Expected for this scope; confirm they are wired in the app.
- Rows are not tappable. On Android a row usually opens the zone. Changing that would redefine a control, so it is not changed.

Worth keeping
- The pending zone as a warning callout at the top with copyable nameservers and Re-check. It is the right "bright spot" and specific to the product.
- Purge flow: a sheet with the cost spelled out ("Origin load will spike…"), then a confirm for the irreversible "Purge everything". The confirm is correct here because purge can't be undone.
- The DNS screen's Proxied / DNS only column has text, not just the orange cloud.
- Material 3 structure: top app bar, filter chips with counts, extended FAB, navigation bar, bottom sheets and snackbars.

## Case and direction

**Light.** The screen is designed and specific to the product. Its problems are access, states and one wrong icon, not a generated look. The light palette, type, layout and content were kept. The direction is the existing one: Material 3 with the brand blue `#1f5fbf`, and the pending zone as the only bright spot. Owner already approved, so the fixes went ahead without waiting.

## What changed (after.html)

Tokens
- New role tokens (`--on-primary-soft`, `--on-warn-soft`, `--warn-inset`, `--outline`, `--on-danger`, plan, proxy, handle, snack and shadow tokens). Components use them instead of raw hex.
- Dark palette under `prefers-color-scheme: dark` (after.html:40), plus `color-scheme: light dark`.
- Neutral elevation token for the FAB (after.html:160).

Shared components
- Global `:focus-visible` ring (after.html:83). Search pill `:focus-within` ring (:107). The field border is `--outline` and turns primary only on focus (:184 onward), with an error state through `:has(.err)`.
- State layer on `:active` for buttons, chips, FAB, nav indicator and copy buttons. Expanded 48px hit area for 40px buttons and 32px chips (:86–90).
- Icon buttons 48px (:102), copy buttons 48px (:126). Row action buttons now use the 48px default.
- Sheets and the DNS screen hidden with `visibility` after sliding out (:172, :200). Reduced-motion turns off the slide transitions. Snackbar transition limited to opacity and transform (:211).

Zones screen and overlays
- Purge icon is now `#i-sweep` in the row (:396) and the purge sheet (:299).
- Focus management: the top layer gets `inert` on everything behind it (:409). Focus goes to the sheet title or DNS Back, and returns to the opener on close. Escape closes the top layer, standing in for system Back.
- `aria-modal`, `aria-describedby`, `aria-current`, `role="status"`, `aria-live` on the add-site help. `enterkeyhint="go"` and Enter submits the add-site form.
- Empty state names the filter when there is no search.

Self-check
1. Cover the logo: the nameserver callout, the Proxied column and the purge-cost copy still mark it as a DNS/CDN console.
2. Neighbor test: a competitor might get the same Material shell. The pending-nameserver callout with one-tap copy is the deciding difference, and it was kept.
3. Containers: unchanged (one list card, one callout). None added.
4. Colors: unchanged in light, except the FAB shadow is no longer blue. The letter-tile colors still mean nothing (Ask first).
5. Dots: the green dot is always paired with the word "Active", so it is a status. The detector hit is silenced with a reason. Plan pills are real statuses with text.
6. Task: purge and DNS stay in the same place on each row, are now 48px, and purge has its own icon. "Add site" FAB is unchanged.
7. Detector: before.html 5 findings, after.html 0. Two suppressions with reasons: `focus-removed` on the search input and field focus rule, which have replacement rings, and `status-dot`. record --check: 2 links missing, both intentional (below).
8. Fresh look: skipped at the owner's request.
9. Not checked: see below.

## Detector counts (`--platform mobile`)

- before.html: **5 findings** (2 noticeable, 3 minor): focus-removed ×2 (lines 52, 127), status-dot (88), glow-shadow (103), transition-all (150). Exit 2.
- after.html: **0 findings** ("Dr. Unslopovich found nothing in 1 file."). Exit 0. Three inline ignores with reasons: `focus-removed` on lines 109 and 186, `status-dot` on line 146.

## record.js --check

```text
Exit code 2
Wiring kept: 20/22 links, 0/0 fields, 0/0 handlers, 0/0 test ids, 48/48 ids, 0/0 routes, 1/1 files.

Missing:
  link     #i-purge (2 of 3)   was at after.html:233, after.html:312, after.html:330
```

Both missing links were replaced on purpose by `#i-sweep`, so purge no longer shares the refresh icon with Re-check. The third `#i-purge` (Re-check now) is kept. This is listed under Ask first. All 48 ids, including every element id the script uses, are still there.

## Rewritten

- after.html:379 "DNS" -> "DNS records" (vague-button: matches the row's "DNS records for …" label)
- after.html:402 `No zones match “”` (shown when a filter, not a search, is empty) -> "No pending zones" / "No active zones" (truth: the empty state names the actual cause)

## Not checked

- Nothing was rendered: no browser, emulator or screenshots. Layout, the dark palette, contrast of the new dark tokens, and whether "DNS records" fits beside "Re-check now" (it should, with about 380px available) are estimated from code.
- Largest font size: sizes are CSS px in the mock-up. The real app needs `sp`. Clipping at font scale 2.0 not checked.
- System Back and predictive back: only simulated with Escape. TalkBack order and announcements were not run.
- Keyboard covering the add-site field (IME insets) not checked.
- Loading, error and offline states for the zone list, purge and add-site don't exist in the mock-up. Adding them needs a data layer, which is out of scope. They are still missing.
- Performance: not profiled.
- Fresh-look sub-agent: skipped as instructed.
- Data is sample data (domains, request counts, DNS records), so the invented-numbers check was not applied.
- No chart (`.unslop-anything/chart.md`) exists. Offer: run `chart` to record platforms, brand and accepted exceptions.
