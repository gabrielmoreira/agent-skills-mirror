---
name: kortix-design
description: "Load before composing or reviewing an interface, writing UI copy, or choosing layout, visual style, and motion."
---

# Kortix Design

Build simple, calm, clean interfaces with an obvious purpose and next action. User-requested theme/brand/colors/font/mood override defaults; apply these rules within that style. This skill's appearance rules override `kortix-apps`, `webapp`, `website-building`. In `@kortix/ui` hosts, load `kortix-ui`; its components, tokens and banned-import contracts override generic examples.

Load `references/craft.md` for type/color/layout/accessibility/copy/responsive/dark mode/libraries/code; `references/motion.md` before ANY motion; `references/vocabulary.md` for exact design terms.

## Minimum layout

Open on data: title/actions, controls, items. No default hero/banner/featured block/carousel/counter. One left-aligned column, ~1200px maximum. Sidebar only for ≥4 separate sections; 2–3 views use tabs. No unrequested tagline, intro, eyebrow, about/context/promo box, footer or credits.

One controls row: tabs left, search/filter right, vertically centered. Phone: tabs then full-width search. Align everything to two edges. Plain list/grid, consistent image ratios/gaps, no image-overlay text. Delete elements not needed for the task.

## Default appearance

- White/near-white, near-black text, one secondary gray; same tokens in dark mode. One accent only for primary action/selection; most screens nearly colorless.
- Group/input/selection: soft gray fills. Thin border only for necessary separation (dropdown/secondary button). Never heavy shadow + border or nested cards.
- Small soft radii: controls ~8px, panels ~12px. One sans family; title ~24px bold, body 14–16px, muted 13px. Hierarchy through weight/gray, not many sizes.
- Group with proximity and whitespace before lines. Helpful icons only: one thin-stroke set, gray, 16–20px. No colored icon circles, emoji, gradients, glows, blobs, patterns, decorative badges or AI sparkles. Fix empty content, not decoration.
- Sentence case, short labels, action verbs. No lorem ipsum, invented numbers or logos.
- Every App has one favicon: a flat SVG glyph or one or two letters that say what it does, legible at 16px on light and dark. It is the App's only mark (`kortix-apps` references/web-static.md, "Icon").

## Components

Use soft fill or none, at most one thin border, plain text. Finish every state.

| Component | Contract |
|---|---|
| Header | Left bold ~24px title, slightly tight tracking; right page actions. Secondary icon actions unboxed. |
| Search | Wide gray fill, borderless, ~8px radius/~40px height; gray left icon, named search placeholder; filter while typing. |
| Tabs | Text row, muted count; selected-only gray rounded fill, no underlines/borders/other backgrounds. Scroll sideways on small screens, never wrap. |
| Filter | White, thin light border, ~8px radius, small icon + word; active filter displays value. |
| Buttons | Only main action filled/accent. Secondary white/thin border; quiet text/bare icon. Shared row height ~36px; short verbs. |
| Badges | Pale hue fill/darker same-hue text, no border/dot/icon, ~6px radius, medium weight, short state labels. Neutral gray; blue progress, green done, amber waiting, red problem. |
| Menus | White, thin light border, soft shadow/~12px radius. Optional muted group label. ~36px text rows, no dividers or meaningless icons. Left selected check; indent others to align. Gray hover/focus. Escape closes. Anchor to trigger edge. Search long menus. |
| List rows | Normal title + quiet gray metadata/status/date/source. Space or thin separators, not individual boxes. Whole row clickable; gray hover. |
| Inputs | Visible label; consistent thin border OR gray fill, ~8px radius. Small help/error below; clear calm focus ring. |
| Dialogs/panels | Title, content, bottom-right actions with primary last. Escape + small close icon; no other corner content. |
| Toasts | Bottom corner, short line, optional Undo. No success icon/color; red errors only. |
| Empty/loading | Explain expected content + one action; layout-shaped gray skeleton rows, never blank/full-page spinner. |

Leave generous header-to-controls space; content starts directly below controls.

## Dashboards and internal tools

- Start with 3–5 essential metrics: small gray label, large value, small change below; no icons, colored boxes or individual cards.
- Chart by question: time=line, comparison=bar, whole with 2–5 parts=stacked bar. Avoid pies, 3D and many-slice donuts.
- Quiet charts: faint grid, no border/shadow, one color per series (second only for second series), labeled axes, hover values.
- Tables on page, no outer box; thin row lines, slightly bold/gray headers, right-aligned tabular numbers, status badges.
- Boards: column per stage, name/count above plain rows; stage color only in badges, never full columns.
- One top-right date range/filter row controls ALL numbers/charts. Navigation/layout stays consistent and marks current page.
- Real or clearly labeled sample data only. No source: explain missing data and offer connection/first-item action.

## Behavior and code

One main/filled action per screen. Design hover, pressed, focus, disabled, loading, empty and error states. Errors explain cause/recovery beside failure. Reserve image/number/skeleton space; hover never changes size/weight.

At 375px: no page-level horizontal scroll, stacked columns, ≥44px touch targets. Motion only explains change, normally <300ms, never on keyboard shortcuts; load motion reference for exceptions.

One styling system; token colors/sizes/radii, no raw hex or one-off component pixels. Reuse installed components. Repeated classes become component/variant. Delete dead code, unused props and restating comments. Real `<button>`, `<a>`, `<label>` semantics.

## Reject generic AI styling

Remove gradients/glows/gradient text; centered hero + three icon cards; identical shadowed boxes; colored icon circles/squares; emoji icons; tiny uppercase eyebrows; non-step 01/02 numbering; differently colored/italic headline words; ubiquitous arrows/middle dots; logo/tagline/promo/footer sidebar; context/about/credits clutter; image hero + slide counter; controls separated from tabs; fake screenshots/stats/logos or "Acme"/"John Doe"; "seamless/unlock/elevate/supercharge" copy; universal fade-ins, hover lifts or loops.

## Finish

Open the running App with `agent-browser`; screenshot 375px and 1280px, light and dark. Compare requested style/defaults, component rules, relevant dashboard rules and rejection list. One fix pass, then confirmation screenshots; further polish needs user request.

Single-page artifacts use `kortix-artifacts` "Check once" instead: desktop/phone look, one fix pass.
