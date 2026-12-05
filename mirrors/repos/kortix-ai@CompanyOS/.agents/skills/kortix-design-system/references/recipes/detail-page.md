# Recipe: a detail page

Part of [`kortix-design-system`](../../SKILL.md). Moved verbatim from the old single-file skill; section names are unchanged so existing citations still resolve.

## Recipe: a detail page

Example domain: one scheduled trigger.

```tsx
<div className="flex h-full min-h-0 flex-col">
  <ProjectPageHeader
    title="Weekly churn report"
    breadcrumb={
      <>
        <Link href={triggersHref} className="text-muted-foreground hover:text-foreground focus-visible:ring-ring shrink-0 rounded-sm text-sm outline-none focus-visible:ring-2">Triggers</Link>
        <CaretRightIcon className="text-muted-foreground size-3 shrink-0" aria-hidden />
      </>
    }
  >
    <Button size="sm" variant="secondary">Pause</Button>
    <Button size="sm"><PlayIcon />Run now</Button>
  </ProjectPageHeader>
  <Tabs defaultValue="runs" className="flex min-h-0 flex-1">
    <main className="flex min-w-0 flex-1 flex-col">
      {/* below lg: every rail fact, labelled, never clipped. It is page identity:
          it sits above the TabsList, under the header. */}
      <dl className="grid grid-cols-[4rem_minmax(0,1fr)_4rem_minmax(0,1fr)] gap-x-3 gap-y-1.5 border-b border-border px-3 py-3 text-sm lg:hidden">
        <dt className="text-muted-foreground">Status</dt><dd className="text-foreground truncate">Active</dd>
        <dt className="text-muted-foreground">Schedule</dt><dd className="text-muted-foreground truncate">Mondays 09:00</dd>
        …
      </dl>
      <TabsList type="underline" className="w-full justify-start gap-4 border-b border-border px-3">
        <TabsTrigger value="runs" className="w-fit flex-none gap-1.5 px-0">
          Runs
          <span className="inline-flex w-6 justify-end">
            {count != null ? <CountBadge count={count} /> : loading ? <Skeleton className="h-3 w-5 py-0 motion-reduce:animate-none" /> : <span className="text-muted-foreground text-xs">–</span>}
          </span>
        </TabsTrigger>
        …
      </TabsList>
      <TabsContent value="runs" className="min-h-0 flex-1 overflow-y-auto pt-4">{/* groups, see list-rows.md */}</TabsContent>
    </main>
    <aside className="hidden w-72 shrink-0 overflow-y-auto border-l border-border lg:block">
      <h2 className="text-muted-foreground flex h-9 items-center border-b border-border px-3 text-xs font-medium">Properties</h2>
      <DefinitionList className="px-3 py-3">
        <DefinitionRow label="Status" labelWidth={64}>
          {/* a word, no glyph: every rail value starts on one x */}
          <span className="text-foreground">Active</span>
        </DefinitionRow>
        <DefinitionRow label="Owner" labelWidth={64}><span className="text-muted-foreground">Ana Ruiz</span></DefinitionRow>
        <DefinitionRow label="Schedule" labelWidth={64}><span className="text-muted-foreground">Mondays 09:00</span></DefinitionRow>
        <DefinitionRow label="Repo" labelWidth={64}><span className="text-muted-foreground block font-mono text-xs leading-5 whitespace-normal [overflow-wrap:anywhere]">acme-analytics/warehouse-pipelines</span></DefinitionRow>
        <DefinitionRow label="Purpose" labelWidth={64}>
          <span className="text-muted-foreground block whitespace-normal break-words leading-snug">Posts churn by plan to #revenue</span>
        </DefinitionRow>
      </DefinitionList>
    </aside>
  </Tabs>
</div>
```

- The header is the identity. No icon tile, no `text-2xl` name, no
  description block in the body. A one-line purpose goes in the rail as a fact.
- The rail heading row has the tab bar's exact height (`h-9`, 33px, the height of
  `TabsList type="underline"` with no size) and the same
  `border-b`, so one hairline runs across the main column and the rail.
- **Rail geometry.** `w-72` rail, `px-3` (the page inset, so the rail adds
  no text edge), every `DefinitionRow` with
  `labelWidth={64}`: the value column is about 160px. Labels are one word of
  at most 8 characters. A status value is one word ("Running"); a count
  belongs in the tab, not in the status. **Rail and facts-grid values carry
  no glyph:** a glyph either pushes the text off the value edge (a third
  text start) or, hung outside, is clipped by `DefinitionRow`'s `truncate`.
  The status is its word, in name ink; the other values are meta ink. The value column
  holds about 22 characters of `text-sm` per line, so prose in the rail is
  at most 36 characters. **One order for the rail and the facts grid:**
  Status, Owner, Model, Repo, then the prose fact (Role or Purpose) last.
  Every rail value uses one 20px line box: identifiers are `font-mono text-xs
  leading-5`, so single-line rows sit on one pitch (±1px).
  Look at the screenshot: exactly 2 lines, no single-word last line, or
  shorten the data. The full text lives in Settings. Identifier values are `font-mono text-xs`. Read every rail value at 1440px with
  the real data: a clipped value is a defect.
- **Header actions follow state.** One eligibility function per object
  decides both which header buttons render and whether their handlers run:
  Active shows Pause + the primary action; Paused shows Resume + the primary
  action; Archived shows only Restore (no new work can be submitted, from the
  header, the empty state or a keyboard shortcut). An action that cannot
  apply is hidden, not disabled. When an action replaces itself (Pause →
  Resume), focus moves to the replacement; when it disappears (Archive),
  focus moves to the page `<h1>` (`tabIndex={-1}`).
- Below `lg`, a two-pair grid between the header and the tab bar carries
  every fact the rail shows, in the rail's exact order, with the same value
  treatments (status word in name ink, other values meta ink, mono
  identifiers): label in meta ink, two facts per line, pairs filled left to
  right, the prose fact last on its own line, so labels and values form
  columns. No fact is clipped and none is dropped; prose facts take a full
  line (`col-span-3` on the `dd`). Check it at 720px with the real values.
- **One frame on every tab.** Switching tabs never changes the header, the
  rail or the content edges. The rail stays on Settings and shows the saved
  values; it updates on save, not while typing.
- The tab bar stays put while the tab content scrolls: the `TabsList` sits
  outside the scroller, and each `TabsContent` is `min-h-0 flex-1
  overflow-y-auto`.
- Retry from an error goes back through the loading state, then loaded. It
  keeps every other URL parameter.
- Breadcrumb: every parent crumb is a real `Link` (`text-sm
  text-muted-foreground hover:text-foreground focus-visible:ring-2
  focus-visible:ring-ring`), never a `<span>`. The current page is the
  header's `<h1>`.
- Tabs: `TabsTrigger` takes `px-0` and the list `gap-4`, so the first label
  starts on the page inset and the underline is as wide as its label.
- The tab count stays mounted in every state with its last known count and
  the fixed `w-6 justify-end` slot, so "0" and "12" are one width and the tabs never
  shift.
