# Recipe: the four states of a list

Part of [`kortix-design-system`](../../SKILL.md). Moved verbatim from the old single-file skill; section names are unchanged so existing citations still resolve.

## Recipe: the four states of a list

Column captions are labels, not data: the first skeleton group header shows
them as real meta-ink text in their slots, exactly as loaded; only the group
name and count are `Skeleton`. `Skeleton` has a built-in `py-4`: every bar
passes `py-0` or the bar is 30px tall, and `motion-reduce:animate-none` (it pulses forever otherwise). Each bar sits in the slot of the column it stands for. Draw every group
the list always shows (`GROUP_ORDER`): on a refresh, with each group's last
known count of rows; on a first load, three rows each. Title bars at three
widths, and a count bar in each group header.

```tsx
{state === 'loading' ? (
  <section aria-busy className="w-full min-w-0 space-y-6">
    {GROUP_ORDER.map((group) => ( // inside <section className="space-y-6">
    <div key={group}>
      <div className="flex h-8 items-center gap-3 border-b border-border px-3">
        <span className={LEAD}><CaretDownIcon className="text-muted-foreground size-3" /></span>
        <Skeleton className="h-3 w-20 py-0" />
        <Skeleton className="h-3 w-4 py-0" />
      </div>
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex h-11 items-center gap-3 px-3">
          <span className={LEAD}><Skeleton className="size-4 rounded-full py-0" /></span>
          <span className="flex min-w-0 flex-1 items-center gap-2">
            <Skeleton className={cn('h-3 py-0', ['w-64', 'w-80', 'w-48'][i])} />
            <Skeleton className="hidden h-3 w-24 py-0 @xl/list:block" />
          </span>
          <span className="hidden w-36 shrink-0 items-center gap-1.5 @3xl/list:flex"><span className="size-3.5 shrink-0" /><Skeleton className="h-3 w-20 py-0" /></span>
          <span className="flex w-14 shrink-0 justify-end"><Skeleton className="h-3 w-10 py-0" /></span>
          <span className="flex w-16 shrink-0 justify-end"><Skeleton className="h-3 w-12 py-0" /></span>
        </div>
      ))}
    </div>
    ))}
  </section>
) : state === 'error' ? (
  <ErrorState size="sm" className="py-16" title="Could not load runs" description="Weekly churn report keeps firing on schedule." action={<Button variant="outline" size="sm" onClick={retry}>Try again</Button>} />
) : runs.length === 0 ? (
  <EmptyState size="sm" className="py-16" media={<EmptyArt icon={ClockIcon} />} title="No runs yet" description="Runs appear here after you press Run now." />
) : (
  groups
)}
```

- Count every empty and error sentence AFTER substituting the longest real
  object name: over 60 characters, drop the name. "Work already running on
  Release Captain continues in the background." is 68 characters, 3 lines,
  a defect. The empty sentence names the committed action that creates the
  first object (sending the task), not the button that opens a composer.
- Empty copy: one sentence of at most 60 characters. When the header shows
  the primary action, the empty state has no button and the sentence names
  that action ("Runs appear here after you press Run now."); otherwise it
  says when objects appear ("Runs appear here after the schedule fires.").
  No noun appears twice in the sentence, counting the quoted button label:
  with a "New task" button, "Sessions appear here after you start a task."
  is right; "Start the first task with New task." is a defect. It carries `Button variant="outline"
  size="sm"` only when the header has no primary action. Two identical calls
  to action on one screen are a defect. Every action that creates an object adds it to
  the list and updates the count, in every state.
- Error copy: a title with no period and one meta sentence of at most 12
  words that adds what the title does not: the consequence or what still
  works. Its subject is the object, never a pronoun ("Their sessions…"). It
  never promises that a retry succeeds. First-load error (no rows on
  screen): "Weekly churn report keeps firing on schedule." Refresh error
  with last-known rows still shown: "These runs may be out of date." Never
  call a list stale when no list is drawn. Never a sentence that
  restates the title ("The runs did not arrive"), never "Something went wrong".
- The list area is one panel that stays mounted across loading, error and
  loaded, with `aria-busy` while loading. Each tab owns its own panel ref;
  Retry moves focus to the panel of the tab that retried (`tabIndex={-1}`)
  the moment it is pressed, because the button it came from unmounts.
- Each tab writes its own error sentence about its own object. Never one sentence copied across
  tabs.
- A route that cannot draw its shell yet uses `ProjectPendingScreen` as its
  `Suspense` fallback, never `null` (a blank page).
- An async button keeps its width: one fixed `size-4 shrink-0` slot holds the
  glyph, and `Loading` swaps into that slot while pending. While a `Modal`
  submits, Cancel is `disabled`, the corner close is hidden
  (`showCloseButton={!pending}`) and `onOpenChange` ignores a close.
- A state forced by the URL (`?state=`) is read with `useSearchParams()`.
  When retry or creation leaves that state, remove only `state`
  (`router.replace(…, { scroll: false })`) and keep every other parameter.
- A date-grouped feed's skeleton reuses the last known group and row counts;
  on a first load, the same three groups as the list.
- Mock data is one moment and one fixture: every tab reads the same objects.
  A feed event agrees with the list (a failed run sits in the Failed group);
  an empty list means an empty feed too.
- Empty and error sit at the top of the list area (`py-16`), not centered in
  the viewport.

## Loading pattern (canonical)

**Every in-flight spinner is `Loading` from `loading.tsx`. There are no exceptions and no second spinner in this codebase.** The component ships its own rotate/dash animation, so it never needs `animate-spin`.

**No icon is ever a spinner.** Not `CircleNotchIcon`, not `SpinnerIcon`, not `SpinnerGapIcon`, not any other Phosphor glyph, whatever it is aliased to (`Loader`, `Loader2`, `IconLoader`, …). If you catch yourself writing `animate-spin` on an icon, the answer is `Loading`. `kortix-icons.ts` deliberately exports **no** loader icon so the semantic layer can't offer you one.

```tsx
import Loading from '@kortix/ui/loading';

// Button pending (replaces the action icon). No size class: the Button sizes both.
<Button disabled={pending}>
  {pending ? <Loading /> : <PlusIcon />}
  Save
</Button>

// Section header action
<Button size="sm" variant="secondary" disabled={pending}>
  {pending ? <Loading /> : <PlusIcon />}
  New
</Button>

// Inline / modal submit
{pending ? <Loading /> : null}
```

Page-level loading is **`ProjectPendingScreen`** (the pulsing Kortix mark), not a skeleton (D4h). Use **`Skeleton`** only for a local element whose final shape is known (a field, a logo tile). Use **`Loading`** for active async operations (submit, fetch-in-button, mutation pending). For session-scoped work, such as an approve or deny button while a decision saves, use `SessionDotMatrix` (D4f). Never flash a fallback that the real content then replaces.

## Search + loading + empty flow

Standard content block (`agents-page.tsx` pattern):

```tsx
<div className="space-y-4">
  <InputGroupSearch>…<InputGroupSearchInput size="sm" />…</InputGroupSearch>
  {isLoading ? (
    <div className="space-y-1">{/* Skeleton h-7 rounded-md × 5 */}</div>
  ) : isError ? (
    <ErrorState size="sm" action={<Button variant="outline" size="sm">Retry</Button>} />
  ) : items.length === 0 ? (
    <EmptyState size="sm" action={…} />
  ) : (
  /* list */
  )}
</div>
```
