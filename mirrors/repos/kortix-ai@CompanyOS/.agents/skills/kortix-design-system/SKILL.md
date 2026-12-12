---
name: kortix-design-system
description: "Use when building, editing or reviewing any visual surface in apps/web or @kortix/ui: a page, list, settings screen, form, modal, confirm dialog, sheet, split sheet, popover, hover card, tooltip, dropdown menu, select, command picker, tabs, search field, alert, callout, toast, badge, empty or loading state. Gives the component to compose, its size and variant, a clutter budget and a delete pass so the screen is clean and not crowded. Also use when a screen looks crowded, boxed or generic. Values come from kortix-brand."
---

# Kortix Design System

This file decides **which component to compose** for a surface in `apps/web` or
`packages/ui`. It is the entry point. The detail lives in `references/`. Read a
reference file only when your step names it.

## Precedence

One rule decides every conflict:

| Question | Owner |
| --- | --- |
| A value: color, spacing, type, radius, shadow, duration, copy, whether to animate | [`kortix-brand`](../kortix-brand/SKILL.md) (`references/visual/*.md`, `visual-system.json`) |
| Which component, layout shell or structure | This skill |
| Polish detail (concentric radius, optical alignment, hit areas) | [`make-interfaces-feel-better`](../../../apps/web/.agents/skills/make-interfaces-feel-better/SKILL.md), under the brand's motion ceiling |
| A control size, radius or variant named by memory (`mem rules`), chat or another branch | The primitives on the branch you are on. Run `node .agents/skills/kortix-design-system/scripts/controls.mjs`. Memory's 24/28/32/40px ladder and "`lg` = 32px default" belong to the unmerged `design-system-v2` branch and do not exist on `dev`. Its radius ladder (D56) does: `rounded-lg` (8px) controls are current. |
| The shipped code disagrees with any file | The code wins: `apps/web/src/app/globals.css`, `packages/ui/src/styles/theme.css`, `packages/ui/src/primitives/`. Report the drift. |

## Five facts that break stock-Tailwind habits

| Fact | Consequence |
| --- | --- |
| `--spacing: 0.23rem`, not `0.25rem` | Every spacing class is 8% smaller. One step is 3.68px. A 16px mockup padding is `p-4`, never `p-[16px]`. Measured: `h-8` 29px, `h-11` 40px, `w-36` 132px, `w-72` 265px. |
| `text-xs` is 13px | It is the workhorse. There is no rung below it. About 7px per character. |
| `--radius: 0.625rem` is the `xl` step (10px) | The ladder (D56): `xs` 2, `sm` 4, `md` 6, `lg` 8, `xl` 10, `2xl` 12, `3xl` 16, `4xl` 20, `5xl` 24, `full` pill. `rounded-lg` (8px) is the default for buttons, fields, rows and in-flow panels; floating panels are `rounded-xl`; cards and dialogs `rounded-2xl`. |
| Color is semantic tokens plus the `kortix-*` accents | No raw palette, no hex, no `dark:` for color. Tokens flip with the theme. |
| In-flow surfaces are flat: a border, no shadow | A shadow means the surface floats above the page. |

## Controls: size and variant

Most ugly screens come from three control mistakes: two heights in one row, a
height forced with a class, and a random variant. The full guide, with
copy-paste recipes, is [`controls.md`](references/controls.md). The short form
(heights are fixed: a bordered button is as tall as a filled one, and every
text Button is `rounded-lg`, the radius of `Input` and `SelectTrigger`):

| Surface | Height | Write |
| --- | --- | --- |
| Every app surface: a page header row, a section header, a form, a filter bar, a field and its button, a settings row, a toolbar or title bar, an empty-state call to action, a `Modal` or sheet footer | 29px | **No size prop** on `Button`, `Input`, `SelectTrigger`; `TabsList size="sm"`; icon-only buttons `size="icon"`; `ExpandableSearch size="sm"` |
| Hover and ⋯ actions on a list row, a table row or a chip | 22px | `variant="ghost" size="icon-xs"` |
| Auth, onboarding, marketing | 33px | `Button size="lg"`, `Input size="md"`, `SelectTrigger size="md"` |

