# Page layout

Part of [`kortix-design-system`](../SKILL.md). Moved verbatim from the old single-file skill; section names are unchanged so existing citations still resolve.

## Layout & responsiveness

**This shell is for settings and customize forms only.** A list page or a
detail page uses `ProjectPageHeader` and the full-width frame in "Page width:
by page type" above, never this centered column.

**Always wrap a settings or customize section in the shell its tree already uses** — `CapabilityPageShell`
for a capability page, `CustomizeSectionWrapper` under `packages/ui/src/customize/sections/view/`.
Do not hand-roll the outer shell.

Canonical pattern for a settings section (from `section-wrapper.tsx`):

```tsx
<div className="flex h-full min-h-0 flex-col">
  <div className="min-h-0 flex-1 overflow-y-auto">
    <div className="mx-auto w-full max-w-2xl space-y-5 px-4 py-10 pb-20 lg:py-20">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-foreground text-xl font-medium">{title}</h2>
          <span className="flex items-center gap-1">
            <p className="text-muted-foreground text-sm text-balance">
              {description}
            </p>
            {/* optional docs link: Button asChild variant="ghost" */}
          </span>
        </div>
        {action ? <div className="mt-2 shrink-0 sm:mt-0">{action}</div> : null}
      </header>
      {children}
    </div>
  </div>
</div>
```

Rules:

- **Header:** title + description left; primary action right. Stacks on mobile (`flex-col sm:flex-row`). Content always **below** the header.
- **Container:** `mx-auto w-full max-w-2xl`.
- **Section padding:** `py-10 pb-20 lg:py-20`; `space-y-5` between header and body.
- **Major blocks inside body:** `space-y-4` (search + list), `space-y-6` (tab panels), `space-y-8` (settings sections).
- Mobile-first: test narrow width.

### Page header: one row for every project page

Every standalone project page (Spaces, Goals, a goal, Apps, Artifacts, an
artifact, Files, Calendar, Inbox, Memory) opens with `ProjectPageHeader`
(`@kortix/ui/workspace`). A page that must draw its own row uses
`PROJECT_PAGE_HEADER_CLASS`. Never write header numbers by hand.

1. **Geometry.** 44px tall (`h-12`), 11px gutters (`px-3`), a bottom border.
   The sidebar toggle, then the title, then the actions at the trailing edge,
   8px apart (`gap-2`).
2. **Title.** The page's `<h1>`, `text-sm font-medium`, on the toggle's line.
   A child page puts its parent first as a breadcrumb: `Goals › <goal>`.
3. **Actions, in this order:** search, sort, view controls, then the primary
   action. Sort is `SortMenu` (`@kortix/ui/sort-menu`). Search depends on the
   page: a page with a filter row under the header (Goals' All / Assigned to
   me, Artifacts' scope tabs) puts a plain `InputGroupSearch` (`sm:w-64`) at
   the end of that row, never in the header. A page with no filter row
   (Spaces) puts `ExpandableSearch` (`size="md"`,
   `buttonVariant="outline"`) in the header, before sort
   ([`tabs-and-search.md`](tabs-and-search.md), Search).
4. **Sizes.** Every control in the header row is 29px. A labelled button,
   a select and a `Button` that opens a menu take no size prop. An icon
   button is `size="icon"`: the row rule grows it to 29px. An icon inside a button takes no size class: the
   Button sets `size-4`. `SortMenu` is fixed at 29px: report it, do not
   resize it.
5. **Variants.** The page's primary action ("New space", "New goal",
   "New doc") is the default variant, last, with `PlusIcon`. Item actions on
   a child page ("Pause goal", "Share", ⋯) are `secondary`. Search, sort and
   view controls are `outline`.
6. **Spacing between actions.** The header's actions are separate buttons
   8px apart, not one `ButtonGroup`. The only group in a header is a
   segmented choice of one value (Apps' grid density): `ButtonGroup` of
   `outline` `icon` buttons with `aria-pressed`; the chosen one adds
   `bg-secondary text-foreground`, the others are `text-muted-foreground`.
7. **Sort.** `SortMenu` offers the page's orders as radio rows (Last
   activity, Name, Date created). `useStoredSort(key, orders, fallback)`
   keeps the choice per page in this browser; the first render uses the
   fallback, so server HTML matches. Grouped lists keep the order inside
   each group.
8. **What shows when.** Search and sort appear only once the page has items
   to search. The primary action shows in every state, the empty state
   included, unless the empty state itself is the starter (Goals).

Reference: `packages/ui/src/workspace/session-spaces/spaces-page.tsx`,
`apps/web/src/features/workspace/goals/goals-page.tsx`,
`apps/web/src/features/apps/apps-view.tsx`.

### List page rows: one line, fixed trailing columns

A list page (Spaces) shows items as rows, not cards, when a row's facts fit
on one line.

1. **Groups.** A hairline, collapsible header per group: `h-8`,
   `border-b border-border`, `px-3`, `text-xs font-medium
   text-muted-foreground`, a leading `CaretDownIcon` (`size-3`) that turns
   `-90deg` when closed, the group's name and its count (`tabular-nums`, meta
   ink). Never a filled `bg-muted` bar. A group with no rows is not drawn.
   The full recipe is "Recipe: list rows with groups" above.
2. **Row.** `h-11`, `px-3`, `border-b border-border`, `hover:bg-hover`, the
   whole row one link. Leading: the item's bare glyph (`size-4`, no tile) in
   the `w-5` leading slot, then the name (`text-sm`, `truncate`).
3. **Trailing columns.** Fixed widths, so every row lines up: people
   (`SessionParticipantStack`, the session header's avatar stack, never
   hand-drawn faces), access (`w-24`, a `size-3.5` icon and a word), time
   (`w-28`, `text-right`, `tabular-nums`, `whitespace-nowrap`), then the ⋯
   slot (`w-8`). A column that runs out of room truncates; it never pushes
   into the next one.
4. **Row menu.** The ⋯ button is a sibling of the link, never inside it.
   `ghost`, `icon`, hidden until the row is hovered or focused
   (`opacity-0 group-hover/row:opacity-100 group-focus-within/row:opacity-100`),
   always shown on touch (`pointer-coarse:opacity-100`) and while its menu is
   open (`data-[state=open]:opacity-100`). Only a viewer who may manage the
   item gets one; the slot stays to keep the columns aligned.
5. **Small screens.** People and access hide below `sm`; name, time and ⋯
   stay.

## Spacing cheat sheet (from reference views)

| Layer                      | Classes                                                                   |
| -------------------------- | ------------------------------------------------------------------------- |
| Section wrapper → body     | `space-y-5`                                                               |
| Search + content block     | `space-y-4`                                                               |
| List of rows / disclosures | `space-y-2` inside `space-y-4` parent                                     |
| Settings major sections    | `space-y-8`                                                               |
| Tab panel content          | `space-y-6`                                                               |
| Panel inner padding        | `px-4 py-5` (standard), `px-4 py-3` (compact row)                         |
| Row internal gap           | `gap-3` (row), `gap-1.5` (title/meta), `gap-2` (button groups)            |
| Detail content below title | `mt-8`                                                                    |
| No-match empty search      | `px-3 py-6 text-center text-xs`                                           |
| `Card` slot rhythm         | `px-4` all slots; `pt-5` header / `pb-5` last slot; `gap-5` between slots |

**Padding never sits on a bordered element that hosts flush children** (tables, lists, seams) — put it on the slots/inner sections. A single padded block may use the one-div shorthand `bg-popover rounded-lg border px-4 py-5`.
