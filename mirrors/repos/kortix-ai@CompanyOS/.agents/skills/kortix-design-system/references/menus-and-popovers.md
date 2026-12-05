# Menus, pickers, popovers, hover cards, tooltips

Part of [`kortix-design-system`](../SKILL.md). Written from
`packages/ui/src/primitives/menu-recipe.ts`, `menu-base.tsx`,
`dropdown-menu.tsx`, `context-menu.tsx`, `select.tsx`, `command.tsx`,
`popover.tsx`, `hover-card.tsx`, `hint.tsx` and the shipped usage. Print the
current props with
`node .agents/skills/kortix-design-system/scripts/primitive.mjs dropdown-menu select command popover hover-card hint`.

## Which one

| The job | Use |
| --- | --- |
| Name an icon-only control | `Hint` |
| Explain a labelled thing in one or two sentences | An info icon that opens a `HoverCard` ([`patterns.md`](patterns.md), section 3) |
| Show who a person or an agent is | `ProfileHoverCard`, or the principal card ([`panels.md`](panels.md), Hover cards) |
| Actions on a thing (rename, move, delete) | `DropdownMenu` from a `⋯` button |
| The same actions on right-click | `ContextMenu`, with the same rows in the same order |
| Pick a view, a sort order or a filter facet in a toolbar | `DropdownMenu` with `DropdownMenuRadioGroup`; a sort order is `SortMenu` |
| Pick a form value from a short fixed list (up to about 8) | `Select` |
| Pick an entity from a long or growing list (a model, an agent, a branch, a person) | `CommandPopover` with `CommandInput` |
| A date, a color, an emoji, a small status panel, one field with a submit | `Popover` |
| A whole form, or anything with Cancel and Save and more than one field | Not a popover: a `Modal` or a `SplitSheet` ([`overlays.md`](overlays.md)) |

One data type, one picker: git branches are a `CommandPopover` everywhere,
not a `Select` in one dialog.

## The surface is shared: add nothing

Every floating panel takes one surface from `menu-recipe.ts`: `bg-popover`,
the border, `rounded-lg`, `shadow-xs`. Menus add `p-1`; `PopoverContent` and
`HoverCardContent` add `p-4`. Rows take one recipe: `min-h-8`, `px-2`,
`gap-2`, `rounded-sm`, `text-sm font-medium`, the glyph at 16px in the row's
ink, the hover fill, the selected check.

**So a `*Content` or a row never takes** `bg-*`, `border-*`, `rounded-*`,
`shadow-*`, a padding it already has (`p-1` on a menu, `p-4` on a popover),
`gap-2`, `cursor-pointer`, or a `size-*` / `text-muted-foreground` on a row's
glyph. Tooltips need no delay, arrow or surface class.

## Hint

```tsx
<Hint label="Copy link" side="bottom">
  <Button variant="ghost" size="icon-base" aria-label="Copy link"><LinkIcon /></Button>
</Hint>
```

- **Only on an icon-only control,** and on a truncated name to show it whole.
  A button that shows words takes no `Hint` (26 shipped buttons have one).
- **Always pass `side`.** The default is `right`, which is correct only in the
  icon rail. `bottom` in a header or a toolbar, `top` near the bottom edge.
- The label is the control's name: one to three words, the same string as its
  `aria-label`, no period. A shortcut goes inside the label as `Kbd`.
- **Over 40 characters it is not a hint.** A sentence is an info icon with a
  `HoverCard`, or it is deleted.
- Never `Tooltip`, `TooltipTrigger` or `TooltipContent` in feature code, and
  never the browser `title`.

## DropdownMenu

```tsx
<DropdownMenu>
  <DropdownMenuTrigger asChild>
    <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${key.name}`}><DotsThreeIcon /></Button>
  </DropdownMenuTrigger>
  <DropdownMenuContent align="end">
    <DropdownMenuItem onSelect={rename}><PencilSimpleIcon />Rename</DropdownMenuItem>
    <DropdownMenuItem onSelect={copyId}><CopyIcon />Copy ID</DropdownMenuItem>
    <DropdownMenuSeparator />
    <DropdownMenuItem variant="destructive" onSelect={() => setRevoking(true)}><TrashIcon />Revoke</DropdownMenuItem>
  </DropdownMenuContent>