- **Button sizes:** no prop (`default`) 29px, `xs` 22px, `sm` 26px, `lg` 33px; icon-only `icon` 29px, `icon-xs` 22px, `icon-sm` 26px, `icon-lg` 33px. Write no prop for a text button and `size="icon"` for an icon-only one; take another step only when the whole row takes it. Never pin a Button with a `size-*` or `h-*` class. Typecheck rejects any other name.
- **Fields.** `Input` and `SelectTrigger` are 29px with no prop (`sm`), then `md` 33px, `lg` 37px. Input text is `text-base md:text-sm`. `TabsList` and `Toggle` default to 33px: pass `size="sm"` in a 29px row.
- **Variants:** `default` (the one primary action per surface), `outline` (secondary action, empty-state call to action, search, sort, view), `secondary` (item actions, settings-row actions), `ghost` (icon buttons, toolbars, close, row actions), `destructive` (the `ConfirmDialog` confirm only), `link` (inline). Kortix adds `brand` and `blue`. Cancel is `outline`. There are no other variants.
- **Never:** `h-*`, `py-*`, `px-*`, `size-*` or `rounded-*` on a control; a size class on an icon inside a control; `size="sm"` (write no prop); a size name from memory ("`lg` is 32px").

## Clean, not crowded

A crowded screen is made of correct parts, and too many of them. **A surface
is finished when you cannot remove anything else.** The full budget, the
delete pass and the counter-arguments are in
[`restraint.md`](references/restraint.md). The short form, per surface (a
page, one overlay, one menu):

| Count | Budget |
| --- | --- |
| Filled (`default`) buttons | 1. 0 is normal on a settings page |
| Footer buttons in a modal or a sheet | 2: Cancel and the action, together at the right |
| Close controls on an overlay | 1: the `×` the overlay draws. No Close or Done button beside it |
| Boxes | No box inside a box. An overlay holds at most one bordered group. A section is a label and space |
| Helper lines | Page: 1 subtitle. Row: 1. Field: 0 unless the label cannot say it. At most 80 characters |
| Alerts | 1, and only for a state the person must act on. Never always-on |
| Tab bars | 1 |
| Badges | Only on the rows that differ from the normal state |
| Glyphs | An icon-only button, a state, a slot every row shares, a menu row (all rows or none). Never on a title, a label or a tab of sections |
| Separators | 0 between sections. At most 2 in a menu |
| Text sizes / weights | 3 sizes; `font-medium` only |
| Fields in a modal | 6. More is a sheet or a page |

Every floating part (`ModalContent`, `SheetContent`, `PopoverContent`,
`DropdownMenuContent`, `HoverCardContent`) already draws its surface, border,
radius, shadow, padding and close button. **Add none of them again.**

```bash
node .agents/skills/kortix-design-system/scripts/clutter.mjs <changed .tsx files>
```

It counts each surface against this budget and prints `ok` or `OVER` with
line numbers.

## The ten laws (summary)

The full text, with exact classes and widths, is
[`references/product-look.md`](references/product-look.md). Read it before you lay
out a list, feed or detail page.

1. **Dense inside, calm outside.** Compact rows (`text-sm` names, `text-xs` meta, `h-11`). Large empty space between blocks. No hero title or centered column to fill a thin page.
2. **Hierarchy from ink and size.** Three inks: name (`text-foreground`), title (`text-foreground font-medium`, at most one per row), meta (`text-muted-foreground`, the default). No `font-semibold` below a detail-view title. No opacity on text.
3. **Edges are hairlines.** `border-border` rules or space. No filled group header bar, no card per row, no bordered panel around bordered inputs. More than one outline around a word is a defect.
4. **Color only means state.** Hue only on a live or attention glyph (`STATUS_TEXT` from `@kortix/ui/status`) and on `DiffStat`. A person, model, trigger or count never carries a hue. An agent's name always carries `AgentMark`.
5. **One grid per page.** One inset (`px-3`), one row height per list, one `w-5` leading slot on every row and header. A page has exactly two text edges.
6. **The name owns the row.** The name keeps at least half the row at every width. At most three fixed-width trailing columns and one inline fact. Identifiers are `font-mono text-xs text-muted-foreground`. Only list rows truncate.
7. **Say it once.** The header names the page. A row never repeats its group. Empty-state copy is one sentence of at most 60 characters.
8. **States keep the shape.** Loading draws the loaded layout in `Skeleton`. Counts and tabs stay mounted at the same width in all four states.
9. **Real data, specific copy.** Real names and times. Uppercase acronyms. An error names the cause and what still works, never a status code.
10. **Motion is feedback.** Hover is a color change (`transition-colors duration-fast`). Lists appear at once. Nothing animates on load.

