# The product look

Part of [`kortix-design-system`](../SKILL.md). Moved verbatim from the old single-file skill; section names are unchanged so existing citations still resolve.

## The product look: read this before you lay out anything

Kortix product UI is a quiet, persistent system, not a set of pretty
one-offs. The look comes from discipline that repeats on every screen, not
from decoration. When a recipe in [`recipes/`](recipes/) covers your screen, copy its structure
and classes (never its example data). When a later section of this file
disagrees with this one, this section wins.

## Measure in real pixels

Kortix sets `--spacing: 0.23rem`: one spacing step is 3.68px, not 4px. Every
size class is 8% smaller than stock Tailwind. Measured: `h-8` 29px, `h-10`
37px, `h-11` 40px, `h-12` 44px, `w-5` 18px, `w-16` 59px, `w-28` 103px,
`w-32` 118px, `w-36` 132px, `w-72` 265px. `text-xs` is 13px, about 7px per
character. Size a column from these numbers, never from a stock-Tailwind
habit.

## The ten laws

1. **Dense inside, calm outside.** Rows are compact (`text-sm` names, `text-xs`
   meta, `h-11` rows). The space between blocks is large and empty. Never
   compensate for a thin page with a big centered column, a hero title or
   padding.
2. **Hierarchy from ink and size, not from color, boxes or weight.** Three ink
   roles, nothing else:
   - **Name ink:** `text-foreground`, `font-normal`. Field values, and the
     names of rows that need attention (Needs review, Failed) or are
     selected. A live row is marked by its glyph, not by bright text.
   - **Title ink:** `text-foreground font-medium`. The page `<h1>`, a section
     heading, the selected row's name. At most one per row.
   - **Meta ink:** `text-muted-foreground`. Everything else: labels,
     timestamps, counts, context, descriptions, people, branches, durations.
     Meta ink is the default. Bright text is the exception: at most about a
     third of the visible names. **A row in a live or resting group
     (Running, Done, Archived) and a routine feed event write their name in
     meta ink too**, at the same size and geometry: the eye goes
     to the live work first. **Rail values are meta ink too**, except the
     status word: the rail is reference, not work.
   No `font-semibold` in product chrome below a detail-view title. No opacity
   on text (`text-foreground/60`).
3. **Edges are hairlines, not fills.** A group, a section and a list are
   separated by `border-border` 1px rules or by space. Never a filled bar
   (`bg-muted`) as a group header. Never a bordered panel around bordered
   inputs. Never a card per row. Count the nested boxes: more than one
   outline around any piece of text is a defect.
4. **Color only means state.** Hue appears only on a state glyph for a live
   or attention state (running, needs review, failed) and on diff counters,
   from `STATUS_TEXT` in `@kortix/ui/status`. A resting state (done, idle,
   archived) is meta ink: ten green checks down a list are noise, and the
   group header already says "Done". A person, a model, a trigger, an event
   type and a count never carry a hue. **No `UserAvatar` in product chrome
   outside a participant stack and a comment author:** its fill is a hashed
   hue. A person in a row, a rail or a field is their name in the ink the
   slot prescribes. Diff counters are the `DiffStat` primitive (`@kortix/ui/status`,
   `<DiffStat additions={38} deletions={6} className="text-xs" />`), never
   hand-built spans. The
   checked `Switch` is the one accent outside status; it is the primitive's,
   never restyle it.
   **An agent's name carries its pixel mark everywhere it appears** (page
   title, breadcrumb, agent rows, pickers): `AgentMark` from
   `@kortix/ui/internal/components/agent-mark`, `size={14}`, `shrink-0`,
   `gap-1.5` before the name. It is the agent's face, not a decoration; rail
   and facts-grid values still carry no glyph.
   **An object's own state words differ from its children's.** An agent or a
   trigger is Active, Paused or Archived; Running, Needs review and Done are
   the words of its sessions or runs. Never label the parent "Running", and
   a parent and its children never share a glyph or a hue: in a list
   row, the parent's Active is a `size-2 rounded-full bg-current` dot in meta
   ink (it is the normal state, not news; the rail shows only the word), Paused is `PauseCircleIcon` and Archived is
   `ArchiveIcon`, both in meta ink. `CircleDashedIcon` in
   `STATUS_TEXT.success` belongs to a child that runs now; green on a page
   means "running" and nothing else (diff counters aside).
