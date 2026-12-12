# Tabs, folds and search

Part of [`kortix-design-system`](../SKILL.md). Written from
`packages/ui/src/primitives/tabs.tsx`, `disclosure.tsx`, `collapsible.tsx`,
`accordion.tsx`, `input-group.tsx`, `expandable-search.tsx` and the 83 shipped
tab lists. Print the current props with
`node .agents/skills/kortix-design-system/scripts/primitive.mjs tabs disclosure input-group expandable-search`.

## Tabs: four looks, one job each

The look comes from `type` on `TabsList`. **Write `type`, never `variant`, on
the list. Write no `variant` and no `size` on a `TabsTrigger`:** the trigger
takes both from its list (0 of 141 shipped triggers set `variant`).

| `TabsList` | Looks like | Its one job |
| --- | --- | --- |
| no `type` (segmented) | A recessed gray track; the active tab is a raised white chip | **Switch a view or pick one of a few values:** list / board, preview / code, existing / new in a form |
| `type="underline"` | A bottom hairline; an ink rule under the active label | **Move between the sections of a page, a detail view, a side panel or a modal** |
| `type="secondary"` | No track; the active tab is a flat gray chip | **Filter the list below:** All / Active / Revoked |
| `orientation="vertical"` | A column of rows; the active row is filled | **A settings rail** |

Never use two looks for one job on a screen, and never one look for two jobs.

## Which size

| Where the list sits | Write | Height |
| --- | --- | --- |
| Sections of a page or a detail view (underline) | `type="underline"` | 33px |
| Sections in a side panel, a sheet or a modal (underline) | `type="underline" size="sm"` | 29px |
| A filter above a list (secondary) | `type="secondary" size="sm"` | 29px |
| A filter in a row with a field or a select | `type="secondary" size="sm"` | 29px |
| A view switch in a page header or a section header | `size="sm"` | 29px |
| A view switch in a dense toolbar (viewer, title bar) | `size="sm"` | 29px |
| A choice inside a form (existing / new) | `className="w-full" size="sm"` | 29px |

- **A `sm` list makes a 29px row.** Every other control in that row is 29px:
  `Button size="sm"`, `size="icon"`, `Input size="xs"`, search `size="xs"`.
- `type="secondary" size="xs"` is broken: the triggers (26px) are taller than
  the list (22px). Use `sm`.
- `md` and `lg` (37px) are for auth, onboarding and marketing only.

## Recipes

```tsx
{/* Sections of a page */}
<Tabs value={tab} onValueChange={setTab} className="gap-0">
  <TabsList type="underline" className="w-full justify-start gap-4 px-5">
    <TabsTrigger value="overview" className="w-fit flex-none px-0">Overview</TabsTrigger>
    <TabsTrigger value="members" className="w-fit flex-none px-0">
      Members <CountBadge count={members.length} />
    </TabsTrigger>
  </TabsList>
  <TabsContent value="overview" className="pt-4">…</TabsContent>
</Tabs>

{/* A filter above a list */}
<TabsList type="secondary" size="sm">
  <TabsTrigger value="all" className="w-fit flex-none">All <CountBadge count={all} /></TabsTrigger>
  <TabsTrigger value="active" className="w-fit flex-none">Active <CountBadge count={active} /></TabsTrigger>
</TabsList>

{/* A view switch */}
<TabsList size="sm">
  <TabsTrigger value="list"><ListIcon />List</TabsTrigger>
  <TabsTrigger value="board"><KanbanIcon />Board</TabsTrigger>
</TabsList>
```

- **A trigger is `flex-1` by default.** In an underline or a secondary list
  write `className="w-fit flex-none"` on each trigger, so the list hugs its
  labels. In a segmented list leave it.
- **A count is a `CountBadge`** inside the trigger. Never a `Badge`, never a
  muted `<span>`.
- **Icons: every trigger or none.** The trigger sizes the glyph (16px). Section
  tabs take no icons. A view switch may.
- **`TabsContent` has no margin and no padding.** `Tabs` puts 7px (`gap-2`)
  under the list. Under an underline list write `Tabs className="gap-0"` and
  `TabsContent className="pt-4"`.
- **Never restyle the list:** no `h-*`, `bg-*`, `border-*`, `rounded-*` or
  `p-*` in its `className` (a class on a segmented list lands on the track and
  on the inner list). Width (`w-full`, `w-fit`) and, for underline, a
  horizontal inset (`px-5`) and `gap-4` are the only classes.
