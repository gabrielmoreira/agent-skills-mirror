# Overlays: modal, confirm, sheet, split sheet

Part of [`kortix-design-system`](../SKILL.md). Written from the primitive code
(`packages/ui/src/primitives/modal.tsx`, `alert-dialog.tsx`,
`confirm-dialog.tsx`, `type-to-confirm-dialog.tsx`, `sheet.tsx`,
`split-sheet.tsx`) and the shipped screens. Print the current props with
`node .agents/skills/kortix-design-system/scripts/primitive.mjs modal sheet split-sheet confirm-dialog`.

## Which overlay

| The job | Use | Why |
| --- | --- | --- |
| Confirm one action (delete, revoke, leave, discard) | `ConfirmDialog` | One prop set, no layout to get wrong. 104 uses in product code |
| Confirm an action that is irreversible **and** removes a named container (a workspace, a project) | `TypeToConfirmDialog` with `confirmPhrase` | The person types the name |
| A short task that needs focus: create, rename, invite, at most 6 fields | `Modal` | Centered from `lg`, a bottom sheet below it |
| Create, edit or inspect one item of a list **while the list stays in view** | `SplitSheet` | The page narrows; nothing is covered |
| A long editor or a detail view that needs the window height (a permission matrix, a schedule) | `Sheet side="right"` | One tall scroller |
| A filter, a picker, one field | `Popover` ([`menus-and-popovers.md`](menus-and-popovers.md)) | It does not block the page |
| Settings of the thing on screen (a chat, a space) | Its side panel, as tabs ([`panels.md`](panels.md), Side panels) | Never a `Sheet` over the chat |

Never in feature code: `Dialog` / `DialogContent` (deprecated, use `Modal`),
raw `AlertDialog*` parts (use `ConfirmDialog`), `Drawer` (0 uses).

## What the parts already draw

Do not add any of this again. Most crowded overlays repeat it.

| Part | It already has | So never add |
| --- | --- | --- |
| `ModalContent` | The `×` (top right, ghost), the surface, border, radius, `shadow-md`, 14.72px between header, body and footer, the scroll (`max-h-[90%]`), Escape and outside-click rules | A Close button, `shadow-*`, `rounded-*`, `border-*`, `space-y-0`, `p-0` |
| `ModalHeader` | `px-5 pt-5`, title over description with no gap | An icon, a badge, a `Separator` under it |
| `ModalTitle` / `ModalDescription` | `text-base font-semibold` / `text-sm` muted | `text-lg`, `font-medium`, `text-xl` |
| `ModalBody` | `p-5 pt-0`, `space-y-4` between children | A heading that repeats the title, `px-6`, a `border-t` |
| `ModalFooter` | `px-5`, both buttons at the right, primary on top on a phone. Its bottom gap comes from `ModalContent` | `pb-*`, `py-*`, `border-t`, `sm:justify-between` |
| `ConfirmDialog` | Title, description, Cancel (`outline-ghost`) and the action, both `sm`, no `×`, no outside-click dismiss | Any child. It takes props only |
| `SheetContent` | The `×` (top right), `p-4`, `gap-4`, the overlay | A second close control |
| `SplitSheetHeader` | The `×` in a `Hint`, `border-b`, `px-4 py-3`, title `text-sm font-medium`, description `text-xs` | A `Separator`, `text-base font-semibold` on the title |
| `SplitSheetBody` / `SplitSheetFooter` | Body scrolls, `px-4 py-5`. Footer `border-t px-4 py-3`, buttons at the right | Padding, borders |

## Modal

```tsx
<Modal open={open} onOpenChange={(next) => !pending && setOpen(next)}>
  <ModalContent className="lg:max-w-md">
    <ModalHeader>
      <ModalTitle>Rename session</ModalTitle>
      <ModalDescription>Leave it empty to use the automatic title.</ModalDescription>
    </ModalHeader>
    <form onSubmit={save}>
      <ModalBody>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor={nameId}>Name</FieldLabel>
            <Input id={nameId} autoFocus value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
        </FieldGroup>
      </ModalBody>
      <ModalFooter>
        <Button type="button" variant="outline-ghost" onClick={() => setOpen(false)}>Cancel</Button>
        <Button type="submit" disabled={!canSave || pending}>
          {pending ? <Loading /> : null}
          Save
        </Button>
      </ModalFooter>
    </form>
  </ModalContent>
</Modal>
```

- **Width is `lg:max-w-*` only.** The default is `lg:max-w-lg` (32rem). Write
  `lg:max-w-md` (28rem) for one to three fields, nothing for a normal form,
  `lg:max-w-2xl` and up only for a preview, a table or a wizard. `sm:max-w-md`
  and a bare `max-w-md` lose to the default and do nothing on desktop (19
  shipped modals have this bug).
- **Title:** the action and its object, sentence case ("Rename session",
  "Invite people"). **Description:** optional, one sentence, at most 15 words,
  and it never repeats the title. If the fields explain themselves, omit it.
- **Body:** `FieldGroup` of `Field`s. No heading, no card around the fields,
  no `Alert` that explains the form. A long body scrolls by itself; add
  `className="max-h-[60vh] overflow-y-auto"` on `ModalBody` only for a list.
- **Footer:** Cancel (`outline-ghost`, `type="button"`), then the action
  (default variant), together at the right, no size prop (33px), no
  `className`. Older screens write `sm:justify-between` and `pb-5`: do not copy
  them. The owner's rule: the buttons sit together on the right and the footer
  adds no bottom padding.
- **A notice with nothing to discard** (a created key, a result) has one
  button, "Done", default variant. Never a button named "Close": the `×` is
  the close.
- **A row group in a modal** (people, options) is one `divide-y` container
  ([`panels.md`](panels.md), Grouped rows). It is the only box inside the modal.