5. **One grid per page.** One horizontal inset for every row, group header,
   tab bar and section on the page: `px-3`, the same as the page header. One
   row height per list. **One leading slot** (`flex w-5 shrink-0
   justify-center` plus the row's `gap-3`) on every row AND every header,
   so all text starts on one x. A header with no caret keeps the slot empty.
   Trailing columns have fixed widths, so values line up down the page.
   Every list on every tab of one page uses the same row. **A page has exactly
   two text edges:** chrome text (breadcrumb, tab labels, settings labels)
   starts on the inset (`px-3`, 11px), and list text (group headers, row
   names) starts on the inset plus the leading slot (about 40px). Measure the
   breadcrumb, the first tab label and a row name at 1440px: a third x value
   is a defect.
6. **The name owns the row.** The name column keeps at least half the row at
   every width. At most three trailing columns (an actor, and for objects
   that run, the duration and the relative end time). At most ONE secondary
   fact sits inline after the name (a branch or an ID, never a duration), in
   meta ink. Columns appear by the list's own width, never truncating at the
   same time as the name: the inline fact from `@xl/list` (576px), the
   people column from `@3xl/list` (768px). The name is `max-w-full shrink-0
   truncate`, so the fact gives up its space first.
   Identifiers (branches, repo slugs, IDs, paths) are `font-mono text-xs
   text-muted-foreground` on every surface: rows, feed context, rail, facts
   line. Never sans in one place and mono in another. Every row of one list
   carries the same inline fact or none. What hides below `lg` stays reachable
   on the row's destination. Never two columns from one fact (a duration and
   "12 minutes ago"), and never two facts in one column: a time column holds
   one value type in one format on every row. For objects that run (sessions,
   runs) it is the duration: elapsed time for a live row (`42m`), the final
   run length for an ended row (`22m`), `tabular-nums`; the exact start and
   end times are in its `InlineMetaTime` hint. For objects that do not run
   (docs, spaces) it is the relative time of the last change (`6m ago`).
   Never mix `8m` and `6m ago` in one column. An actor column holds actors only: a
   person's name, or an automation with a `size-3.5` meta-ink glyph before its
   name (`ClockIcon` Schedule, `WebhooksLogoIcon` Webhook), so the two kinds
   read apart. The cell is `flex items-center gap-1.5` with a `size-3.5
   shrink-0` slot on every row (an empty `<span>` for a person), so the text
   of the column starts on one x. A trailing column is as wide as its longest realistic
   value: the people column is `w-36` (132px): after its `size-3.5` slot and
   `gap-1.5` it holds about 16 characters of `text-xs`. Render the longest
   name in your data and confirm it has no ellipsis. A value that is not
   a person in a people column is one word ("Schedule", "Webhook"). A name
   that truncates at 1440px is a defect. **Nothing in the rail or the facts
   grid truncates:** prose wraps (`whitespace-normal break-words`) and
   identifiers wrap too (`font-mono text-xs whitespace-normal
   [overflow-wrap:anywhere]`). Only list rows truncate.
7. **Say it once.** The page header names the page. The body never repeats the
   name as a big heading with a description under it. A row never repeats its
   group (under a "Yesterday" header a row shows `09:14`, not "yesterday").
   No title over description over title. One sentence per empty state, at
   most 60 characters, so it fits 2 lines in `EmptyState size="sm"`.
8. **States keep the shape.** Loading draws the loaded layout in `Skeleton`
   ([`recipes/four-states.md`](recipes/four-states.md)): same group headers, same row height, every column slot at
   its width. Counts and tabs stay mounted in every state and keep their
   width, so nothing shifts. On a first load nothing is known: a count is a
   `Skeleton` in the count's slot and a fact that comes from the list is a
   `Skeleton` too; never an invented value. **A tab's count slot never
   unmounts:** the trigger holds a fixed `inline-flex w-6 justify-end`
   slot; loaded puts `CountBadge` in it, loading a `Skeleton h-3 w-5 py-0`,
   and error the last known `CountBadge`, or a meta-ink `–` on a first-load
   error (the slot keeps its width and the underline ends at a glyph, never
   at blank space). Tab labels sit at the same x in all four states. Creating an
   object from any state shows the loaded list with the new row and the new
   count before the success toast. Empty and error states sit in the
   list area.
