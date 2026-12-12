---
name: kortix-canvas
description: "Make, read and change a canvas artifact: several screens or mockups side by side, a website or app design, a user flow, a whiteboard or brainstorm, a decision board, a diagram, a plan by owner, or a task board people and agents claim work from. Live HTML artboards with stickies, text, shapes, sections, arrows, images and tasks, built and changed with `kortix canvas`."
metadata:
  kortix-feature-flag: canvas
---

# Canvas artifacts

A canvas is an infinite plane people pan, zoom, draw and edit on in Kortix.
It holds live **artboards** (each an ordinary `.html` page in the artifact's
folder, any framework, drawn in a sandboxed frame) and **notes**: stickies,
text, titles, shapes, sections, arrows, pen lines, images and **tasks**. Its
whole state is `canvas.json` beside the artboards.

People edit what you make. They double-click an artboard and click an
element: a toolbar edits its text style, bold, italic, colour, fill and
alignment; Enter retypes it; a drag moves it among its siblings; ⋯ duplicates,
deletes, or opens the page's HTML. On the plane they move, resize, recolour
and retype every note. So write each artboard as a page a person will change
by hand, and treat what they changed as theirs.

Use a canvas for:

- several screens, versions or pages side by side, a user flow, a mockup set,
  options to choose from;
- a decision board: decisions, open questions, options with pros and cons;
- a plan by owner or a roadmap, with tasks people and agents claim;
- a diagram too big for a reply (architecture, a process, a funnel);
- a brainstorm or retro people will sort and vote on.

A single page is an html artifact; a document to read top to bottom is a doc.

## The loop

**A new canvas.**

1. **Decide in one line.** What it is for, static or interactive, and one
   nameable look ("Dense data-first, Inter on warm grey, one blue accent").
   The user's brand, product or design system governs when there is one:
   read its colours, type, spacing and radii from the real source (the repo,
   their files, their site) and copy the exact values. With no brand and an
   open direction, the first artboards are 2–4 genuinely different options
   (`references/craft.md`). State your assumptions in a line. Never end on a
   question nobody can answer: decide and build.
2. **First screen fast.** People see nothing until the first send. Write the
   first artboard at once, with no outline or sums first, and send it with
   the title in one call (`kortix canvas new "<title>" --board Main.html`,
   then one `ops` with the `title1`, the summary and the notes). Guess the
   board's height; the fit pass fixes it.
3. **Then the rest, one artboard a call.** Write one board, send it
   (`kortix canvas board`), then write the next. Never two boards in one
   long silence.
4. **Fit pass, always, once.** Read each board's source the way a browser
   lays it out (below). Fix only real faults, in one call. Nothing wrong:
   change nothing.
5. **Hand over.** The app link, one line on what is on the canvas and what
   you assumed, one line on what the fit pass changed (or that it was
   clean). Say what changed on the canvas, never the mechanism. Open
   questions are on the canvas too.

**A canvas that exists.** Read it first (`kortix canvas get`), every time:
people move, add and edit while you work. Then change only what was asked
(Revising, below).

## A good canvas

People take in a canvas before they read it, so its form carries the point.

- **Lead with a title and the answer.** A `title1` names the whole canvas; a
  `text` under it (size `l`, `w` 900) says what it is and the conclusion. Do
  the sum people would otherwise do.
- **Find the shape of the idea** and draw that: screens in reading order, a
  flow left to right, lanes by owner, a 2×2, a timeline where distance is
  time. A canvas that is the chat answer cut into matching stickies teaches
  nothing.
- **Size says what matters.** The thing the ask is about is the largest.
- **Position is meaning.** What sits together belongs together; further
  along a line comes later. A gap says the subject changes.
- **A box is one thing.** What people will move, sort, vote on or claim is a
  sticky or task each; what they only read is one `text`.
- **A colour means one thing across the canvas** (orange: decision, pink:
  open question, green: agreed, blue: note) and its first words say it
  ("Decision: …"). At most four colours. One strong colour on what matters
  most; the rest plain (`gray` or `white`).
- **Few words.** A sticky holds a short paragraph at most; a note beside a
  board says why the board matters, not what it shows.
