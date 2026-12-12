# Feedback, status and containers

Part of [`kortix-design-system`](../SKILL.md). Written from
`packages/ui/src/primitives/alert.tsx`, `callout.tsx`, `toast.tsx`,
`badge.tsx`, `count-badge.tsx`, `status.tsx`, `empty-state.tsx`,
`error-state.tsx`, `settings-row.tsx`, `skeleton.tsx`, `loading.tsx`,
`card.tsx`, `field.tsx`, `table.tsx`, `item.tsx` and the shipped usage. Print
the current props with
`node .agents/skills/kortix-design-system/scripts/primitive.mjs alert callout badge count-badge empty-state settings-row field`.

The six rebuilt settings screens (Preferences, Branding, Audit, Usage, Roles,
Groups) show at rest: 0 primary buttons, 0 alerts outside an error branch, 0
separators, 0 rule lines, at most 6 helper lines, none over 99 characters.
That is the target.

## Which message

| What happened | Use |
| --- | --- |
| A mutation finished and its dialog closed, or the result is not on screen (created, saved, sent, exported) | `successToast`, one line |
| The control itself shows the result (a switch moved, a row reordered, a copy button turned into a check) | Nothing |
| An action failed and the person stays where they were | `errorToast` |
| A form field is wrong | Text under that field ([Fields](#fields)) |
| A form or an overlay cannot submit, or a section could not load part of its data | One `Alert variant="destructive"` in that form or section |
| A state blocks or limits the page until the person acts (payment failed, access expired) | One `Alert` at the top of the content, with one action |
| A note inside running content (a doc, a tool result, a long form) | `Callout` |
| A whole view could not load | `ErrorState` with a Retry action |
| How a setting works | The row's one `description` line, or an info icon with a `HoverCard`. Never an `Alert` |

**One event, one message.** Never `setError(msg)` and `errorToast(msg)` for
the same failure (two shipped files do).

## Alert

```tsx
<Alert variant="warning">
  <AlertTitle>Payment failed</AlertTitle>
  <AlertDescription>Update the card to keep sessions running.</AlertDescription>
  <AlertActions>
    <Button variant="outline" onClick={openBilling}>Update card</Button>
  </AlertActions>
</Alert>
```

- **The Alert draws its own glyph, fill, radius and padding.** Pass no icon,
  no `className` for border, padding or text size. `AlertMedia` is only for a
  spinner (34 shipped ones repeat the glyph the variant already draws).
- `variant`: `default` (blue, information), `success`, `warning`,
  `destructive`. No `size`.
- Title: the state in two to five words. Description: one sentence. A short
  alert is a description only.
- `AlertActions` holds at most one button: `variant="outline"`, no size prop
  (or `ghost` in the alert's tint for a second, quieter action). It sits in a
  column at the right. Never a primary button in an alert.
- **An alert is conditional.** It renders because of a state and goes away
  with it. An alert that is always on the page is a description: delete it or
  make it the row's `description`.
- **One alert per surface.** Two states at once: show the more severe one, or
  merge them into one sentence.
- The primitive has no dismiss button. Do not build one.

## Callout

`Callout` is an `Alert` with no fill and no glyph: a 4px tone rule on the
left. `CalloutTitle` and `CalloutDescription` are the only parts; it has no
actions. Use it where a tinted box would break reading: inside a document, a
thread, a tool result. On a page or in an overlay use `Alert`.

## Toasts

```tsx
successToast('Link copied', { compact: true });
errorToast('Could not copy the link');
const id = progressToast('Exporting 240 rows');
undoToast('Session archived', { undoLabel: 'Undo', onUndo: restore });
```

- **Wording** is owned by `kortix-brand` (`references/verbal/voice-and-tone.md`):
  the object first and the result in past tense ("Role created"), a failure
  as "Could not create the role", under 40 characters. No "Successfully", no
  "!", no "Please".
- **Never pass a raw `err.message` as the toast** (292 of 549 shipped
  `errorToast` calls do). Say what failed in product words. The raw text goes
  in `description` only when it helps the person act.
- `description` is for a second fact the person needs (23 of 403 success
  toasts have one). `actions: [{ label, onClick }]` takes at most one action.
  There is no `action` option, and `button` is legacy.
- `compact: true` for "Copied"-style confirmations.
- Long work: `progressToast` (returns an id; call it again with `id` to
  update), or `loadingToast(message, promise, { success: false })` when the
  result shows itself.
- A persistent toast is retracted with `dismissToast(id)` when its condition
  ends.
- Reversible removal: `undoToast`, not a `ConfirmDialog`.

## Badge, CountBadge, StatusDot

| The job | Use |
| --- | --- |
| The state of an object that is **not** the normal state (Disabled, Expired, Pending, Failed) | `Badge` with the tone variant |
| A count beside a label (a tab, a nav row, a menu item, a heading) | `CountBadge` |
| Live state before a name (online, running) | `StatusDot` |
| A role or a type in a table | Plain `text-muted-foreground` text in its own column |
| "New", "Beta", "Recommended" | At most one per screen, `Badge variant="new"` |
| Added and removed line counts | `DiffStat` |

- **Write `variant` on every `Badge`.** State: `success`, `warning`,
  `destructive`, `info`, `muted`. Neutral label: `secondary` (sentence case)
  or `outline`. `outline` draws no border despite its name.
- **Tone variants print uppercase mono; `secondary`, `outline`, `info` and
  `muted` print sentence case.** In one list use one family, so "EXPIRES
  SOON" does not sit beside "Revoked": `warning` with `destructive`, or
  `muted` with `info`.
- **Write no `size`.** `default`, `sm` and `xs` render the same. `tabular` is
  what `CountBadge` uses.
- **No `className`** for font, radius, case or border (113 of 248 shipped
  badges restyle). An icon inside a badge is forced to `0.75em`; most badges
  need none.
- **A badge is the exception in a list.** When every row would carry the same
  badge ("Active" on every key), show none and badge only the rows that
  differ. A column of badges is a column of text.
- A count is never a `Badge` (10 shipped ones are).
- Not for new code: `Tag` (raw palette colors), `StatusBadge` (use `Badge`),
  a hand-built `rounded-full border px-2` pill, a badge with a button inside.

## Empty, error and loading

| Where | Use |
| --- | --- |
| A settings or admin list with no rows | `SettingsEmpty`: one muted line in the list's own card |
| A full page or a main pane with nothing in it | `EmptyState size="sm"` |
| A small area (a table slot, a popover, a sidebar group, a sheet section) | One `text-sm text-muted-foreground` line. `EmptyState` always draws its art and `p-6 md:p-12` |
| A search or a filter with no match | One line: "No keys match your search" |
| A view failed to load | `ErrorState size="sm"` with `action` = Retry, `outline`, no size prop |
| A view is loading | `Skeleton` in the shape of the content |
| An action is running | `Loading` inside the button that started it |

```tsx
<SettingsEmpty>No API keys yet</SettingsEmpty>

<EmptyState
  size="sm"
  icon={KeyIcon}
  title="No API keys yet"
  description="Create a key to call the API from your own code."
  action={<Button variant="outline" onClick={create}>Create key</Button>}
/>
```

- Title: "No <plural> yet", or the filter case. Description: one sentence,
  at most 60 characters, that says what creating one does. Omit it when the
  title is enough.
- **One action at most, `outline`, no size prop.** When the page header already has
  the create button, the empty state has none.
- `SettingsEmpty` takes one sentence and an optional `action`. No icon, no
  second paragraph.
- `Skeleton` is already `rounded-lg`: pass only a height and a width. Draw
  the rows the content will have (three rows, not ten), inside the same card.
- `Loading` goes before the label in a button and replaces its leading icon.
  It sizes and inks itself: no `size-*`, no color. `Button` has no `loading`
  prop. A standalone `Loading` is for a pane with no known shape.
- Never: a spinner over a list that could be a skeleton, an empty state with
  two buttons, an `Alert` used as an empty state.

## Containers: box, rule or nothing

**Default: nothing.** A section is a small label and whitespace. A box is
earned by a list of rows.

| The content | Container |
| --- | --- |
| A page section | `SettingsSubsectionHeader` (or an `h3 text-sm font-medium`) and space. No box |
| A list of settings or of entities (keys, members, webhooks) | `SettingsRowGroup` of `SettingsRow`s, or `SETTINGS_ROW_GROUP_CLASS` on your own list |
| Tabular data | `Table`. It draws its own frame |
| A choice of tiles (templates, plans, providers) | `CardGroup` of `Card`s |
| A single picked object inside a form or a thread | `Item variant="outline"` or `variant="muted"` |
| Fields of a form | `FieldGroup`. No box |
| Facts under a title (owner, date, size) | `InlineMeta`, one line |

- **Never a box inside a box.** A `Table` inside a bordered card passes
  `containerClassName="rounded-none border-0 bg-transparent"`
  (`apps/web/src/components/iam/audit-tab.tsx`). An `Alert` or an `Item`
  inside a bordered div loses the div.
- **Never hand-roll the card:** no `rounded-lg border p-4`, no
  `bg-card border`, no copy of the settings-card classes (536 shipped
  strings do). Use the group, or no box.
- **Rows are split by the group's hairlines, never by gaps or by a border on
  each row.** Ten bordered rows read as ten cards.
- **No `Separator` between sections** (the rebuilt screens have 0). Space
  splits sections. A vertical `Separator` between two toolbar clusters is its
  only use. No `border-t` above a footer the primitive already rules.
- `Card` is transparent and borderless alone: do not add `border` or
  `shadow-*` to it. `SectionCard` is deprecated. `Section` is unused.
- No icon tile before a row or a heading unless every row is a different
  object with its own logo.

## Settings rows

```tsx
<SettingsRowGroup>
  <SettingsRow label="Require two-step sign-in" description="Applies at each member's next sign-in.">
    <Switch checked={on} onCheckedChange={setOn} />
  </SettingsRow>
  <SettingsRow label="Session timeout">
    <Select value={timeout} onValueChange={setTimeout}>…</Select>
  </SettingsRow>
</SettingsRowGroup>
```

- A row is a label, at most one `description` line, and one control at the
  right. The row draws its padding and type.
- **`description` is "for the rule that is not obvious"** (the primitive's
  words). A description that restates the label is deleted. Under 80
  characters. When every row in a group has one, cut the weakest half.
- Longer explanation is an info icon with a `HoverCard`, or a docs link in the
  page subtitle.
- The page is `SettingsPageHeader` (title, at most one subtitle, actions at
  the right), then groups under `SettingsSubsectionHeader`s. Recipe:
  [`recipes/settings-form.md`](recipes/settings-form.md).

## Fields

```tsx
<FieldGroup>
  <Field data-invalid={Boolean(error)}>
    <FieldLabel htmlFor={urlId}>Endpoint URL</FieldLabel>
    <Input id={urlId} value={url} onChange={(e) => setUrl(e.target.value)} aria-invalid={Boolean(error)} />
    {error ? <FieldDescription>{error}</FieldDescription> : null}
  </Field>
</FieldGroup>
```

- `Field` > `FieldLabel` > the control > optional `FieldDescription`. The gaps
  come from `Field` (`gap-3`) and `FieldGroup` (`gap-7`): add no `space-y-*`,
  no `mb-*`.
- `FieldLabel` is muted `text-sm font-medium` already. Do not restyle it, and
  do not use a bare `Label` plus a hand-spaced div for a form field.
- **`FieldDescription` is the exception** (35% of shipped fields have one):
  a format the person cannot guess ("One host per line"), or a consequence.
  Never a restatement of the label, never more than one sentence. A
  placeholder is an example value, not a second label.
- **The error replaces the description** in the same slot, with
  `data-invalid` on the `Field`. `data-invalid` already turns the text red:
  write no `text-destructive` and no `text-xs` on it. There is no `FieldError` part. Do not also
  toast it.
- "Optional" is muted text inside the label, not a badge. Mark the rare case:
  if most fields are optional, mark the required ones instead.
- Two short fields side by side: `grid grid-cols-2 gap-4`. `orientation`
  `horizontal` is for one switch or checkbox with its label. Never
  `variant="outline"` on a `Field`.

## Never

- An `Alert` that is always visible, two alerts stacked, an alert with an icon passed in, a primary button in an alert.
- A toast and an inline message for one event; a success toast for a result the control itself already shows; a raw error string as the toast.
- A `Badge` on every row, a `Badge` for a count, a `Badge` with `className` styling, a hand-built pill.
- `EmptyState` in a small area; an empty state with two buttons; a spinner where a skeleton fits.
- A bordered box inside a bordered box; a hand-rolled `rounded-* border p-*` card; a `Separator` between sections.
- A description under every row or every field; a helper line over 80 characters.
- `Tag`, `StatusBadge`, `SectionCard`, `SystemMessage` outside the session thread.