## Find the file for your job

| Job | Read |
| --- | --- |
| A list page (sessions, spaces, triggers, an inbox) | [`recipes/list-rows.md`](references/recipes/list-rows.md), [`recipes/four-states.md`](references/recipes/four-states.md) |
| An activity feed | [`recipes/activity-feed.md`](references/recipes/activity-feed.md) |
| A detail page with a properties rail | [`recipes/detail-page.md`](references/recipes/detail-page.md) |
| A settings form or settings tab | [`recipes/settings-form.md`](references/recipes/settings-form.md) |
| Loading, empty, error or search-empty states | [`recipes/four-states.md`](references/recipes/four-states.md) |
| Page width, page header, list-row columns, spacing values | [`page-layout.md`](references/page-layout.md) |
| The clutter budget, the delete pass | [`restraint.md`](references/restraint.md) |
| A modal, a confirm dialog, a sheet, a split sheet: which one, the recipe, what the parts already draw | [`overlays.md`](references/overlays.md) |
| A dropdown menu, a select, a command picker, a popover, a hover card, a tooltip | [`menus-and-popovers.md`](references/menus-and-popovers.md) |
| Tabs (the four looks and their one job each), a fold (`Disclosure`), a search field | [`tabs-and-search.md`](references/tabs-and-search.md) |
| An alert, a callout, a toast, a badge, an empty, error or loading state, a card or a box, a settings row, a form field | [`feedback.md`](references/feedback.md) |
| The real props, variants, sizes and defaults of any primitive, printed from the code on this branch | `node .agents/skills/kortix-design-system/scripts/primitive.mjs <name>…` (`--list` for the names) |
| A card, panel, grouped rows, config disclosure, danger zone, `ActionBar`, side panel | [`panels.md`](references/panels.md) |
| The size and variant of a `Button`, `Input`, `SelectTrigger`, `TabsList` or search field; `ButtonGroup`; copy-paste control recipes; cursor; icons; copy buttons | [`controls.md`](references/controls.md) |
| The control height ladder, printed from the primitive code on this branch | `node .agents/skills/kortix-design-system/scripts/controls.mjs` |
| Any animation in a component, the icon-swap morph | [`component-motion.md`](references/component-motion.md), then brand `motion.md` |
| Is a primitive banned? Which component for this state? | [`banned-and-required.md`](references/banned-and-required.md) |
| An existing screen to copy, where a primitive lives, how to mock it in tests | [`reference-implementations.md`](references/reference-implementations.md) |
| Parallel slots, the info icon, the four states of an action, hover/press/focus | [`patterns.md`](references/patterns.md) |
| Job → class → token | [`token-map.md`](references/token-map.md) |
| Every primitive with its job and `/design-system` anchor | [`component-index.md`](references/component-index.md) |
| How the palette is built | [`color-scheme.md`](references/color-scheme.md) |

## Which component (short form)

Every primitive is in `packages/ui/src/primitives/<name>.tsx`. apps/web imports it as
`@kortix/ui/<name>`. The full tables are in
[`banned-and-required.md`](references/banned-and-required.md).