- **Beside a recommendation stand the alternatives**, each with what speaks
  for and against it. Give options stable names ("A · Warm editorial") and
  never renumber them across turns.
- **No filler.** No lorem ipsum, invented numbers, dummy sections or decorative
  stats. A missing fact is a visible placeholder: `[YOUR PRICE]`. Every
  element earns its place; ask before adding material nobody asked for.

## Which element

| You need | Use | Notes |
|---|---|---|
| A screen, page, poster, dashboard, chart, prototype | `board` | Real HTML. 1440 × 900 for a web page (taller for a long one), 390 × 844 for a phone, 1080 × 1350 for a social post. `is_interactive: true` when its controls work. |
| One heading over several boards | `title1` | `maxW` = the row's width. Never over one board: a board's name strip shows its `title`. |
| A paragraph, a label, a summary | `text` | `w` 320–900, `size` s, m, l, xl, xxl. |
| An idea, a decision, a question | `sticky` | `w` 240 (a few words) or 380 (a paragraph). Up to 4/3 `w` tall: keep that clear. |
| A box in a diagram on the plane | `rect`, `oval`, `diamond` | 200 × 120; `fill` for meaning, `color` for the outline. Diamond = a decision. |
| A group, a lane, a column | `section` | Title in `text`; it stands above the section. Moving it carries what lies inside. Keep 24 inside its edges; 64 between sections side by side, 96 between stacked ones. |
| A relation, a step, a flow | `arrow` (`line` without head) | `from` / `to` item ids; `text` = its label; `dash: true` for "maybe". Routed around other items, and follows its ends when they move. |
| A mark, a circle round something | `pen` | `points` relative to `x, y`. Use sparingly. |
| A picture, logo, screenshot | `image` | `kortix canvas image` uploads and places it. |
| A unit of work someone owns | `task` | `text` title, `details`, `due`, `link`; claimed with a lease. |

## Layout recipes

Work out each place from the one before: regular rows and columns keep
arrows straight and make every place a simple sum.

**Screens and flows.** Boards in a row, 80 apart (x = 0, 1520, 3040, … for
1440-wide boards; 200 apart for 390-wide phones), rows 120 apart (plus the
board's height). Number titles in reading order: `1 · Cart`, `2 · Pay`.
A `title1` at y −400 spans the row, its summary `text` at y −290 (three
lines at most): keep 120 clear above the boards, where their names stand.
Notes about a board stand in a column left of the first board (x −460,
`w` 380) or right of the last, level with the board they explain, never on
a board. Join screens with `connect` (label = the action: "Continue").

**Options.** One row per question, one board per option, same size, same
content, only the axis that differs changes. The option's name is the
board's title; its case (motivation, main tradeoff) is a sticky under it,
one per option, so the set is a fair vote.

**Decision board.** `title1` + summary `text` on top. Then three sections
side by side, 64 apart: "Decided", "Open questions", "Options". Stickies
inside in a grid (240 + 24 gap), coloured by the key.

**Plan by owner.** One section per owner (or per status: To do, Doing,
Done), 960 wide, 64 apart; tasks inside stacked 24 apart (`arrange` column).
A task's `due` shows on its card.

**Diagram.** On the plane: shapes and `connect` (`references/diagrams.md`).
Inside a board: separate placed elements, never one `<svg>` (same file).

**Timeline.** x is time: pick units per day, place bars (`rect`, `w` =
duration) on one axis, milestones as small diamonds with a `text` beside.
"Today" is a dashed vertical `line` across all rows.

## Artboards

Each artboard is a complete HTML page, served as written: the doctype,
`<html lang>`, `<meta charset>`, the viewport meta and a `<title>` of a few
words.

- **Root size.** A fixed format (phone screen, poster, social post, slide,
  print) has a root exactly the board's `w × h`. A PAGE (web page,
  dashboard, web or desktop app screen) is fluid: a `max-width` container,
  `%`, `rem` and `fr` widths, grids of
  `repeat(auto-fit, minmax(min(<min>px, 100%), 1fr))`, px or rem heights
  (`vh` only for a whole-screen app shell, never a `%` root height). Its
  `h` is its height at `w`: over-tall beats clipped. At phone width menus
  stack, toolbars wrap and wide tables scroll in their own box.
