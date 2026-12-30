# Controls: size, variant, recipes, cursor and icons

Part of [`kortix-design-system`](../SKILL.md). Read it before you write a `Button`, `Input`, `SelectTrigger`, `TabsList`, `Toggle`, search field or `ButtonGroup`.

**The source of truth is the primitive code on your branch**, not this file and not memory. Print it:

```bash
node .agents/skills/kortix-design-system/scripts/controls.mjs
```

The script reads `packages/ui/src/primitives/button.tsx`, `input.tsx`, `trigger-variants.ts`, `tabs.tsx`, `toggle.tsx` and `input-group.tsx`, and prints the height ladder below. When its output, this file and a memory rule disagree, the script wins. Exit `2` means the primitives on your branch use a different ladder: read them by hand, and do not use the tables in this file.

**Memory describes another branch.** `mem rules` returns the control ladder of the `design-system-v2` branch, which is not merged: 24/28/32/40px steps, "every control defaults to `lg` (32px)", an ESLint rule for group sizes. On `dev` none of it exists: Button `sm` is the 29px default, and `size="lg"` renders 37px, not 32px. Follow the primitives of the branch you are on. On `design-system-v2` the script exits `2` and that branch's own primitives and decisions apply.

## Choose a control in three steps

1. Find the surface in **Which step where**. It gives one height.
2. Read across that row of the **ladder** for each control's prop name. Never match names across controls.
3. Find the role in **Button variants**.

Then write no `className` that changes height, padding, radius or font size. A width (`w-48`) is allowed.

## Control sizes: one height ladder

Every height is a whole number of spacing units (`--spacing`, 3.68px). A Button has a fixed height (`h-8` for no prop, `size-8` for `icon`), so a bordered variant is the same height as a filled one. A Button is `rounded-xl` (10px); `xs`/`sm` and `icon-xs`/`icon-sm` take a smaller corner. Focus rings are Kortix prod's: a Button draws a 0.6px `ring-kortix-base` ring; Input, InputGroup and InputOTP draw a `ring` border plus a 3px `ring/15` halo.

| Height | Button text | Button icon | Input | SelectTrigger | TabsList (horizontal) | Toggle |
| --- | --- | --- | --- | --- | --- | --- |
| 22px | `xs` | `icon-xs` | none | none | `xs` | none |
| 26px | `sm` | `icon-sm` | none | none | none | none |
| **29px** | **no prop** | **`icon`** | **no prop** (`sm`) | **no prop** (`sm`) | `sm` | `sm` |
| 33px | `lg` | `icon-lg` | `md` | `md` | **no prop** | **no prop** |
| 37px | none | none | `lg` | `lg` | `md`, `lg` | `lg` |
| 40px | none | none | `xl` | `xl` | none | none |
| 44px | none | none | `2xl` | none | none | none |

With no size prop, `Button`, `Input` and `SelectTrigger` are all 29px. The field sizes keep their own names (`sm` 29px, `md` 33px, `lg` 37px): a 33px row is `Button size="lg"` beside `Input size="md"`. `TabsList` and `Toggle` keep a 33px default.

- **Button sizes:** no prop (`default`) 29px, `xs` 22px, `sm` 26px, `lg` 33px; icon-only `icon` 29px, `icon-xs` 22px, `icon-sm` 26px, `icon-lg` 33px. Write no prop for a text button and `size="icon"` for an icon-only one; take another step only when the whole row takes it. Never pin a Button with a `size-*` or `h-*` class. Typecheck rejects any other name.
- **No size prop is 29px** on `Button`, `Input`, `SelectTrigger`, `InputGroup` and `InputGroupSearchInput`. `TabsList` and `Toggle` with no size prop are 33px: pass `size="sm"` in an app row.
- **Field variants.** `Input` has one look: its `variant` prop is deprecated and ignored, so never pass it. `SelectTrigger` defaults to `secondary`, the field look (`outline` is the same look); write no variant in a form. `variant="transparent"` is only for a borderless select in a toolbar.
- **A button inside a field** is an `InputGroupButton`: `xs` or `icon-xs` (22px, the default), `sm` or `icon-sm` (29px). Its corners are `rounded-md` (6px), concentric inside the field's `rounded-lg` (8px).
- **Fields share one inset.** A bare `Input`, `Textarea` and `SelectTrigger` pad `px-3`, so their text starts on one x. A search field indents its text past the glyph (`pl-9`); an `InputGroup` with an add-on insets by its parts.
- **Menus.** Rows are `px-2`, `gap-2`, with a `size-4` icon slot; the panel is `p-1`. The recipe is `packages/ui/src/primitives/menu-recipe.ts`: never restyle a row.

