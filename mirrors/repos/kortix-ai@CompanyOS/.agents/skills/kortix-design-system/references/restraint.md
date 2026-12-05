# Clean, not crowded

Part of [`kortix-design-system`](../SKILL.md). Read it before you build a
surface. Do "The delete pass" before you say the surface is done.

A crowded screen is rarely made of wrong components. Each part is correct
alone, and there are too many parts: a box around every group, an icon and a
description on every row, three buttons where one does the job, an alert that
explains the page. The Kortix bar is calm and quiet: flat surfaces, one filled
button for the one main action, hierarchy from weight and gray, and space
between groups. **A surface is finished when you cannot remove anything else.**

## The shape of a calm surface

Name, then the thing, then at most one action.

| Surface | It has | It does not have |
| --- | --- | --- |
| A page | A title, at most one subtitle line, the content. One primary action in the header. | An intro paragraph, an alert that describes the page, a second tab bar |
| A section | A small label (`Label`, `SettingsSubsectionHeader`), then one group of rows | A description under the label, an icon beside it, a box around the group's box |
| A row | A name, at most one short line, and one control or one value at the right | A leading icon tile, a badge that repeats a column, resting action buttons |
| A modal | A title, at most one description line, the fields, Cancel and the action | A heading in the body, boxed sections, a third footer button |
| A sheet | A title, the content in one scroller, a footer only while editing | A Close button at the bottom, cards per section, a sideways scrollbar |
| A menu | Rows. A separator before a destructive row. | A title that repeats the trigger, a separator between every row, a description per row |

## The budget

A surface is a page, one overlay (modal, sheet, popover, menu) or one panel.
Count on each surface alone. Every number comes from a rule the owner gave on
a real screen, or from the screens rebuilt in `apps/web/src/components/iam/`
and `apps/web/src/features/workspace/settings/` (all inside this budget).

| Count | Budget | When you are over |
| --- | --- | --- |
| Primary buttons (`variant="default"` or no variant) | 1 per surface. 0 is normal. | The others become `outline` or `secondary`, or move into one `⋯` menu |
| Visible actions in a page or panel header | 2 buttons and one `⋯` menu | Keep the action used on most visits. Fold the rest into the `⋯` `DropdownMenu`. A menu that would hold one item is a visible button instead |
| Resting buttons on a list row | 0 | Hover actions at `size="icon-xs"`, or one `⋯` |
| Footer buttons in a modal or a sheet | 2: Cancel and the action | A third action is a row in the body or a `⋯` in the header |
| Close controls on an overlay | 1: the `×` the overlay draws itself | Delete the Close button. Cancel exists only when there is something to discard |
| Outlines around any one word | 1 | Delete the inner box. A group on a page, never a card in a card |
| Bordered boxes inside a modal, sheet or popover | 1 level: one group of rows | The overlay is the box. Separate with space and a `Label` |
| Helper lines | Page: 1 subtitle. Section: 0. Row: 1. Field: 0 unless the label cannot say it | Delete it, or put it behind an info icon ([`patterns.md`](patterns.md), section 3) |
| Length of a helper line | One line, at most 80 characters (60 in an empty state) | Rewrite it. A longer rule belongs in the docs |
| Alerts and callouts | 1 per surface, only for a condition the person must act on | Delete it. A description is not an alert |
| Tab bars | 1 per surface | The second level is a filter: a `Select`, or `xs` tabs in the list toolbar |
| Badges | 1 per row, only for a state of that object that can change | Meta text. A count is a `CountBadge` |
| Glyphs | Only four jobs: an icon-only button, a state, a leading slot that every row shares, a menu row (all rows or none) | Delete the icon on a title, a section label, a modal title, a field label, a tab |
| Separators | Between groups. A menu holds at most 2 | Space |
| Uppercase tracked labels | 0 | `Label` or `SettingsSubsectionHeader` |
| Text sizes on a surface | 3: `text-xs`, `text-sm`, one title size | Use ink (foreground, muted) before a new size |
| Weights above normal | `font-medium` only, plus `font-semibold` on a detail-view title | Use ink |
| Fields in a modal | 6 | A sheet, or a page |
| Hues | One per live or attention state | Ink |

## Measure it

```bash
node .agents/skills/kortix-design-system/scripts/clutter.mjs <the .tsx files you changed>
```

It prints one line per surface in each file: the in-flow JSX of each component,
and each `ModalContent`, `SheetContent`, `PopoverContent` and menu.

- `ok` means the surface is inside the budget. The numbers in brackets
  (buttons, helper lines, badges, loose glyphs) have no budget: judge them in
  the delete pass.
- `OVER` names the count and the lines. Read those lines. Cut, or fold into a
  `⋯` menu. If the surface needs it (two branches of one `if`, a wizard step),
  say so in the handoff.
- `--all` prints every count for every surface.
- The script reads one file at a time. A page built from five files gets five
  reports: add the counts yourself. It reads JSX with a tolerant scanner, so
  a computed `variant={…}` is listed, not judged.
- Exit `0` inside the budget, `1` over it, `2` when a file cannot be read.

## The delete pass

Do it on the built surface, in this order. For each element ask the question.
If the answer is "nothing", delete the element and look again.

1. **Each helper line:** what does it say that its label does not? A line that
   repeats the label in more words says nothing.
2. **Each icon:** which state does it show, or which icon-only control does it
   name? An icon that decorates a word says nothing.
3. **Each box:** is this content already inside an outline? Then the box adds
   a second outline. Keep the outer one.
4. **Each button:** is it the one action of this surface? If not, do most
   visits use it? If not, it goes into the `⋯` menu.
5. **Each badge:** is it a state of this object that can change? A type, a
   plan name or a count is not.
6. **Each separator:** does a heading or a gap already divide here?
7. **Each heading inside an overlay:** does it repeat the overlay's title?
8. **Each tooltip:** is the control icon-only? A button that shows words needs
   no `Hint`.
9. **Each alert:** must the person do something? If not, it is page copy, and
   page copy is one subtitle line.
10. **Each tab:** would a filter or one longer page do the same job?

Then run `clutter.mjs` again and re-read the surface at 720px wide.

## Rationalization table

| Thought | Reality |
| --- | --- |
| "An icon makes the row scannable" | Twelve icons make twelve things to scan. The name is the scan target. |
| "A description helps a new user" | It costs a line on every later visit. One subtitle on the page, or an info icon. |
| "A card groups it clearly" | Space and a label group it. The card adds an outline around an outline. |
| "Both actions are important" | One is done on most visits. That one is the filled button. |
| "A Close button is safer" | The `×` and Escape already close it. Two ways out read as two different actions. |
| "A badge shows what kind it is" | Kind is a column or meta text. A badge is a state. |
| "An alert makes sure they read it" | People skip a permanent alert by the second visit. |
| "The sheet has room, I can add more" | A sheet is one task in one scroller. Room is the point. |
| "It looks empty" | Empty is the look. Do not fill a thin page with a hero, tiles or a centered column. |