| Job | Use | Never |
| --- | --- | --- |
| Tooltip on an icon button | `Hint` | `Tooltip*` in feature code |
| A short task, at most 6 fields | `Modal`, width by `lg:max-w-*` | `Dialog` / `DialogContent`; `sm:max-w-*`; a Close button; a third footer button |
| Edit or inspect one item while its list stays in view | `SplitSheet` | A `Modal` over the list |
| A long editor that needs the window height | `Sheet side="right"`, one `FadedScrollArea`, a footer only while editing | A bottom Close button, a card per section, a nested scroller |
| Actions on a thing | `DropdownMenu` from a ghost `⋯`, `align` set, no width class | Three resting buttons; mixed glyph and bare rows |
| Pick from a short fixed list / a long or growing list | `Select` / `CommandPopover` | A `Select` for data that grows |
| Sections / a list filter / a view switch | `TabsList type="underline"` / `type="secondary"` / no `type` | `variant` on the list; anything on a trigger; two tab bars |
| Confirm a destructive action | `ConfirmDialog`, or the inline Cancel/confirm swap (`channels-view.tsx`) | A mutation from one click |
| Toast | `successToast`, `errorToast`, `infoToast`, … from `@kortix/ui/toast` | Raw `sonner`, `toast.success()`, `@/lib/toast` |
| Pending spinner | `Loading` (`@kortix/ui/loading`) | `CircleNotchIcon`, `SpinnerIcon`, any `animate-spin` icon |
| A list loading | `Skeleton` rows in the loaded layout | A spinner |
| Empty page, tab or folder | `EmptyState size="sm"`, one title, one sentence, at most one outline button | Any other tile or illustration |
| Empty settings list / empty small area | `SettingsEmpty` / one muted `text-sm` line | `EmptyState` (it always draws art and `p-12`) |
| Load failure | `ErrorState size="sm"` with Try again | `Alert` for a load failure |
| A state the person must act on | One conditional `Alert` with `variant`; it draws its own glyph | An always-on alert, two alerts, an icon passed in, a toast for the same event |
| Status chip | `Badge` with a `variant`, only on rows that differ | A hand-rolled `<span>` chip; `size` or `className` on it; a badge on every row |
| Count beside a label | `CountBadge` | Muted text or a `Badge` |
| Status in a row | A bare `size-4` glyph in `STATUS_TEXT` | A tinted tile in a row |
| Button size and variant | The step for the surface and the six variants (Controls, above) | `h-*`/`py-*`/`px-*` overrides, legacy variants, sizes from memory |
| Two or more buttons in a row | `ButtonGroup`, one variant, one height (`sm` + `icon`) | Loose buttons with `gap-1`, mixed steps |
| A settings row | `SettingsRowGroup` + `SettingsRow` (label left, control right) | A label stacked over a full-width field |
| Form field | `Field`, `FieldLabel`, `FieldGroup` | A raw `<label>` |
| Search field | `InputGroupSearch` + `InputGroupSearchInput size="sm"` (`xs` in a 29px row); `ExpandableSearch size="md"` in a page header | A hand-built search input; no `size` (it renders 37px) |
| Expandable config / optional fields | `Disclosure` + `Button variant="popover"` / a ghost trigger | A custom accordion, `Collapsible` |
| A group of rows | `SettingsRowGroup` (or `SETTINGS_ROW_GROUP_CLASS`), `Table` | A hand-rolled `rounded-lg border p-4` card, a box in a box, `SectionCard` |
| A section | A small heading and space | A card around it, a `Separator` above it |
| List on a page | Hairline rows (list-rows recipe) | `List` / `ListRow`, a card per row |
| Bulk selection, unsaved edits | `SelectionBar` / `ActionBar` in an `ActionBarDock` | A sticky footer, a Save button in the header |
| New capability page | `CapabilityPageShell` | `CustomizeSectionWrapper` outside `customize/sections/view/` |
| Overlay layer | `@kortix/ui/lib/z-stack` | A raw `z-[n]` |
| Any Radix, `cmdk`, `vaul`, direct `@base-ui/react` import | The `@kortix/ui` primitive | — |

When you edit a file that already uses a banned primitive, migrate it. Do not add more uses.

## Workflow

Do the steps in order. Each step ends with a check. Do not start the next step
until the check passes.

1. **Name the page type and the job.** Find its row in "Find the file for your job".
   Check: you can name one recipe or reference file, or you have a reason none fits (see "Failures and fixes").