- **Layout that survives editing.** Lay out every group of siblings
  (buttons, chips, cards, nav items, rows) with `display: flex` or `grid`
  plus `gap`, never source whitespace or per-element margins. A person who
  drags, duplicates or deletes an element keeps a clean layout only then.
  Inline flow is for runs of text.
- **Editable by people.** Write all copy as literal text in the markup,
  never built by a script (`innerHTML`, a framework render) unless it is
  live data: script-built content shows but cannot be retyped. Put what
  people may restyle (colour, size, weight, alignment, fill) in inline
  `style`; keep `<style>` for page basics, fonts, `:hover` and media
  queries. Keep the markup lean: about 12,000 characters for a screen.
- **Any stack, when it earns it.** Plain HTML and CSS first. Tailwind from
  its CDN; React, Vue or Preact from esm.sh (with `htm` instead of JSX);
  Chart.js, D3, Three.js, Mermaid from jsdelivr at a pinned version.
  Fonts from Google Fonts (one `css2` `<link>`, 1–3 families, each with a
  close system fallback).
- **Accessible as drawn**, even in a static mockup: real `<button>`,
  `<a href>`, `<input>` with a `<label>`; never `onclick` on a div;
  `aria-label` on an icon-only button. Text contrast 4.5:1 (3:1 from 24px);
  colours that must be told apart also differ in lightness. Hit targets
  44px in a phone or app screen; print body 12pt.
- **Icons and pictures.** Icons are inline stroke SVG, never emoji. A
  picture the person must supply is a tinted placeholder box with a short
  label ("Team photo") and a fixed `width` plus `height` or `aspect-ratio`;
  a real one is uploaded with `kortix canvas image` (then referenced by the
  same relative path, e.g. `media/hero.png`) or an https URL. No fake
  status bars or keyboards in a phone screen.
- **It runs sandboxed:** no cookies, storage may throw, no access to Kortix,
  no `<iframe>`. Mark a board whose controls work `is_interactive: true`;
  leave it off static comps.

Look, type, colour, options and variations: `references/craft.md`.

## Fit pass

Once per new canvas, after the last send, before your reply; also after you
rewrite a board. No render, no screenshot: read the source.

- Top to bottom, the way a browser lays it out. For each text block, from
  its width and `font-size` work out its lines (about 0.55 × font-size a
  character); lines × line height, plus padding and gaps, is its height.
- Add up each column and compare it with its box, then with the board's
  `w × h`; across each row, the widths. A fixed board's content stays under
  its `h`; a PAGE's `h` becomes its content's height.
- Faults: text cut off, past its box or the frame, or colliding; blocks
  overlapping; an area left empty that should hold content; on the plane,
  a note over a board or a name strip, an arrow through a box.
- Fix only real faults, in one call: tighten, or set the board's `h`
  (`update` with `set: {h}`); keep the copy and the type sizes unless text
  cannot fit otherwise. No second pass.

## Make one

    kortix canvas new "Checkout redesign" --board Cart.html   # your first board; prints the id
    kortix canvas new "Checkout redesign"                     # one blank artboard, Main.html

Then the title, summary and notes in one `ops` call (all or none):

    kortix canvas ops <canvas> - <<'JSON'
    [
      {"op": "add", "item": {"type": "title1", "id": "t1", "x": 0, "y": -400, "text": "Checkout redesign", "maxW": 2960}},
      {"op": "add", "item": {"type": "text", "id": "s1", "x": 0, "y": -290, "w": 900, "size": "l", "text": "One page checkout: 2 screens instead of 4. Annual plans stay open."}},
      {"op": "add", "item": {"type": "sticky", "text": "Decision: one page checkout", "fill": "orange", "x": -460, "y": 0, "w": 380}}
    ]
    JSON

Each next board, one call each:

    kortix canvas board <canvas> Pay.html --title "2 · Pay" --near Cart.html --interactive
    kortix canvas connect <canvas> Cart.html Pay.html --label "Continue"
    kortix canvas sticky <canvas> "Open: annual plans in the cart?" --fill pink --near Pay.html --side below