### Which step where

One row of controls has one height. Find the surface, then write exactly these props.

| Surface | Height | Write |
| --- | --- | --- |
| Every app row: a page header (the title and its actions); a section header; a form; a row with a field (`Input`, `SelectTrigger`, search); a field and its submit button; a filter bar; a settings row; an empty-state call to action; an alert action; a `Modal` or sheet footer; a toolbar or title bar (file viewer, browser chrome, code block, editor bar, side panel header, sidebar rail) | 29px | **no size prop** on `Button`, `Input`, `SelectTrigger` and a `Button` that opens a menu or a popover; `size="icon"` for an icon-only button (it grows to 29px in the row); `ExpandableSearch size="sm"`; `SortMenu`; `TabsList size="sm"`; `Toggle size="sm"` |
| Hover and ⋯ actions on a list row, a table row or a chip | 22px | `variant="ghost" size="icon-xs"` |
| Segmented filter tabs alone in their row inside a panel | 22px | `TabsList size="xs"`. No Button is 22px: a row that also holds a button is a 29px row. |
| Auth, onboarding and marketing pages | 37px | `Button size="lg"`, `Input size="md"`, `SelectTrigger size="md"` |

**A text Button takes no size prop** unless its row is a 29px row above, or an auth or marketing page. An inline `variant="link"` button inside a sentence takes no size prop either.

## Button variants

Button has six variants plus Kortix's `brand` and `blue`. There are no others: the legacy names (`outline-ghost`, `popover`, `danger`, `muted`, …) were removed.

| Variant | Role | Examples |
| --- | --- | --- |
| `default` (no prop) | The one primary action of a surface. One per surface. | New goal, Create, Save in a form, Send |
| `outline` | A secondary labelled action; the empty-state call to action; search, sort and view controls in a header; Retry | Import, Retry, Sort, View |
| `secondary` | An item action in a child page header; a section's add action; the action in a settings row; a header `ButtonGroup` | Pause goal, Share, Add key, Save beside a field, Keep my account |
| `ghost` | Icon buttons, toolbars, close `X`, row hover actions, sidebar `+`, a docs link | ⋯, Copy, Download, Close |
| `destructive` | The confirm button of a destructive `ConfirmDialog`, through `confirmVariant="destructive"`. Nowhere else. | Delete, Revoke |
| `link` | An inline text link inside a sentence | Learn more |
| `brand` | The Kortix-blue call to action on marketing and onboarding surfaces. | Get started |
| `blue` | A solid Kortix-blue action. | Upgrade |

Cancel in a modal or dialog footer is `outline`.

**A destructive opener is not red-filled.** The button that opens a delete confirmation is `variant="ghost" className="text-destructive hover:bg-destructive/10 hover:text-destructive"`. The weight belongs to the confirmation, not to the opener. This is the only color class a Button takes.

**Legacy variants. Do not write them in new code.** Leave existing call sites alone unless you rewrite that surface: `brand`, `blue`, `blue-ghost`, `blue-secondary`, `danger`, `secondary-outline`, `sidebar`, `background`, `input`, `accent`, `muted`, `foreground`, `outline-foreground`, `inverse`, `invert-outline-foreground`, `transparent`, `text`, `ghost-input`, `ghost-sidebar`, `outline-sidebar`, `success`, `error`, `info`, `warning`. The `/design-system` page still shows some of them: do not copy its Button spec.

## Button conventions

The recipes below are the shipped shapes. Copy them; change only labels, handlers and icons.

**Page header actions, 29px.** Search, sort, view, then the primary action, 8px apart (see `page-layout.md`, Page header).

```tsx
<div className="flex items-center gap-2">
  <ExpandableSearch size="sm" buttonVariant="outline" label="Search goals" value={query} onValueChange={setQuery} />
  <SortMenu value={sort} onValueChange={setSort} options={SORT_OPTIONS} label={`Sort: ${sortLabel}`} />
  <Button>
    <PlusIcon />
    New goal
  </Button>
</div>
```

`SortMenu` and the collapsed `ExpandableSearch` are `icon` buttons: beside the 29px New button they grow to 29px. Write no size class on them.

**Child page header item actions, 29px.** `<Button variant="secondary">Share</Button>`, and `size="icon"` for an icon button.

