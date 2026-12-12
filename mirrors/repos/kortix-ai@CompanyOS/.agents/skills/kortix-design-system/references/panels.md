# Panels, modals, tabs and overlays

Part of [`kortix-design-system`](../SKILL.md). Moved verbatim from the old single-file skill; section names are unchanged so existing citations still resolve.

## Card & panel patterns (no SectionCard)

A panel inside another panel, a form panel in a settings section and a floating panel are `bg-popover rounded-lg border` surfaces. A bordered list that sits directly on a page is `bg-background` plus `border-border`: the color rule wins over this recipe ([`color.md`](../../kortix-brand/references/visual/color.md), in-flow section, Q11). Two sanctioned ways to build a panel — never `SectionCard`:

- **`Card`** (`packages/ui/src/primitives/card.tsx`) — the codified panel. Use it when the surface has a title/description/action header, distinct content, or a footer. Slots carry the spacing (`px-4`, `pt-5`/`pb-5`, `gap-5` between slots — the panel `px-4 py-5` rhythm); the bordered element itself has **no padding**, so flush children (tables, lists, images) sit edge-to-edge.
- **Hand-composed `div`** — for a one-off padded block inside a section, the one-div shorthand `bg-popover rounded-lg border px-4 py-5` is fine (the `project-settings-page.tsx` pattern). The moment the panel needs a flush child or an internal seam, move the padding onto inner sections.

Panels are **flat**: border, no shadow — elevation is for overlays (see _Elevation_ under Tokens).

### Card (component)

```tsx
<Card>
  <CardHeader>
    <CardTitle>Repository</CardTitle>
    <CardDescription>Where builds are pushed.</CardDescription>
    <CardAction>
      <Button variant="secondary">
        Edit
      </Button>
    </CardAction>
  </CardHeader>
  <CardContent>
    {/* fields, rows — or a flush table as a direct Card child */}
  </CardContent>
  <CardFooter className="border-t">{/* meta or trailing actions */}</CardFooter>
</Card>
```

- `CardTitle` is `text-sm font-medium` — panel-label scale, same as `Label`. Don't scale it up; a Card is a panel, not a hero.
- Divided header: `<CardHeader className="border-b">` (it compacts to `pb-4`); divided footer: `className="border-t"`.
- `variant="glass"` (`bg-card/40 border-border/40 shadow-sm`) is the only elevated variant — translucent surfaces over wallpaper/media.

### Settings / form panel (inside a Modal or a legacy customize view)

On a settings page, use "Recipe: a settings form" above: label-left rows
separated by hairlines, no panel. This panel is for a group of fields inside
a `Modal` or in a legacy `customize/sections/view/*` screen.

```tsx
<section className="space-y-4">
  <Label>Repository</Label>
  <div className="bg-popover space-y-5 rounded-lg border px-4 py-5">
    <FieldGroup className="grid gap-3 sm:grid-cols-2">
      {/* fields */}
    </FieldGroup>
  </div>
</section>
```

### Composition: one grid per surface

Tokens and primitives do not make a surface look finished. A surface looks
cheap when every part is correct alone and the parts do not agree with each
other. Before you ship a modal, a popover, a sheet or a settings panel, check
these six rules. Each one is a number you can measure.

1. **One inset.** Choose one horizontal inset for the surface (`px-3` in a
   modal, `px-4` in a page panel). Every row, field and group uses it. The
   text of every row starts on the same vertical line.
2. **One control height.** A field and the button beside it have the same
   height: no size prop on either, both 29px ([`controls.md`](controls.md)).
   A copy field, a search field and an add field in one surface are the
   same height.
3. **One leading slot.** Every row in a surface has the same leading box
   (`size-8` avatar or `size-8` icon tile). Never a `size-9` tile under a
   `size-8` avatar: the titles then start 4px apart.
4. **One row height.** Rows in one group have one height. Give the row a
   `min-h-*` that fits the two-line case, so a one-line row and a two-line
   row are equal. Name over meta uses `leading-tight` on both lines.