</DropdownMenu>
```

- **Trigger:** always `asChild` around a `Button` with an `aria-label`. The
  `⋯` is `DotsThreeIcon`, `variant="ghost"`, at the row's step (`icon-sm` in a
  list row, `icon-base` in a header). A value trigger is `Button
  variant="outline" size="sm"` with the current value and a `CaretDownIcon`.
- **Always pass `align`:** `end` for a `⋯` at the right of a row or a header,
  `start` for a trigger at the left.
- **Width:** write none. The floor is 14rem, and `w-40` to `w-56` do nothing
  under it (47 shipped menus carry a dead class). For a wider menu with
  descriptions use `w-76`. For a narrower one use `min-w-40`.
- **Rows:** a verb and its object, sentence case, two or three words. Order
  by frequency of use, destructive last.
- **Glyphs: every row or none.** Write the icon bare (`<TrashIcon />`); the
  row sizes and inks it.
- **Separators: at most 2.** One before the destructive row; one between two
  groups of different kinds. Never between every row.
- **Label: only to name two groups** (Sort / Show). A menu with one group has
  no label, and a label never repeats the trigger.
- **Destructive is `variant="destructive"`,** never a class. Its `onSelect`
  opens a `ConfirmDialog`; it never mutates.
- **Choices:** `DropdownMenuRadioGroup` + `DropdownMenuRadioItem`, or
  `DropdownMenuCheckboxItem`. The primitive draws the selected mark: add no
  check icon.
- **Nested levels:** a `DropdownMenuSub` per folder or facet, never an
  indented tree in one menu. One level deep.
- **A menu of one row is a button. A menu of more than 8 rows needs groups or
  is a `CommandPopover`.**
- A description under a row is for a "New" menu whose rows are choices a
  person must understand ([`panels.md`](panels.md), Dropdown item with icon +
  title + description). Not for action menus.

## Select

```tsx
<Select value={expiry} onValueChange={setExpiry}>
  <SelectTrigger id={expiryId} className="w-full"><SelectValue /></SelectTrigger>
  <SelectContent>
    <SelectItem value="30">30 days</SelectItem>
    <SelectItem value="90">90 days</SelectItem>
    <SelectItem value="never">Never</SelectItem>
  </SelectContent>
</Select>
```

- The trigger takes a width (`w-full` in a field, `w-48` in a settings row)
  and no height. Sizes are in [`controls.md`](controls.md): no 29px step.
- `SelectContent` takes no class. `SelectItem description="…"` exists; use it
  only when the options are not self-evident.
- A list that grows with the data (projects, sessions, branches) is not a
  `Select`. It has no search: use `CommandPopover`.

## CommandPopover

The reference is the branch picker in
`packages/ui/src/customize/sections/view/git-view.tsx`.

```tsx
<CommandPopover open={open} onOpenChange={setOpen}>
  <CommandPopoverTrigger>
    <Button variant="outline" size="sm">{value}<CaretDownIcon /></Button>
  </CommandPopoverTrigger>
  <CommandPopoverContent side="bottom" align="start" className="w-72">
    <CommandInput compact placeholder="Search agents" value={search} onValueChange={setSearch} />
    <CommandList>
      <CommandEmpty>No agents found</CommandEmpty>
      <CommandGroup>
        {visible.map((agent) => (
          <CommandItem key={agent.id} value={agent.id} onSelect={() => pick(agent)}>
            {/* the row's mark: the same component on every row, or none */}
            <span className="min-w-0 flex-1 truncate">{agent.name}</span>
            {agent.id === value ? <CheckIcon className="size-3.5 shrink-0" /> : null}
          </CommandItem>
        ))}
      </CommandGroup>
    </CommandList>
  </CommandPopoverContent>
</CommandPopover>
```

- **Pass `side="bottom"`** unless the trigger sits at the bottom of the
  window (the composer): the default is `top`.
- **`shouldFilter` is `false` by default** in `CommandPopoverContent`: filter
  the list yourself from the input value.
- **A `CommandItem` is one line:** a leading mark or glyph (all rows or
  none), the name, optional muted meta on the same line, and a trailing check
  on the selected row. No description under the name: the description of the
  highlighted row is a tooltip beside it, never a second pane.
- `CommandGroup heading` only when there are two or more groups.
  `CommandEmpty` is one line: "No agents found".
- `CommandFooter` is for a key legend or "12 more. Type to filter." only.
- `CommandDialog` is the ⌘K palette. Do not build a second one.

## Popover

```tsx
<Popover>
  <PopoverTrigger asChild>
    <Button variant="ghost" size="icon-base" aria-label="Changes"><GitDiffIcon /></Button>
  </PopoverTrigger>
  <PopoverContent align="end">{/* one status block, or one field and its button */}</PopoverContent>
</Popover>
```

- Always `asChild` on the trigger, and always `align` (`start` or `end`).
- The default is `w-72 p-4`. Write `p-0` only when the content is a list or a
  picker that pads its own rows. Write a width only when the content needs it.
- **A popover holds one thing:** a status with at most 3 facts and 2 actions,
  one picker, or one field with its button. No title bar, no close button, no
  tabs, no footer with Cancel and Save.
- Never a popover inside a popover.

## HoverCard

- For reading only: one identity or one explanation, at most 3 facts, at most
  2 actions. Anything a person must click to complete is a `Popover`.
- Pass `openDelay={150}` for an info icon and `openDelay={300}` for a person
  or an object in running text. The default is 700ms.
- `className="w-72"` for prose; the default `w-64` for an identity card. Prose
  is `text-xs text-muted-foreground`.
- `p-0 overflow-hidden` only when the card starts or ends with a filled band.
- Touch does not hover: the info-icon recipe in [`patterns.md`](patterns.md)
  handles the tap. Do not put the only copy of needed information in a hover card.

## Never

- A menu, popover or hover card with its own `shadow-*`, `border-*`, `rounded-*` or `bg-*`.
- `w-40` to `w-56` on a `DropdownMenuContent`.
- Mixed glyph and no-glyph rows; a separator between every row; a label that repeats the trigger.
- `cursor-pointer`, `gap-2` or a sized icon on a menu row.
- A `Hint` on a button that shows words, a `Hint` with no `side` outside the rail, a sentence in a `Hint`.
- A form in a popover; a popover in a popover.
- A `Select` for a list that grows with the data.
- `Tooltip*` parts, the `title` attribute, a raw `z-*` on a floating layer.