**Section header action, 29px.** `<SettingsSubsectionHeader title="API keys" action={<Button variant="secondary"><PlusIcon />Add key</Button>} />`

**Filter bar, 29px.** `TabsList size="sm"` and a search with no size. From `apps/web/src/features/workspace/goals/goals-page.tsx`:

```tsx
<div className="flex flex-wrap items-center justify-between gap-2">
  <Tabs value={tab} onValueChange={setTab}>
    <TabsList size="sm" aria-label="Filter">…</TabsList>
  </Tabs>
  <InputGroupSearch className="min-w-0 flex-1 sm:w-64 sm:flex-none">
    <InputGroupSearchIcon>
      <MagnifyingGlassIcon />
    </InputGroupSearchIcon>
    <InputGroupSearchInput placeholder="Search" aria-label="Search" value={query} onChange={(e) => setQuery(e.target.value)} />
    {query ? <InputGroupSearchClear aria-label="Clear" onClick={() => setQuery('')} /> : null}
  </InputGroupSearch>
</div>
```

**A field and its button, 29px.** No size on either. An icon-only button beside the field is `size="icon"` and grows to the field's 29px.

```tsx
<form onSubmit={save} className="flex items-center gap-2">
  <Input className="w-64" value={name} onChange={(e) => setName(e.target.value)} />
  <Button type="submit">Save</Button>
</form>
```

**Settings rows.** The full recipe is [`recipes/settings-form.md`](recipes/settings-form.md). Every row is 29px: a row with a field or a select (no size props, width `w-48`) and a row with only a button (no size prop).

**Toolbar icon group, 29px.**

```tsx
<ButtonGroup>
  <Hint label="Download">
    <Button variant="ghost" size="icon" aria-label="Download">
      <DownloadSimpleIcon />
    </Button>
  </Hint>
  <Hint label="Close">
    <Button variant="ghost" size="icon" aria-label="Close">
      <XIcon />
    </Button>
  </Hint>
</ButtonGroup>
```

**Row hover action, 22px.** `<Button variant="ghost" size="icon-xs" aria-label="More actions"><DotsThreeIcon /></Button>`. Reveal it as [`recipes/list-rows.md`](recipes/list-rows.md) says.

**Modal footer, 29px.** No size prop, the step of the fields in the modal body (`channels-view.tsx`). Not a `ButtonGroup`.

```tsx
<ModalFooter>
  <Button type="button" variant="outline" onClick={() => setOpen(false)}>
    Cancel
  </Button>
  <Button type="submit" disabled={pending}>
    {pending ? <Loading /> : null}
    Create
  </Button>
</ModalFooter>
```

A destructive confirmation is `ConfirmDialog` with `confirmVariant="destructive"`. It and `AlertDialog` size their own buttons (the default size, 29px, as in a `Modal` footer): never rebuild them in a `Modal`.

**Empty-state call to action, 29px.** `<Button variant="outline"><PlusIcon />New goal</Button>`, only when the page header does not already show that action ([`recipes/four-states.md`](recipes/four-states.md)).

**Pending state.** `<Loading />` from `@kortix/ui/loading` before the label, with no size class. Never `CircleNotchIcon` or `animate-spin`.

**Icon-only buttons** take an `aria-label` and a `Hint` (`@kortix/ui/hint`, prop `label`).

### Never

- `h-*`, `py-*`, `px-*`, `size-*`, `rounded-*` or a `text-{size}` class on a control. Pick a step on the ladder. The one exception is the full-width `Disclosure` trigger (`w-full justify-start rounded-none`), because it is a row, not a control.
- A size class on an icon inside a `Button`, `InputGroupButton` or `InputGroupSearchIcon`. The control sizes its icon for its step; let it. Write `<PlusIcon />`, not `<PlusIcon className="size-4" />`.
- Two heights in one row: `Button size="lg"` (33px) beside an `Input` with no size (29px), or a `size-*` class that pins a Button.
- `size="sm"` on a Button, an Input or a SelectTrigger. It is the default: write no prop.
- A size, radius or variant name from memory or from another branch: "`lg` is 32px", or any radius class on a control: every control is `rounded-lg` (8px) already.
- A Button size that is not one of the four, or a legacy variant.
- The `SettingsRow` JSDoc example `Input className="h-8 w-56"`. Write `className="w-48"` with no height.

## Button groups — the default for buttons in a row

