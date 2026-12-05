# Recipe: list rows with groups

Part of [`kortix-design-system`](../../SKILL.md). Moved verbatim from the old single-file skill; section names are unchanged so existing citations still resolve.

## Recipe: list rows with groups

Example domain: the runs of a scheduled trigger. Copy the structure, not the
words.

```tsx
const LEAD = 'flex w-5 shrink-0 justify-center';
// The one separator, used in rows, feeds and facts. No spaces or flex gap around it.
const SEP = <span aria-hidden className="text-muted-foreground px-1.5">·</span>;

// The list fills the main column: <div className="@container/list w-full min-w-0 space-y-6">{groups}</div>
// No max-w-*: every hairline in the main column spans the tab bar's width, up to the rail.
<section>
  <div className="flex h-8 items-center gap-3 border-b border-border px-3 text-xs">
    {/* the toggle is only caret + name + count; column captions sit outside it */}
    <button
      type="button"
      onClick={toggle}
      aria-expanded={open}
      className="group/toggle flex h-full min-w-0 flex-1 items-center gap-3 self-stretch text-left"
    >
      <span className={LEAD}>
        <CaretDownIcon className={cn('text-muted-foreground size-3', !open && '-rotate-90')} />
      </span>
      <span className="text-foreground font-medium">Failed</span>
      <span className="text-muted-foreground tabular-nums">2</span>
    </button>
    {/* first group only: captions in the value slots */}
    {/* the caption carries the value's glyph slot, so its text starts on the values' x */}
    <span className="text-muted-foreground hidden w-36 shrink-0 items-center gap-1.5 @3xl/list:flex"><span className="size-3.5 shrink-0" />Started by</span>
    <span className="text-muted-foreground w-14 shrink-0 text-right">Duration</span>
    <span className="text-muted-foreground w-16 shrink-0 text-right">Ended</span>
  </div>
  {open ? (
    <ul>
      <li className="relative flex h-11 items-center gap-3 px-3 transition-colors duration-fast hover:bg-hover">
        <span className={LEAD}>
          <XCircleIcon className={cn('size-4', STATUS_TEXT.destructive)} />
        </span>
        {/* no gap-*: SEP's px-1.5 is the only space around the dot */}
        <Link href={runHref(run.id)} className="flex min-w-0 flex-1 items-baseline outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-ring">
          {/* name ink only for attention groups (Needs review, Failed); meta ink for live and resting groups */}
          {/* the name never shrinks below its text; the fact takes what is left */}
          <span className="text-foreground max-w-full shrink-0 truncate text-sm">Post the weekly churn report to #revenue</span>
          <span className="text-muted-foreground hidden min-w-0 truncate font-mono text-xs @xl/list:inline">
            {SEP}run_8f2c41
          </span>
        </Link>
        <span className="text-muted-foreground hidden w-36 shrink-0 items-center gap-1.5 text-xs @3xl/list:flex">
          <ClockIcon className="size-3.5 shrink-0" />{/* a person gets <span className="size-3.5 shrink-0" /> */}
          <span className="truncate">Schedule</span>
        </span>
        <span className="text-muted-foreground w-14 shrink-0 text-right text-xs tabular-nums">2m 14s</span>
        <span className="text-muted-foreground w-16 shrink-0 text-right text-xs tabular-nums">
          {/* relative z-10 lifts the hint trigger above the stretched link; the hint shows the exact time */}
          <span className="relative z-10"><InlineMetaTime date={run.endedAt}>14m ago</InlineMetaTime></span>
        </span>
      </li>
    </ul>
  ) : null}
</section>
```

- Every row of an object list is one link (`after:absolute after:inset-0`)
  with the hover fill, so the whole row is clickable and keyboard focusable.
  In mock code, link to the route the object would have
  (`/projects/<id>/runs/<run_id>`). A row menu (⋯) is a sibling with
  `relative z-10`, see "List page rows" in [`page-layout.md`](../page-layout.md). The row whose object is open
  beside the list shows `bg-active` and its name in title ink.
- Rows inside a group have no divider: the 40px rhythm and the hover fill
  separate them. Only the group header (`border-b border-border`) and the
  pane edges draw a hairline. A rule every 40px reads as ruled paper.
- Rows sort by the group's time column: a live group by longest elapsed
  first, every other group by most recent change first.
- The people column shows whenever the list itself is at least 48rem wide
  (`hidden @3xl/list:flex`), decided by the list's width, not the viewport.
- The first group header carries the trailing column captions ("Started
  by", "Duration", "Ended") in meta ink, in the same slots as the row values,
  outside the toggle button (a caption is not a control). Later group headers
  leave the slots empty. A caption's text starts on the same x as its
  values' text (measure: more than 1px off is a defect).
- **A cell never states something false.** A live row's "Ended" cell is a
  meta-ink `–` with `aria-label="Still running"`; its elapsed time is already
  in Duration. Never "now", never "running". Read every cell aloud with its
  caption ("Ended: now"): a false sentence is a defect.
- The group name is `text-foreground font-medium` inside an `h2` that names
  the group's `<section aria-labelledby>`; the caret, the count and the
  captions are meta ink. Each value cell carries its caption for screen
  readers (`<span className="sr-only">Duration </span>`).
- A row has one Tab stop: its link. At most one hint per row is focusable,
  and it holds every exact time (started and ended) in one `Hint`.
- Creating an object expands its group, scrolls the new row into view
  (`scrollIntoView({ block: 'nearest' })`), focuses its link, and only then
  calls `successToast`.
- The time column holds one value type (law 6). Rows sort by it: a live
  group by longest elapsed first, other groups by most recent end first.
- Group order is the order of urgency: the group that waits on the user
  first (Needs review, Failed), the live group second (Running), resting
  groups last (Done, Archived). Only the attention group uses name ink.
- A collapsed group keeps its header. A group with no rows is not drawn.
- Group counts are bare `tabular-nums` meta text. `CountBadge` is for a tab
  or a nav item, not a group header.