- **Labels:** one or two words, sentence case, no verbs.

## How many tab bars

One per surface ([`restraint.md`](restraint.md)). When a page has sections
and its list has a filter, the sections are underline and the filter is
secondary: two looks, two jobs. Two segmented tracks in one row, or a filter
bar under a filter bar, is a defect: make the second level a `Select` or one
`⋯` filter menu.

Do not use tabs for: two states of one setting (a `Switch`), a list of more
than 6 destinations (a rail or a page), steps in order (a stepper).

Not for new code: `FilterBar` / `FilterBarItem` (0 uses, no `aria-selected`),
`Toggle` (0 uses), `animate="fluid"` (0 uses), a hand-built `role="tablist"`.
A cluster of icon actions is a `ButtonGroup`, not tabs ([`controls.md`](controls.md)).

## Folds: Disclosure, Collapsible, Accordion

| Job | Use |
| --- | --- |
| Advanced or optional fields in a form | `Disclosure` with a ghost trigger |
| A config block that opens in place (an agent, a tool list) | `Disclosure variant="outline"` with a `popover` trigger |
| A collapsible group in a list or a sidebar | `Disclosure`, the group header as the trigger |
| A FAQ on a marketing page | `Accordion` (it draws its own caret) |
| Anything else | Not `Collapsible` (3 uses): use `Disclosure` |

```tsx
{/* A plain fold */}
<Disclosure open={open} onOpenChange={setOpen}>
  <DisclosureTrigger>
    <Button type="button" variant="ghost" className="text-muted-foreground hover:text-foreground">
      Advanced
      <CaretDownIcon className={cn('duration-fast transition-transform', open && 'rotate-180')} />
    </Button>
  </DisclosureTrigger>
  <DisclosureContent>
    <div className="space-y-4 pt-4">{/* fields */}</div>
  </DisclosureContent>
</Disclosure>
```

- `Disclosure` renders **exactly two children:** the trigger, then the content.
- Pass `open` together with `onOpenChange`, or pass neither.
- The primitive draws no caret. Draw one `CaretDownIcon` that turns
  `rotate-180` when open, at the end of the trigger. One caret convention.
- The outline card recipe is in [`panels.md`](panels.md) (Config entity disclosure).
- **Fold only what most visits skip.** A fold that hides the main content, a
  fold inside a fold, or three folds in a column is clutter: use sections.

## Search

| Where | Use | Size |
| --- | --- | --- |
| A page header, beside the page actions | `ExpandableSearch size="sm" buttonVariant="outline"` | 29px |
| A filter row above a list, beside tabs or a select | `InputGroupSearch`, `sm:w-64` | no size (29px) |
| Alone above a list, full width | `InputGroupSearch` | no size (29px) |
| A row with `TabsList size="sm"`, a sidebar rail, a popover, a menu | `InputGroupSearch` | no size (29px) |

```tsx
<InputGroupSearch className="sm:w-64">
  <InputGroupSearchIcon><MagnifyingGlassIcon /></InputGroupSearchIcon>
  <InputGroupSearchInput size="sm" placeholder="Search keys" value={q} onChange={(e) => setQ(e.target.value)} />
  {q ? <InputGroupSearchClear onClick={() => setQ('')} /> : null}
</InputGroupSearch>
```

- **Always pass `size`.** With no size the field is 37px and matches nothing
  (12 shipped fields have this bug).
- **Never pass `variant`.** `variant="popover"` and `"transparent"` are
  deprecated and ignored.
- **Render the clear button only while there is a value.**
- **Placeholder:** "Search" plus the plural noun ("Search keys"). No ellipsis,
  no list of searchable fields, no label above the field, no helper line.
- **Width:** the wrapper takes `sm:w-64` in a row, nothing when it is alone
  above its list. A search field is never wider than the list it filters.
- **A search row holds the search and at most two more controls** (tabs, one
  select, or one filter menu). More filters go into one filter `DropdownMenu`.
- A list of 8 rows or fewer needs no search.

Not for new code: `PageSearchBar` (a raw `<input>`, English strings
hard-coded), a search built from `InputGroup` + `InputGroupAddon`, a
hand-built expanding search.

`InputGroup` itself is for a field with a control inside it: a reveal button
on a secret (`InputGroupAddon align="inline-end"` +
`InputGroupButton size="icon-xs"`), a submit button under a textarea
(`align="block-end"`, `size="sm"`). `InputGroupButton`'s `icon` is 29px,
the same as `Button`'s `icon`.