- **More than 6 fields, or sections:** it is not a modal. Use a `SplitSheet`,
  a `Sheet` or a page.

## ConfirmDialog and TypeToConfirmDialog

```tsx
<ConfirmDialog
  open={open}
  onOpenChange={setOpen}
  title="Revoke key?"
  description="Apps that use this key stop working at once."
  confirmLabel="Revoke key"
  confirmVariant="destructive"
  isPending={revoke.isPending}
  onConfirm={() => revoke.mutate(id)}
/>
```

- `confirmVariant` is `'default' | 'destructive'`. There is no `destructive`
  prop: the JSDoc example in `confirm-dialog.tsx` is stale.
- The dialog stays open after `onConfirm`. Close it in `onSuccess`.
- Title: the action as a question. Description: the consequence in one
  sentence. Confirm label: the verb and the object, never "Confirm" or "Yes".
- The opener of a destructive confirm is a `DropdownMenuItem
  variant="destructive"` or a red `ghost` button, never a solid red button
  ([`recipes/settings-form.md`](recipes/settings-form.md), Danger zone).
- `TypeToConfirmDialog`: `title`, `description`, `confirmPhrase`,
  `confirmLabel`, and a `cancelLabel` that names the safe outcome ("Keep
  workspace"). Reference: `packages/ui/src/customize/settings/tabs/general-tab.tsx`.

## Sheet

The reference is `RoleDialog` in `apps/web/src/components/iam/roles-tab.tsx`.

```tsx
<Sheet open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
  <SheetContent side="right" className="w-full gap-0 sm:max-w-2xl md:w-full">
    <SheetHeader className="pr-10">
      <SheetTitle>Edit role</SheetTitle>
      <SheetDescription>Changes apply to every member with this role.</SheetDescription>
    </SheetHeader>
    <FadedScrollArea
      fadeMode="mask"
      fadeSize="8"
      rootClassName="-mx-2 min-h-0 flex-1"
      className="flex flex-col gap-4 overflow-x-hidden px-2 py-5 *:w-full"
    >
      {/* fields, then one group of rows */}
    </FadedScrollArea>
    {mode !== 'view' ? (
      <SheetFooter>
        <Button type="button" variant="outline-ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
        <Button onClick={save} disabled={!canSave || pending}>Save</Button>
      </SheetFooter>
    ) : null}
  </SheetContent>
</Sheet>
```

- **One close control: the header `×`.** View mode has no footer and no Close
  button. A footer exists only while there is something to save or discard.
- **One scroller, vertical only.** `FadedScrollArea` with no visible bar.
  `-mx-2` on the root and `px-2` inside give focus rings room. Nothing scrolls
  sideways: when content is too wide, widen the sheet (`sm:max-w-xl`,
  `sm:max-w-2xl`), never nest a second scroller.
- **`SheetHeader` takes `pr-10`** so a long title clears the `×`. Title and
  one description line only: no icon tile, no badge, no action buttons.
- **The body is flat.** A `Label` over each group, `gap-4` between fields, at
  most one bordered group of rows. No `Card` per section, no `Separator`
  between sections, no tabs unless the sheet has two real views.
- **Two columns of fields share two edges:** `grid grid-cols-2 gap-4`, and a
  lone half-width field sits in the first column.
- **Actions on the item** (delete, duplicate, pause) do not go in the footer.
  One `⋯` `DropdownMenu` in the page row that opened the sheet, or one row at
  the end of the body.
- The default width is 24rem; every shipped sheet sets its own `sm:max-w-*`.

## SplitSheet

The reference is `packages/ui/src/internal/account-hub/hub-sheet.tsx`.

```tsx
<SplitSheet open={item !== null} onOpenChange={(next) => !next && close()} size="lg">
  <SplitSheetMain>{/* the page: the list stays in view */}</SplitSheetMain>
  {item ? (
    <SplitSheetContent>
      <SplitSheetHeader>
        <SplitSheetTitle>{item.name}</SplitSheetTitle>
        <SplitSheetDescription>Created 12 March</SplitSheetDescription>
      </SplitSheetHeader>
      <SplitSheetBody>{/* fields or facts */}</SplitSheetBody>
      {editing ? (
        <SplitSheetFooter>
          <Button variant="outline-ghost" size="sm" onClick={close}>Cancel</Button>
          <Button size="sm" onClick={save}>Save</Button>
        </SplitSheetFooter>
      ) : null}
    </SplitSheetContent>
  ) : null}
</SplitSheet>
```

- `size` is `xs` 18rem, `sm` 20rem, `md` 24rem (default), `lg` 28rem. 12 of 13
  shipped roots use `lg`. `cover` is never used.
- The root needs a bounded height, and it splits only when it is at least
  48rem wide. Below that the sheet covers the page.
- Always render a `SplitSheetTitle`. Do not restyle it.
- Header and footer are 29px bars: footer buttons take `size="sm"`.
- It is not modal: no overlay, no focus trap. Use `Modal` when the page behind
  must not change.

## Never

- A Close or Done button beside a live `×` on a sheet, or a button named "Close" anywhere.
- Three footer buttons. A footer is Cancel and the action.
- An icon, a badge or a button in an overlay's title row.
- A `Card`, a second border or a `Separator` between sections inside an overlay.
- A heading in the body that repeats the title.
- `sm:max-w-*` or a bare `max-w-*` on `ModalContent`.
- `showCloseButton={false}` plus a hand-drawn close, unless the overlay has a custom header bar (`bot-settings-modal.tsx`).
- A form of more than 6 fields in a `Modal`, or a whole form in a `Popover`.
- A mutation from one click on a destructive item, with no `ConfirmDialog`.