**Two or more buttons side by side that serve one surface are a `ButtonGroup`** (`@kortix/ui/button-group`). A toolbar cluster, a back/forward pair and a viewer's close cluster are all groups. **Exception:** a project page header's actions are separate buttons 8px apart (see `page-layout.md`, Page header, rule 6). Do not line buttons up with `flex gap-1` and hand-tuned `ml-*`: the group owns the spacing (`gap-px`) and joins the corners of neighbours, so a row of controls reads as one object instead of loose icons.

| Rule | Why |
| --- | --- |
| One variant for every member: all `ghost`, all `secondary` or all `outline`. | Mixed weights break the group into a primary plus strays. A real primary action stands outside the group. |
| One height for every member: text Buttons with no size and `icon` Buttons. The `icon` members grow to 29px beside a 29px member. | A fixed-size member in an `items-stretch` group sits at the top of a taller row. |
| The close `X` joins the group of the actions beside it. | It is part of the toolbar, not a separate control. |
| Every member is a direct child: `Hint` (it renders `asChild`) wrapping a `Button` is fine, and so are `asChild` links. | The corner rounding targets direct children (`[&>*]`). A `<span>` or a `PopoverAnchor` wrapper between the group and the `Button` takes the rounding instead. |
| No dividers, `gap-*`, `ml-*` or `mx-*` inside a group. | The group sets the rhythm; one override drifts every row. |
| One group per job. Navigation (back/forward) and page actions (open, full screen, close) are two groups, with the address bar or title between them. | A group says "these act on the same thing". |
| A hidden member (`{cond && …}`) is fine; a group of one is not: render the lone `Button` bare. | A group of one adds nothing. |

**Not a group:** a modal or form footer (Cancel + Confirm stay a spaced pair, so the destructive or primary choice is not glued to Cancel), and a button beside a text input that is not part of it. Icon buttons inside an address or path pill are a group too: the pill holds the group at its trailing edge.

Reference implementations:

| File | Group |
| --- | --- |
| `app/[locale]/(public)/share/session/[token]/page.tsx` | Header actions, all `secondary`: open app, full screen, download or copy link, Open in Kortix |
| `packages/ui/src/browser/sandbox-browser-chrome.tsx` | Back / forward, `ghost`; Reload and the pill's trailing actions inside the address pill |
| `packages/ui/src/files/viewer/viewer-actions.tsx` (`ViewerPathPill`) | Refresh, copy, copy link inside the path pill, `ghost` |
| `packages/ui/src/session/panel/easy/app-preview.tsx` | Open in new tab, full screen, close, `ghost` |
| `packages/ui/src/files/viewer/file-viewer.tsx`, `file-preview.tsx` | Save as PDF or Present, Download, full screen, close, `ghost` |
| `packages/ui/src/changes/change-list.tsx` | Unified / split diff toggle, `outline` |

## Cursor affordance

**Every clickable element shows `cursor: pointer`.** Disabled elements keep
`cursor: default`. Do not add `cursor-default` to an interactive element.

- A clickable element is a `<button>`, a `<Link>`, or has a `role`. Never put
  `onClick` on a bare `div`.
- The base rule in `apps/web/src/app/globals.css` gives the pointer to buttons,
  links, `label[for]`, native checkbox/radio/file inputs, selects, summaries,
  and the `button` / `checkbox` / `link` / `menuitem` / `menuitemcheckbox` /
  `menuitemradio` / `option` / `radio` / `switch` / `tab` / `treeitem` roles.
  It excludes `:disabled`, `aria-disabled`, and `data-disabled`.
- A utility class beats `@layer base`, so a stray `cursor-default` silently
  removes the pointer. `tests/unit/cursor-affordance.test.ts` fails on a
  `cursor-default` in `packages/ui/src/primitives` without an inline reason.

## Icons — Phosphor, plus the house glyph set

**The only icon library in apps/web is `@phosphor-icons/react`.** `lucide-react`,
`react-icons`, `@mynaui/icons-react`, and `@icons-pack/react-simple-icons` are
removed and blocked by ESLint (`no-restricted-imports`).

- **House glyphs (D4i).** `packages/ui/src/internal/icons` (the glyphs the package renders) and `apps/web/src/features/icon/icons` (the ones only apps/web renders) hold the glyphs Phosphor lacks and the third-party marks. A house glyph uses `currentColor` and takes its size from `className`. When you add one, replace every Phosphor equivalent in the same change.
- Always import the `*Icon`-suffixed exports: `PlusIcon`, `MagnifyingGlassIcon`,
  `CaretRightIcon` — never the deprecated bare names (`Plus`).