5. **One trailing edge.** The last glyph of every trailing slot ends on the
   same vertical line: a role word, a `Role ▾` button, a caret. A text
   button there takes a negative end margin equal to its padding
   (`-mr-3` for a default-size button with a trailing caret), so its label
   ends on the edge, not its padding. A control that changes a row sits in
   the trailing slot, never in the title position.
6. **An inset button fills its field.** A button inside a field sits one
   inset from the top, the bottom and the end (`p-1`, `h-full`) and keeps
   the `Button`'s default radius: never a one-off radius. Never a small
   button floating in a tall field.

### Grouped rows: one container, not a card per row

Rows of the same kind that belong to one question ("who has access", "which
keys") are **one bordered container with a hairline between rows**:

```tsx
<section className="space-y-2">
  <h3 className="text-muted-foreground text-xs font-medium">People with access</h3>
  <ul className="divide-border border-border divide-y rounded-lg border">
    <li className="flex min-h-14 items-center gap-3 px-3 py-2">
      {/* leading: size-8 avatar or tile */}
      {/* body: min-w-0 flex-1, name over meta, leading-tight */}
      {/* trailing: role word, or Button variant="ghost" className="-mr-3" */}
    </li>
  </ul>
</section>
```

- The container has no fill: it sits on the surface it is in. A filled card
  per row puts N outlines and N gaps where one outline reads as one list.
- A group with one row (a single setting, such as general access) is the
  same container and the same row. It is not a different component.
- Sections are `space-y-5` apart; a label is `space-y-2` above its group.
- Inside a `Modal`, a popover or a sheet, always use the group.

Use the separate **entity row** below only for a page-level list where each
row is its own object with its own actions, state and navigation (agents,
connectors, secrets). Never mix the two in one surface.

**Reference:** `packages/ui/src/workspace/session-spaces/space-share-modal.tsx`
(`GROUP`, `ROW`, `TRAILING_BUTTON`, and the copy-link field).

### Entity row (legacy customize views only)

New list pages and detail-page lists use "Recipe: list rows with groups"
above: hairline rows, no card per row. This card-per-row recipe exists in
older customize views; do not copy it into new work.

```tsx
<ul className="space-y-2">
  <li className="group bg-popover flex items-center gap-3 rounded-lg border px-4 py-2 transition-colors">
    {/* leading: size-9 tinted icon tile */}
    {/* body: min-w-0 flex-1 */}
    {/* trailing: Button */}
  </li>
</ul>
```

Access rows use `py-2.5` (`packages/ui/src/access/access/access-row.tsx`). Changes use `py-2`.

### Config entity disclosure (agents, skills, commands)

```tsx
<div className="space-y-2">
  <Disclosure
    variant="outline"
    className="overflow-hidden"
    open={open}
    onOpenChange={setOpen}
  >
    <DisclosureTrigger variant="outline">
      <Button
        variant="popover"
        className="flex w-full items-center justify-start rounded-none"
      >
        <span className="truncate text-sm font-medium">{name}</span>
      </Button>
    </DisclosureTrigger>
    <DisclosureContent
      variant="outline"
      contentClassName="border-border border-t"
    >
      <div className="relative px-4 py-5">{/* detail */}</div>
    </DisclosureContent>
  </Disclosure>
</div>
```

Detail header: `text-2xl font-semibold tracking-tight` title; meta `Badge variant="outline" size="sm"`; toolbar `absolute top-4 right-4` with `ButtonGroup` + `Hint`.

### Dropdown item with icon + title + description

One recipe for every menu row that carries a glyph, a title and a one-line
explanation (the "New ▾" menu on Agents, Skills, Connectors, Triggers and
Secrets). Source: `RichRowBody` in
`packages/ui/src/customize/shared/new-entity-menu.tsx`;
Paper "New menu · icon + title + description", V03 (Jay, 2026-10-13).

```tsx
<DropdownMenuContent align="end" className="w-76">
  {" "}
  {/* 280px */}
  <DropdownMenuItem className="items-start gap-2.5 py-1.5">
    {" "}
    {/* px-2 rounded-md from menuRow */}
    <ChatCircleIcon className="text-muted-foreground mt-0.5 size-4 shrink-0" />
    <span className="flex min-w-0 flex-1 flex-col">
      <span className="text-foreground text-sm font-[550]">Create in chat</span>
      <span className="text-muted-foreground mt-0.5 text-xs font-normal text-pretty">
        An agent scaffolds it and opens a change request.
      </span>
    </span>
  </DropdownMenuItem>
</DropdownMenuContent>
```

- **First-line alignment, after `alert.tsx`.** `items-start` plus `mt-0.5` on the
  16px glyph centres it on the title's first 20px line. Never `items-center`
  (the glyph drifts to the middle of a two-line block) and never a bare
  `items-start` (the glyph sits on the cap height).
- **Two tiers.** Title `text-sm font-[550] text-foreground`, ink even before
  hover; the row's own `text-foreground/80` and `font-medium` would make it read
  lighter than the description's job. Description `text-xs text-muted-foreground
font-normal`, `mt-0.5` under the title.
- **Width.** `w-76` (280px) lets a one-sentence description wrap at most once.
  `w-64` wrapped after about 30 characters.
- **Glyph.** Muted, `size-4`, no tile. Use the row's leading glyph, never a
  second one at the end.

### Danger zone (settings)

A `SettingsRow` of the settings form, not a panel. No red fill, no red
border, no solid red button on the page. From
`apps/web/src/features/workspace/settings/tabs/account-deletion-section.tsx`:

```tsx
<section className="space-y-3">
  <SettingsSubsectionHeader title="Danger zone" />
  <SettingsRowGroup>
    <SettingsRow label="Archive trigger" description="It stops firing.">
      <Button
        variant="ghost"
        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
        onClick={openConfirm}
      >
        Archive trigger
      </Button>
    </SettingsRow>
  </SettingsRowGroup>
</section>
```

The consequence ("It stops firing. Its runs stay readable.") goes in the
`ConfirmDialog` this button opens. The solid `variant="destructive"` button
appears only inside that dialog.

## Floating action bar — `ActionBar`

**A temporary mode puts its actions in one floating bar at the bottom centre of
the page column.** The modes: a multi-selection ("3 selected"), unsaved edits
("Unsaved changes."), a pending clipboard ("Moving 2 items"). Never in the
toolbar, the section heading or the table header: that moves the controls away
from the rows and shifts the layout when the mode starts.

```
[leading] Title  muted description        [ Action | Save ⌘S | Delete ]  [×]
```

- **Component:** `ActionBar` and `ActionBarDock` (`packages/ui/src/primitives/action-bar.tsx`,
  import `@kortix/ui/action-bar`; live demo `/design-system#comp-action-bar`).
  Never hand-build a `bg-popover rounded-xl border shadow-md` bar. If a mode
  needs something the bar lacks, add a prop to `ActionBar`.
- **Props:** `title` (the mode in a few words, announced with `aria-live`),
  `description` (one muted fact), `leading` (a glyph, such as the clipboard),
  `actions`, `close` (`{ label, onSelect }`: the trailing × that leaves the
  mode), `busy` (the dot matrix leads, every control disables), `animateIn`.
- **Each action:** `label` (a word, no glyph), `tone: 'destructive'` for a
  removing verb, `tone: 'success'` for an approving verb, `emphasis: 'primary'`
  for at most one commit verb, `kbd` for its key hint (`'⌘S'`), `loading`,
  `disabled`. `kbd` only draws the key and sets `aria-keyshortcuts`: the page
  binds the key (`agent-page.tsx`, `routing-parts.tsx` bind ⌘S).
- **Placement:** wrap it in `ActionBarDock` inside the non-scrolling, positioned
  column (`absolute inset-x-0 bottom-4`, centred, `max-w-xl`). Not plain `sticky`
  inside a scroller: `sticky` stops under a short list. When the page scrolls
  the window, use a `fixed` frame over the column (`RoutingSaveBar`).
  In the account hub: `AccountHubSelectionBar` (`packages/ui/src/internal/account-hub/hub-sheet.tsx`).
- **Narrow:** under 32rem of its own width the actions drop to a full-width
  second row. Do not hide labels behind icons.

### Bulk selection

- **Component:** `SelectionBar` (`packages/ui/src/internal/selection/selection-bar.tsx`),
  the `ActionBar` for select mode: the "N selected" title, Select all first,
  then the caller's actions, then the exit ×.
- **Selection:** a checkbox gutter on each row and a select-all checkbox in the
  table head (`MemberTableHead` / `MemberTableRow`). The bar renders only while
  select mode is on, and the exit × clears the selection.
- **Running:** pass `progress` for a long batch, or disable the actions. Run the
  calls with `Promise.allSettled`, refresh the list once, and show one toast for
  the batch.

References: `schedule/trigger-selection-bar.tsx` (Triggers), `drive-selection-bar.tsx`
and the clipboard bar in `drive-explorer.tsx` (Files), `RoutingSaveBar` in
`gateway/routing-parts.tsx` (Models routing), `SaveBar` in
`agents/agent-page-chrome.tsx` (Agents), `access-projects-tab.tsx` (join requests).

## Status pattern — tinted icon tile (one standalone verdict only)

Use a tinted tile only for the one status verdict a surface is about (a
review's result, a provider's coverage). **Never in a list row, a feed or a
menu:** a row's state is a bare `size-4` glyph in `STATUS_TEXT`, and a neutral
event is a meta-ink glyph with no tile.

```tsx
<span className={cn(
  'flex size-9 items-center justify-center rounded-md',
  merged && 'bg-kortix-green/15',
  failed && 'bg-kortix-red/15',
  open && 'bg-kortix-blue/15',
)}>
  <Icon className={cn('size-5', merged && 'text-kortix-green', …)} />
</span>
```

Use `weight="fill"` icons at `size-5` inside `size-8`/`size-9` tiles. Pair with `Badge` for text labels when needed (`review-detail.tsx`, `sandbox-provider-coverage.tsx`).

## Modal pattern (canonical — use `modal.tsx`)

The recipe, the widths and the footer rule are in
[`overlays.md`](overlays.md). The short form:

- `Modal` > `ModalContent` > `ModalHeader` (`ModalTitle`, optional
  `ModalDescription`) > `form` > `ModalBody` > `ModalFooter`. Never raw `Dialog`.
- Width is `lg:max-w-*` on `ModalContent`. `sm:max-w-*` does nothing.
- The footer is Cancel (`outline`) and the action, together at the
  right, with no `className`. Do not write `sm:justify-between` or `pb-*`.
- `ModalContent` draws the `×`. Add no Close button.
- A destructive confirm is a `ConfirmDialog`, not a red-styled `Modal`.

## Tabs pattern

The four looks, the sizes and the recipes are in
[`tabs-and-search.md`](tabs-and-search.md). The short form:

- **A view switch or a pick of a few values:** `TabsList` with no `type` (the segmented track). A vertical list (a settings rail) is never segmented.
- **Sections of a page or a detail view:** `TabsList type="underline"` + `TabsTrigger className="w-fit flex-none"`.
- **Sections in a side panel, a sheet or a modal:** `TabsList type="underline" size="sm"` with `w-full justify-start gap-4 px-5`, and `Tabs className="gap-0"` so the content meets the rule.
- **A filter above a list:** `TabsList type="secondary" size="sm"`. Beside a search field they keep `size="sm"`: the search is 29px too (see `controls.md`, Filter bar).
- Write `type` on the list, never `variant`. Write nothing on a trigger.
- A count in a tab is `<CountBadge count={n} />` inside the trigger.

## Side panels, chat rows and overlays

These rules keep the chat surfaces parallel. Every one came from a defect a person saw on screen.

### A side panel: thread, details, profile

A side panel opens on the right of the surface it describes, in the same `ResizablePanelGroup`. One panel is open at a time.

- **Settings open in the panel, never in a `Sheet` over the chat.** A gear in the header opens the details panel. The settings are tabs in that panel (`bot-settings-tabs.tsx`).
- **Header row:** `kx-titlebar-row` with `border-b border-border`, a `h-12` title slot, the title in `text-sm font-medium`.
- **Header actions:** one cluster at the right, `flex items-center gap-px`, every member `Button variant="ghost" size="icon"` in a `Hint side="bottom"`. The close `X` is last.
- **Body:** the identity block (tile, name, one line of description), then `TabsList type="underline" size="sm"` with `border-b border-border px-5 justify-start gap-4`. Each `TabsTrigger` takes `w-fit flex-none`.
- **A long list of sections is not a panel body.** Group the sections into tabs (Members, Routines). Put rare settings behind the gear, not in a text button at the end of the list.
- **No hint footer.** A panel does not end with a line that says what a person can ask in chat.

Reference: `packages/ui/src/workspace/spaces/space-details-panel.tsx`.

### One left edge per panel

| Content | Padding | Text starts at |
| --- | --- | --- |
| Header title, tab list, forms, prose | `px-5` | 20 × 0.92 = 18.4px |
| A list of rows (hover fill on the row) | container `px-3`, row `px-2` | the same 18.4px |

Never give one row its own `ml-*` or `pl-*` to line it up. Change the container.

### Parallel rows

- **Same row, same step.** Every control in a row sits on one step of the ladder ("Control sizes"). A Button pinned with a `size-*` class is a defect: `size="icon"` is already 29px, the height of a default field.
- **An avatar meets the top of the text beside it.** In `MessageRow` the avatar column takes `pt-0.5`: the time's 16px line box starts about 2px down the name's line. Measure the two top edges in DevTools. Do not estimate from font metrics.
- **Name and time share a baseline:** `flex items-baseline gap-2`, the time in `text-xs text-muted-foreground tabular-nums`.
- **A settings row:** `flex min-h-8 items-center justify-between gap-3`, the label in `text-muted-foreground` at the left, the control at the right. No second line of help under the label.

### A list of switches (apps, permissions)

One row per item: the logo (`ConnectorLogo size="sm"`), the name (`truncate text-sm`), then a `Switch`. The row is a `<label>`, so a click anywhere on it toggles. The switch saves at once and shows the new state before the server answers. The row opens no detail view. A search field (`InputGroup`) sits above the list when the list can pass 8 rows.

Reference: `BotApps` in `packages/ui/src/workspace/bots/bot-apps.tsx`.

### Message rows

- Hover is `bg-hover/60`. Selected is `bg-active/60`. A row is a line of chat, not a button: never the full `bg-hover` or `bg-active`.
- Row actions float at the top-right in `RowToolbar` and show on hover and on focus.
- The full date of a time is a `Hint`, never the browser `title`.

### Hover cards

- A person or agent card opens above the name: `side="top" align="start" animated={false} collisionPadding={8}`.
- When the card's first or last child is a filled band (a role banner), the content takes `overflow-hidden p-0` and the body pads itself. Without `overflow-hidden` the band's square corners cover the card's rounded corners.
- A card holds one identity, at most 3 facts, and one or two actions.

### Stacking

Never write a raw `z-*` value for an overlay. Take the layer from `@kortix/ui/lib/z-stack` (`dialogOverlayZ`, `dialogContentZ`, `floatingZ`, `useDialogDepth`): a menu inside a dialog then stacks above that dialog. A tooltip is above every other layer.