9. **Real data, specific copy.** Specific names, real identifiers, clock
   times. Copy is short and declarative, with no filler and no trailing period
   on titles. When a side panel shows one object, its row is the open row
   (`bg-active`, name in title ink); a page with no side panel has no open
   row. Copy that names an object reads it from the current data, so a
   rename updates it. Acronyms are uppercase in every string, mock titles
   included (API, CI, PR, SDK). State words keep their label case in prose
   ("Moved to Done"). An error names the user-level cause and what still
   works ("Release Captain keeps running its sessions."),
   never a status code or a retry count.
10. **Motion is feedback, not decoration.** Hover is a color change
    (`transition-colors duration-fast`). Lists appear at once. Nothing on a
    product page animates on load.

## Page width: by page type

| Page type | Content frame |
| --- | --- |
| List page (spaces, sessions, triggers, an inbox) | Full width of the pane, rows `px-3`, no `max-w-*`. A centered column truncates names and wastes 40% of the screen. |
| Detail page (a trigger, a goal, a space, an agent) | Full width: main column `min-w-0 flex-1` + a properties rail `w-72 border-l` at `lg:`. The work gets the width; the facts sit in the rail. |
| A settings tab inside a detail page | Left-aligned on the page inset: `w-full max-w-2xl px-3 pt-6 pb-16`, the rail stays. No `mx-auto`, no `py-10`. |
| A standalone settings page, a customize section | `mx-auto w-full max-w-2xl px-4 py-10` (the shell under "Layout & responsiveness" in [`page-layout.md`](page-layout.md)). |

The content of a list or detail page starts directly under the header row:
the tab bar or the first group header is the next line.

## Leading glyphs: one style, one glyph per state

Every leading glyph is a Phosphor icon at `size-4` in the `w-5` slot, at the
global weight (never a `weight` prop). One fixed glyph per state, never a
per-row pattern or seed:

| State | Glyph | Ink |
| --- | --- | --- |
| Running, live | `CircleDashedIcon` | `STATUS_TEXT.success` |
| Needs review, awaiting you | `GitPullRequestIcon` (code) or `EyeIcon` (anything else) | `STATUS_TEXT.warning` |
| Failed | `XCircleIcon` | `STATUS_TEXT.destructive` |
| Queued, idle | `CircleIcon` | meta ink |
| Done | `CheckCircleIcon` | meta ink |

**Feed events have a closed glyph table** (all `size-4`, meta ink unless a
colour is given):

| Event | Glyph |
| --- | --- |
| Started | `PlayIcon` |
| PR opened | `GitPullRequestIcon` |
| Asked for review | `GitPullRequestIcon` in `STATUS_TEXT.warning` |
| Merged | `GitMergeIcon` |
| Finished | `CheckCircleIcon` |
| Failed | `XCircleIcon` in `STATUS_TEXT.destructive` |
| Edited | `PencilSimpleIcon` |

Never `GitBranchIcon` for a PR event.

**One glyph, one ink, one meaning, on the whole page.** A state glyph keeps
its state ink everywhere it appears, list or feed: "Asked for review" in the
feed is the Needs review glyph in `STATUS_TEXT.warning`. No other event
borrows a state glyph outside the table above. **One hue, one meaning:**
blue is the checked `Switch` ("on") and nothing else on a page; orange is
"awaiting you"; green is "running"; red is "failed".
`ArrowSquareOutIcon` means "opens outside the app" and nothing else. List every glyph across all tabs before you hand back; each maps
to exactly one meaning.

`SolidCheckIcon` is the completion confirmation that swaps in after an action
(copy → copied); it is not a row state. `SessionDotMatrix` marks live work in
the session view, not in a list's leading slot.
