# Recipe: an activity feed

Part of [`kortix-design-system`](../../SKILL.md). Moved verbatim from the old single-file skill; section names are unchanged so existing citations still resolve.

## Recipe: an activity feed

The same row and the same group header (without the caret: the slot stays,
empty). Example domain: a project's documents.

```tsx
<li className="relative flex h-11 items-center gap-3 px-3 transition-colors duration-fast hover:bg-hover">
  <span className={LEAD}>
    <PencilSimpleIcon className="text-muted-foreground size-4" />
  </span>
  <Link href={docHref} className="min-w-0 flex-1 truncate text-sm after:absolute after:inset-0">
    <span className="text-muted-foreground">Edited:</span>{' '}
    {/* routine event: object in meta ink; attention event (Failed, Asked for review): object in text-foreground */}
    <span className="text-muted-foreground">Pricing FAQ</span>
    {SEP}
    <span className="text-muted-foreground font-mono text-xs">rev 14</span>
    {/* a Finished event's context is <DiffStat additions={38} deletions={6} className="text-xs" /> */}
  </Link>
  <time className="text-muted-foreground w-16 shrink-0 text-right text-xs tabular-nums">09:14</time>
</li>
```

- **Every event glyph is meta ink.** Only a failure colors its glyph
  (`STATUS_TEXT.destructive`). "Started", "merged", "opened" are past events,
  not live states: never green, never the running glyph.
- **One type size per line:** the event phrase and the object are both
  `text-sm`; only a mono identifier is `text-xs`.
- **One grammar for every row:** `<event phrase>:` in meta ink, then the
  object's name, then ` · ` and one context fact. The colon keeps an
  imperative title from gluing onto the verb: "Moved to review: Pin the SDK
  in white-label apps", "PR opened: Bump the API client to 2.14", "Failed:
  Backport the webhook retry". Never "Merged Tag web 4.8.0…".
- **A closed vocabulary before the colon:** Started, Pushed, PR opened,
  Merged, Finished, Failed, Asked for review, Edited. A value (a duration, a
  count, a version) never goes in the phrase: it is the context fact after
  ` · `, or nothing. Consecutive events on one object within 10 minutes
  collapse into the later one.
- **A feed records state changes, not steps.** At most two events per
  object per day: its latest transition and, if different, its start.
  "Started" shows only for an object that is still running. Pushes fold into
  the next PR opened, Merged or Asked for review. At least half the rows are
  transitions (Asked for review, Merged, Finished, Failed).
- **An attention event** (Failed, Asked for review) writes its OBJECT name in
  name ink and keeps the phrase in meta ink, with the state glyph: the phrase
  repeats, the object does not. A routine event is all meta ink.
- **The context fact is the event's own artifact, never what the list row
  already shows:** `#4821` for PR opened, Merged and Asked for review, `+38
  −6` diff counters for Finished, the failing step for Failed ("e2e shard
  3"). A feed whose rows map 1:1 to list rows with the same fact is a defect.
  Drop a fact that repeats the event or the object ("Tagged web 4.8.0 ·
  v4.8.0"). Read each row aloud: a repeated word is a defect. At most one in three rows within each day group
  carries bright text, never two bright rows next to each other at the top;
  if the data breaks this, change the data. The failure must be the first
  thing the eye finds. Identifiers go after ` · `, never into the title.
  Capitalize acronyms in prose (API, PR); keep literal case in branch names
  and paths. An event that points to an object is a link, like a list row.
- Day groups (Today, Yesterday, Nov 19) use the group header with an empty
  leading slot. Rows under a day show a clock time.