2. **Open the rendered truth.** Run `curl -s -o /dev/null -w '%{http_code}\n' http://localhost:3000/design-system` (use the worktree's web port), then open the page and the anchor for your component (`#components`, `#states`, `#interaction`, `#patterns`, `#anti-patterns`).
   Check: the status is `200`, and you have seen the component you will use rendered.
3. **Read the recipe and the closest reference implementation.** Copy their structure, classes and primitives. Never copy their example data or copy.
   Check: every container, row and state in your plan maps to a named primitive or recipe line.
4. **Pick every control's size and variant.** Run `node .agents/skills/kortix-design-system/scripts/controls.mjs`. For each row of controls, name its height from "Controls" above, then read each control's prop from the ladder in [`controls.md`](references/controls.md).
   Check: each row has one height; each `Button` variant is in the list; no control carries a height, padding or radius class; no icon inside a control carries a size class.
5. **Read the guide and the real props of every component you will use.** Open the family file from "Find the file" (overlays, menus and popovers, tabs and search, feedback). Run `node .agents/skills/kortix-design-system/scripts/primitive.mjs <names>` for the props.
   Check: every prop and variant you plan to write is in the script's output, and you can say what each part already draws.
6. **Build.** Values from the brand allowlists, components from this skill. Start from the shape in [`restraint.md`](references/restraint.md): name, then the thing, then at most one action. Motion last: count how often a user sees it. Constant use gets none.
7. **Delete.** Do the ten-question delete pass in [`restraint.md`](references/restraint.md), then run `node .agents/skills/kortix-design-system/scripts/clutter.mjs <changed .tsx files>`.
   Check: every surface prints `ok`, or each `OVER` is named with its reason in the handoff.
8. **Run the audit on your paths.** `bash .agents/skills/kortix-brand/scripts/audit.sh <changed paths>`.
   Check: the last line is `✓ clean`, or each remaining hit is justified in the PR body.
9. **Typecheck.** `pnpm --filter Kortix-Computer-Frontend typecheck` for apps/web.
   Check: no new error in the files you touched, compared with `origin/dev`.
10. **Run the self-check below** in the browser at 1440px and 720px, light and dark.
   Check: every item passes.
11. **A new primitive?** Tokens only, a small API, and add it to `/design-system`.
   Check: it renders on `/design-system` with one `Spec` and one `SpecRow` per variant.

## Self-check (measure, do not eyeball)

`audit.sh` checks banned imports, control resizing, legacy Button variants, restyled floating panels, dead overlay widths, raw `z-[n]`, colors,
spacing, radius, durations and easing. `clutter.mjs` counts the budget. Check
the rest by hand:

1. Group headers, day headers and row names start on the same x. The leading glyph and the caret share one `w-5` slot.
2. No name and no rail prose truncates at 1440px. At 720px, names keep at least half the row and every fact in the facts line is readable whole. Only two text edges: the inset (11px) and the list edge (about 40px).
3. Count the hues. Each maps to a live or attention state. A hue on a person, avatar fill, model, event type or decoration is a defect.
4. Count the outlines around any one word. More than one is a defect.
5. Count title-ink elements per row: more than one is a defect. Count the bright names: more than the live, attention and selected rows is a defect.
6. Loading, empty and error keep the tab bar, header and counts in place at the same width. Compare the x of every tab label across the four state screenshots. Every skeleton bar is `py-0`, sits in its column, and the title bars have three different widths.
7. No `mx-auto max-w-2xl`, `py-10` or `lg:py-20` on a list or detail page.
8. Every full-row link goes somewhere real.
9. None of your copy or data came from a skill file's examples.
10. Read every rail value at 1440px and every fact at 720px with the real data. A clipped value, an empty count slot or a disabled header action that cannot apply is a defect.
11. Every glyph on every tab maps to one meaning. Every acronym is uppercase. Every group is sorted by its time column.
12. A feed row and its list row show the same state for the same moment. At 720px, no row truncates its name while its inline fact still shows.
13. Replay each interaction ten times. If you still notice the animation, it is too much.
14. In DevTools, read the `offsetHeight` of every control in each row. One row, one step: 33 (a page header, a field row, a settings row) or 29 (a row with `TabsList size="sm"`, a toolbar, a list-row action). A bordered button reads the same as a filled one.
15. Every `Button` variant is `default`, `outline`, `secondary`, `ghost`, `destructive`, `link`, `brand` or `blue`, and each surface has at most one `default`.
16. On each overlay: one `×` and no other close control; at most two footer buttons, together at the right; no heading that repeats the title; no box inside the one group; no `shadow-*`, `border-*`, `rounded-*` or `bg-*` on a floating `*Content`.
17. On each menu: every row has a glyph or none has; at most two separators; no width class from `w-40` to `w-56`; `align` is set.
18. Read every helper line aloud after its label. One that repeats the label is deleted. None is over 80 characters.
19. Count the alerts, the badges and the filled buttons on the surface at rest. More than one alert, a badge on every row, or two filled buttons is a defect.
20. Read your whole diff, because `audit.sh` sees only a literal `className="…"` on the tag's own line (not multi-line JSX, not `cn(…)`): no size class on an icon inside a control, and no `h-*`, `py-*`, `px-*` or `rounded-*` on a `Button`, `Input` or `SelectTrigger`.

## Failures and fixes

| Failure | Fix |
| --- | --- |
| `audit.sh` flags a value | Map the job through [`token-map.md`](references/token-map.md) and use that class. If no class fits, the value is wrong, not the allowlist. |
| `audit.sh` flags a line that names a banned token on purpose (a data row, the `/design-system` page) | Add `audit:allow <reason>` on that line. |
| `/design-system` takes 30–60 s or times out on first load | Next.js compiles the route on first hit. `curl` it once, wait, then open it. |
| No web stack is running | Read the `/design-system` source in `apps/web/src/app/[locale]/(public)/(marketing)/design-system/` (`spec.tsx`, `states-section.tsx`). Say in the handoff that the page was not seen rendered. |
| No recipe fits the page | Take the nearest recipe, keep `ProjectPageHeader` and the full-width frame, and say which rules you could not apply. Ask before you invent a new layout. |
| A reference file and the shipped code disagree | Follow the code, finish the task, and report the file and line that drifted. |
| A reference file and `kortix-brand` disagree on a value | `kortix-brand` wins. Report the drift. |
| A rule is marked OPEN in `kortix-brand` | Follow the current code and name the OPEN rule in the handoff. Do not pick a side. |
| The component you need is missing from `@kortix/ui` | Add it in `packages/ui/src/primitives/`, tokens only, and add it to `/design-system`. Never build it locally in apps/web. |
| Memory (`mem rules`) or chat says 32px steps or "`lg` is the default" size | Those rules describe the unmerged `design-system-v2` size ladder. Run `controls.mjs` and follow its output. If it exits `2`, your branch has a different ladder: read its primitives by hand. Name the conflict in the handoff. |
| Typecheck rejects a `size` on a `Button` | Button sizes: no prop 29px, `xs`, `sm`, `lg`; icon-only `icon`, `icon-xs`, `icon-sm`, `icon-lg`. |
| An icon button stands shorter than the controls beside it | Do not add `size-*`. Check that its row holds a 29px control as its parent or grandparent; the rule in `styles/components.css` grows it. |
| `/design-system` or a JSDoc example shows a legacy variant, a sized icon or `h-8` on an `Input` | Those examples predate the ladder. Follow [`controls.md`](references/controls.md). |
| `clutter.mjs` prints `OVER` | Read the listed lines. Cut, or fold the extra actions into one `⋯` menu. Two branches of one `if` can count twice: say so in the handoff. |
| `clutter.mjs` exits `2` | It could not read the file. Check the path and that the file is `.tsx`. |
| `primitive.mjs` prints no defaults for a part | The default is set in the function body. Read the primitive file; the guide for its family names the known ones. |
| A shipped screen does the thing a guide forbids (a `sm:justify-between` modal footer, a bottom Close, a boxed section) | The guide is newer than that screen. Follow the guide and do not copy the screen. |
| The surface "looks empty" after the delete pass | Empty is the look. Do not add a hero, tiles, icons or a centered column. |
| Typecheck shows `TS2786` | That is a duplicate `@types/react`. Investigate it. Do not ignore it. |

## Where the old sections went

The skill used to be one 1,755-line file. Code comments cite its section names.
Each section moved under the same heading. `controls.md` and
`recipes/settings-form.md` were then rewritten from the primitive code:

| Old section | Now in |
| --- | --- |
| The product look, Measure in real pixels, The ten laws, Page width, Leading glyphs | [`product-look.md`](references/product-look.md) |
| Recipe: list rows / activity feed / detail page / settings form / four states | [`recipes/`](references/recipes/) |
| Loading pattern, Search + loading + empty flow | [`recipes/four-states.md`](references/recipes/four-states.md) |
| Philosophy, Strictly avoid, Required primitives, Which component for which state, Dos & Don'ts | [`banned-and-required.md`](references/banned-and-required.md) |
| Where components live, Reference implementations | [`reference-implementations.md`](references/reference-implementations.md) |
| Layout & responsiveness, Page header, List page rows, Spacing cheat sheet | [`page-layout.md`](references/page-layout.md) |
| Card & panel patterns (Card, Settings panel, Composition, Grouped rows, Entity row, Config entity disclosure, Dropdown item, Danger zone), Floating action bar, Status pattern, Modal pattern, Tabs pattern, Side panels | [`panels.md`](references/panels.md) |
| Button conventions, Control sizes, Button groups, Cursor affordance, Icons, Copy and completion icons | [`controls.md`](references/controls.md) |
| Motion in components | [`component-motion.md`](references/component-motion.md) |
| Spec grammar | [`patterns.md`](references/patterns.md) (it was a copy) |
| Tokens | "Five facts" above, and `kortix-brand` |
