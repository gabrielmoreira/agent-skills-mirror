# Recipe: a settings form

Part of [`kortix-design-system`](../../SKILL.md). Rewritten from the shipped settings panes; the heading is unchanged so existing citations still resolve.

## Recipe: a settings form

Label on the left, control on the right, consecutive rows in one bordered
group with hairlines between them. The primitives are
`packages/ui/src/primitives/settings-row.tsx` (`SettingsRowGroup`,
`SettingsRow`) and `settings-subsection-header.tsx`. The shipped references are
`apps/web/src/features/workspace/settings/tabs/preferences-tab.tsx`,
`apps/web/src/features/accounts/settings/branding-tab.tsx` and
`apps/web/src/features/workspace/settings/tabs/account-deletion-section.tsx`.

```tsx
<div className="mx-auto w-full max-w-2xl space-y-8">
  <SettingsSectionHeader title="Preferences" description="How Kortix looks and behaves for you." />

  <SettingsRowGroup>
    {/* A select: 29px, no size prop, a fixed width. */}
    <SettingsRow label="Language" description="The language of menus and messages.">
      <Select value={locale} onValueChange={(value) => setLocale(value as Locale)}>
        <SelectTrigger aria-label="Language" className="w-48">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>…</SelectContent>
      </Select>
    </SettingsRow>

    {/* A switch: the description says the effect when on. */}
    <SettingsRow label="Reduce motion" description="Turns off non-essential animation.">
      <Switch checked={reduceMotion} onCheckedChange={setReduceMotion} aria-label="Reduce motion" />
    </SettingsRow>
  </SettingsRowGroup>

  <section className="space-y-3">
    <SettingsSubsectionHeader title="Branding" />
    <form onSubmit={save}>
      <SettingsRowGroup>
        {/* A field and its button: both 29px, no size props. */}
        <SettingsRow label={<label htmlFor="app-name">App name</label>} description="Up to 40 characters.">
          <Input id="app-name" className="w-48" value={name} disabled={saving} onChange={(e) => setName(e.target.value)} />
          <Button type="submit" variant="secondary" disabled={!canSave || saving}>
            {saving ? <Loading /> : null}
            Save
          </Button>
        </SettingsRow>
      </SettingsRowGroup>
    </form>
  </section>

  <section className="space-y-3">
    <SettingsSubsectionHeader title="Danger zone" />
    <SettingsRowGroup>
      {/* Only a button: 29px, no size prop. The opener is red text, not a filled button. */}
      <SettingsRow label="Delete workspace" description="Removes every project, session and file.">
        <Button
          variant="ghost"
          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
          onClick={() => setConfirmOpen(true)}
        >
          Delete workspace
        </Button>
      </SettingsRow>
    </SettingsRowGroup>
  </section>
</div>
```

### Controls in a row

- **A row with a field or a select is 29px.** `Input`, `SelectTrigger` and the
  `Button` beside them take **no size prop**. Give the field a width
  (`w-48`); never a height. An icon-only button beside them is `size="icon"`,
  29px.
- **A row with only a button is 29px too:** `Button` with no size prop, so
  every row of a group has one control height. `secondary` for an action
  (Keep my account), `outline` for Retry, and the red `ghost` opener for a
  destructive action.
- **A switch** sits alone in the control slot. Its row's description states
  the effect when on, in words the label does not use, at most 40 characters
  ("Waits for your approval to merge"). If it would repeat the label, omit it.
- **The label** is sentence case, no trailing colon, one line of at most 24
  characters. It never wraps.
- **Do not copy** the `SettingsRow` JSDoc example (`Input className="h-8 w-56"`):
  it writes a height by hand. See [`../controls.md`](../controls.md).
- **A long text value** (a `Textarea`, a list editor) is not a row. Give it
  its own `Field`, with `FieldLabel` above a full-width `Textarea`, under a
  `SettingsSubsectionHeader`. `Textarea` autosizes; set its floor with the
  `minHeight` prop, not a `min-h-*` class.

### Structure

- **The page title** is `SettingsSectionHeader` in a pane, `SettingsTabHeader`
  in a customize settings tab, or `SettingsPageHeader` on a Workspace settings
  page (its column is `SETTINGS_PAGE_COLUMN_CLASS`). A form's child is
  `max-w-2xl`. Blocks are `space-y-8` apart.
- **A section** is `SettingsSubsectionHeader` over one `SettingsRowGroup`,
  wrapped in `space-y-3`. Its `action` slot holds a `Button variant="secondary"`
  with no size prop (Add key, Reset). A section has at least two rows; a single
  setting joins the section above it. Two exceptions: Danger zone (always the
  last section), and a one-field form with its own Save (Branding above).
- **No panel around the group and no card per row.** The group is the one
  card (`SETTINGS_ROW_GROUP_CLASS` in `settings-row.tsx`). From `sm` it hangs
  `-mx-4` into the gutter, so every row label starts on the page title's
  text edge. Never nest it in a `Card` and never cancel the hang.
- **An empty list** in a settings section is `SettingsEmpty` (one muted line,
  an optional `action`), not `EmptyState`.

### Saving

- **One field:** its Save button sits in its row, after the field
  (`branding-tab.tsx`).
- **Several fields:** the draft lives in the component that owns the tabs,
  above `TabsContent`, so switching tabs and back keeps unsaved edits. Save is
  an `ActionBar` in an `ActionBarDock`. The dock and the ⌘S binding exist only
  while the form tab is active.
- While Save runs, the form is locked (`<fieldset disabled={saving}>`), so no
  edit made during the save is overwritten by the saved copy.
- An invalid field says so where it is: `aria-invalid` on the control and a
  `FieldDescription` in `text-xs text-destructive` linked by
  `aria-describedby` ("Name is required"). A disabled Save with no visible
  reason is a defect.

### Danger zone

- One `SettingsRow` per destructive action. The label names the action
  ("Delete workspace"); the description says what it removes.
- The opener is `Button variant="ghost"`, no size prop, with
  `className="text-destructive hover:bg-destructive/10 hover:text-destructive"`.
  The weight belongs to the confirmation, not to the opener.
- It opens a `ConfirmDialog` with `confirmVariant="destructive"`. Deleting a
  named container (a workspace) opens `TypeToConfirmDialog` with
  `confirmPhrase` set to its name instead, as `general-tab.tsx` does. The
  consequence sentence goes in that dialog. The solid `destructive` button
  lives only inside it.
- No red panel, no red border, no red heading.