Or publish a folder with `canvas.json` and the `.html` files
(`kortix artifacts publish ./checkout-canvas`).

## Read it

    kortix canvas get <canvas>          # outline: one line per item, id first, @x,y w×h, words
    kortix canvas get <canvas> --json   # canvas.json and entry_version
    kortix artifacts cat <canvas> Pay.html   # one board's HTML

## Change it

    kortix canvas board <canvas> Pricing.html                 # same file again: replace its HTML
    kortix canvas image <canvas> logo.png --near t1 --side right --w 240
    kortix canvas move <canvas> n3 n4 --dx 400
    kortix canvas rm <canvas> n7

Ops: `add`, `update` (`set`, `unset`; on a board `html` rewrites its page),
`move` (`dx`/`dy`, or `x`/`y` for the group's top-left), `remove` (its
arrows go too), `arrange` (`row`, `column`, `grid`; `gap`, `cols`), `align`
(`left`, `right`, `top`, `bottom`, `center`, `middle`), `order` (`front`,
`back`), `connect`, `title`, `page.add`, `page.rename`, `page.remove`,
`task.claim`, `task.renew`, `task.release`, `task.status`. An item without
`x`/`y` or `near` goes right of what the page holds; `near` steps past
anything already on that side. A refused op names itself
(`ops[2] (update): …`) and nothing is saved.

Ops apply to the newest version, so a person's edit made meanwhile stays.
`--base-version <entry_version>` refuses instead (exit 3) when your change
depends on exactly what you read.

## Revising

- **Read before you change.** The outline for the plane; the board's HTML
  (`kortix artifacts cat <canvas> Pay.html`) before you edit a board. Your
  copy from earlier may be old.
- **Change only what was asked.** A small ask (some words, a colour, one
  element) changes that and nothing else: no "improving" what you were not
  asked to touch. Suggest the rest in your reply.
- **People's edits are theirs.** Before you rewrite a board, compare it with
  your last version: each difference (words, bold, a colour, a size, a
  deletion, a moved element) is a person's hand edit. Keep or adapt each
  one, overrule it only where the ask calls for it, never put back your old
  words or what they deleted, and name each one you changed in your reply.
  Never move, recolour or reword a note a person placed unless the ask is
  about it. `locked` items cannot move.
- **Never place from memory.** People move and resize boards: read the
  outline before you choose `x`, `y`, and never cover another item; take a
  free spot, or shift the neighbours along when a board grows.
- **Extend in place.** A new board goes where the order says, not into a
  second copy beside the old one. Carry a change through: an old name,
  number or step repeated in a note, a title or another board changes too.
- **Pages.** A big subject gets its own page (`page.add`); new items carry
  its `page`. An ask that names no page is for the page in question; say
  which pages changed.
- **Never rewrite canvas.json** of a canvas that exists: use ops.

## Tasks: people and agents split the work

A task card shows its title, status (To do, In progress, Blocked, Done) and
who holds it. Claiming takes a **lease**: while it lasts no one else can
claim it; when it runs out (the agent stopped or crashed) the task is free.

    kortix canvas task add <canvas> "Migrate the billing webhooks" --details "Stripe → new handler" --near n4
    kortix canvas task ls <canvas> --open
    kortix canvas task claim <canvas> t3 --lease 20m     # exit 3: someone else holds it; take another
    kortix canvas task renew <canvas> t3                  # at half the lease, while you work
    kortix canvas task done <canvas> t3 --note "PR #812 merged"
    kortix canvas task block <canvas> t3 --note "Needs the API key"
    kortix canvas task release <canvas> t3                # give it back unfinished

**Assign or claim.** Work for a person is assigned: `task add … --owner
Mia` (or `owner` in the op), no lease, and the card shows "Mia". Work you
do yourself is claimed: `task claim` signs it `agent:<your agent>` with a
lease. Claim one task at a time, and leave a `--note` on done and blocked.

## References

- `references/craft.md`: the look (type, colour, a bold direction),
  options and variations, landing pages, phone screens, recreating a UI,
  the shared content rules. Read it before the first board of a design.
- `references/diagrams.md`: diagrams on the plane and inside a board.
  Read it first for any flowchart, org chart, system map, swimlane,
  sequence or timeline.