- **Never pass a `weight` prop.** One constant governs the whole app:
  `DEFAULT_ICON_WEIGHT` in `packages/ui/src/lib/icon-config.ts` (currently `bold`).
  Change it, save, and every icon flips; commit it and production renders the
  same. There is no runtime toggle and **no dev/prod branching** — the constant
  is the single source of truth in every environment. Compare all six weights
  at /design-system → Icons.
- **Two delivery paths, same constant, both propless:**
  - _Client components_ → `IconProvider` (root layout) feeds it to Phosphor's
    `IconContext`. Import from `@phosphor-icons/react`.
  - _Server components (RSC)_ → React context does not exist in RSC, so import
    from **`@/lib/icons/ssr`**, where the weight is pre-bound. Importing
    `@phosphor-icons/react/dist/ssr` directly is ESLint-blocked (it silently
    defaults to `regular`); importing the main entry in a server component
    crashes the build (`createContext` at module scope). Adding an icon to a
    server component? Add its two lines to `src/lib/icons/ssr.tsx`.
- **Exception — solid intent:** status tiles, destructive
  trash, and logo glyphs pass an explicit `weight="fill"` so they stay solid
  regardless of the global weight. Completion checks use `SolidCheckIcon`, not a Phosphor weight variant.
- Semantic layer: `packages/ui/src/primitives/kortix-icons.ts` (`IconAdd`, `IconDelete`,
  …) re-exports Phosphor icons; prefer it where already adopted. It re-exports
  the client entry, so it is client-graph only.
- **Sizing.** Inside a control, the control sizes the icon: write no size
  class (see Never). Outside a control, size it with Tailwind (`size-4`,
  `size-3.5` beside `text-xs`); the provider's `size: 24` default only covers
  class-less icons outside a control.
- Background on the RSC rule above: the main entry calls `createContext` at
  module scope with no `'use client'` directive, so a server-only module graph
  reaching it crashes the build with
  `TypeError: (0, d.createContext) is not a function`. Phosphor's own SSR entry
  fixes the crash but hardcodes `weight="regular"`, which would quietly ignore
  `DEFAULT_ICON_WEIGHT` — that is why `@/lib/icons/ssr` exists and why the raw
  entry is ESLint-blocked outside it.

**apps/mobile uses Phosphor too** (`phosphor-react-native`, the community React
Native port with the same 1,512 glyphs and names). Its rules differ from web in
two places, both caused by Metro:

- Import icons only from `@/lib/icons`. That registry is the only file that
  imports the package, one icon file at a time: Metro tree shaking is off, so
  the package barrel would ship every icon in all six weights.
- The registry binds `DEFAULT_ICON_WEIGHT` (`apps/mobile/lib/icons/icon-config.ts`,
  `bold`) onto each icon, because `IconContext` is exported only from that
  barrel. `weight="fill"` is still the only weight prop.
- `apps/mobile/lib/icons/icon-imports.test.ts` fails on a retired icon library,
  a direct package import, an unused registry entry, a non-`fill` weight, or a
  spinner glyph.

## Copy and completion icons

- Every copy action uses `CopyButton` from `@kortix/ui/markdown/copy-button`: text, links, code, tokens, and IDs.
- It uses `Copy` from `@kortix/ui/icons` (`packages/ui/src/icons/copy.tsx`) and swaps in `SolidCheckIcon` from `@kortix/ui/internal/icons/solid-check-icon` after clipboard success. Keep one fixed icon box. Reduced motion swaps immediately.
- Within `packages/ui`, custom copy controls reuse `AnimatedCopyIcon` with those same two icons. Hosts compose `CopyButton`. Preserve clipboard error handling and an accessible label. Never use Phosphor CopyIcon or a local copy timer. Every download action uses `DownloadIcon` from `@kortix/ui/icons`, never a Phosphor one.
- Completion and success use `SolidCheckIcon`. Never use a square filled CheckIcon as a completion symbol. A checkbox is for an editable selection only.
- Avoid crowded cards. Use one heading, short facts, and one primary action. Put secondary explanation in an info hover card. Keep space between header, body, and actions. Do not stack a description under every fact.

Timestamp details use `Hint` from `@kortix/ui/hint`, never `HoverCard`. `InlineMetaTime` follows this rule. Reserve hover cards for richer previews such as related-item lists.
