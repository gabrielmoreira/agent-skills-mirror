---
name: kortix-slides
description: "Build or edit a slide deck: slides, a deck, a presentation, a pitch deck, a keynote, a talk, a board or investor deck, a .pptx or PowerPoint file, or 'turn this into slides'. Writes one editable HTML deck (kortix-deck v1) in any style the user names or the brand they give, checks and renders it, exports a PDF and an editable PowerPoint (.pptx) file, and publishes it to the Library as a slides artifact that people edit, present and download."
metadata:
  kortix-feature-flag: artifact_feature_flag
---

<skill name="kortix-slides">

<overview>
A Kortix deck is one HTML file, `index.html`, in the `kortix-deck` v1 format.
It is the source of truth. People open it in the Kortix deck editor, change
text, move things, present it and download it as PowerPoint or PDF. You
write it slide by slide, publishing the folder as one artifact of kind
`slides` after each slide so the person sees it grow, then check it with
`scripts/deck.ts`, look at every slide, export, and publish it once more.

Read before you write:

- `references/format.md`: the file format. Binding.
- `references/layouts.md`: the layout CSS and 14 layouts, plus charts.
- `references/styles.md`: 10 complete styles and how to derive a new one.

The tool is `scripts/deck.ts` in the folder that holds this SKILL.md
(usually `/opt/kortix/managed-skills/kortix-slides`):

    DECK=/opt/kortix/managed-skills/kortix-slides/scripts/deck.ts
    bun $DECK validate index.html
</overview>

<when>
Use this skill for every new deck and for every change to a Kortix deck.
A user who attaches a `.pptx` and asks to change it: rebuild it as a
Kortix deck with this skill (keep its content, order, notes and look), and
say so in one line. Build it in a new `decks/<slug>` folder and publish
it without `--id`: the result is a new slides artifact. Never write into
the `.pptx` file's own artifact folder. A publish keeps an existing
artifact's entry, so that artifact still opens the `.pptx`.
</when>

<workflow>
Do the steps in order. Do not skip the plan or the look.

**1. Gather.** Find the facts before the slides: the user's files, the
workspace, the data they named. Use real numbers with units, dates and
sources. Label an estimate as an estimate. Never invent a number, a quote,
a customer or a logo. If a fact is missing and it changes the story, ask.
Else write the slide with a clear `[to confirm]` marker and say so.

**2. Plan the story.** Write the outline before any HTML:

| # | Layout | Title (the assertion) | Evidence | Note |
|---|---|---|---|---|
| 1 | title | Retention will carry next year's growth | — | the three decisions |
| 2 | big-number | Small-account churn cost $1.4M in Q3 | billing, Q3 | twice the fix |

- One idea per slide. The title is a full-sentence assertion that the slide
  proves ("Churn doubled after May"), not a topic ("Churn").
- Read the titles alone, top to bottom: they must tell the whole story.
- Shape: the answer or the ask first, then the evidence, then the decision.
  For a pitch: problem, insight, solution, proof, market, model, team, ask.
- Length: as many slides as the story needs. 6–12 for most decks. A 5-minute
  talk is 5–7 slides.
- Use at least 5 different layouts in a deck of 8 or more. Never one layout
  three times in a row. Use `section` only in decks of 12 or more.

**3. Pick the style.** Read `references/styles.md`.
- The user names a style or a mood: take the closest named style and
  change it to match. Any style is possible: change the variables, the
  fonts and one motif.
- The user gives a brand guide, a deck, a site or a logo: derive the style
  from it (colors, fonts, logo, one motif). Put the logo in `assets/`.
- Else pick for the audience. Tell the user which style you used in one
  line of your reply.

**4. Write the deck, one slide at a time, in view.** The person watches
the deck grow beside the chat: publish after the first slide, then after
every slide you add. Make a folder, `decks/<slug>/`, with `index.html`
and `assets/`. Follow `references/format.md` exactly:
- `<style id="deck-theme">`: the layout CSS from `layouts.md`, then the
  style CSS.
- One `<section class="slide l-<layout>">` per row of the outline, built from
  the layout's HTML in `layouts.md`. New random ids for every slide and
  element.
- Speaker notes on every slide: what to say, 2–4 sentences, plus the
  source of each number.
- Charts as inline SVG (`layouts.md`, "Charts"), drawn from the real data.
- Images in `assets/`, with `alt` text, in a
  `<div class="media" data-kind="image">` wrapper. No remote images.
- No scripts.

The loop:

a. Write `index.html` with the theme and the first slide only. Validate it
   (step 5) and fix every `error`. Publish it (the step 8 command, before any
   export), then hand over its app link with `show` once. It opens beside
   the chat.

b. Add the next slide to the same `index.html`. Validate, fix every
   `error`, and run the same `publish` command on the same folder. It saves
   a new version of the same artifact, and the open deck shows the new
   slide. Do not `show` it again.

c. Repeat b until every slide of the outline is in the deck. One slide per
   publish: never write the whole deck first and publish once at the end.
   Warnings can wait for step 5; errors cannot.

If a publish refuses with `version_conflict`, the person edited the deck
while you built it and that slide was not saved: pull it (step 9), add the
refused slide again to the pulled file, and publish again. Keep the person's
edits; never drop a slide of the outline.

**5. Validate.** After every slide (step 4) and once on the whole deck:

    bun $DECK validate decks/<slug>/index.html

It checks: the format, unique ids, notes on every slide, text past the slide
edge or out of its box, text under 18px, text contrast under 4.5:1 (3:1 at
40px and up), images that do not load, scripts. Fix every `error`. Read
every `warn` and fix it unless it is on purpose (a full-bleed image).
A `note` names text on an image or gradient: check it in the render.
Run it again until it prints `OK`.

**6. Look at every slide.**

    bun $DECK render decks/<slug>/index.html

It writes one PNG per slide to `decks/<slug>/.render/`. Open and look at
each one. Fix and render again when you see:
- text that wraps badly: one word alone on a line, a title over 3 lines,
- a slide that is crowded, or a large empty area that looks unplanned,
- elements that do not align to the same left edge,
- a chart that is hard to read, or whose key bar is not the accent,
- two slides in a row that look the same,
- a slide that does not look like it belongs to the deck.

**7. Export.**

    bun $DECK export decks/<slug>/index.html --pdf --pptx

It writes `<Title>.pdf` (one page per slide, skipped slides left out) and
`<Title>.pptx` beside `index.html`. The `.pptx` uses the deck editor's
mapping: text stays editable text, tables stay tables, pictures and shapes
stay native; charts, SVG and gradients become pictures. Speaker notes are
kept and skipped slides are left out. A line "warning: N part(s) could not
be drawn" means those parts are missing from the `.pptx`: render the slide
and check it. If the tool exits 2 because it has no network for its
one-time install of `pptxgenjs`, look for the PDF: it is written first, so
it exists when `--pdf` was given and its line was printed. Then publish
without the `.pptx`; people download PowerPoint from the deck editor.

**8. Publish.** One artifact, kind `slides`, holding the whole folder:
`index.html`, `assets/`, `<Title>.pdf` and `<Title>.pptx`.
The `.render/` folder is not uploaded (dot folders are skipped).

    kortix artifacts publish decks/<slug> --kind slides --title "Q3 board review" --description "Why retention, not acquisition, carries next year's growth."

Use the same command for the first slide (step 4a), for every added slide
(step 4b) and for this last publish with the exports: the same folder
always saves into the same artifact. Fixes from steps 5–6 publish the
same way. `index.html` is the entry; the other files are its downloads.
Follow the `kortix-artifacts` skill for the title, sharing and visibility.
Reply with the app link and one sentence. Do not paste the slides into the
chat.

**9. Revise.** Edit the same `index.html` (see "Editing" in
`references/format.md`), run steps 5–7 again, and run the same `publish`
command on the same folder: it saves into the same artifact and the link
stays. If it refuses with `version_conflict`, a person saved since: run
`kortix artifacts pull <id> decks/<slug>`, apply your change to the pulled
`index.html`, and publish with `--id <id> --base-version <entry_version>`.
A request sent from the deck editor ends with a context block (`scope:`,
`slide:`, `elements:`): change only what it names, keep every other
`data-slide` and `data-el` id and byte, and keep `<template data-comments>`
unchanged.

When the `<title>` changes, the export files get a new name. Before you
export, delete the old `<Old title>.pdf` and `<Old title>.pptx` from
`decks/<slug>/`. A publish only adds and overwrites files: it does not remove
the old ones from the artifact. Run `kortix artifacts info <id>` to get the
artifact's path in Files; in a session that folder is under `/drives`
(usually `/drives/me/Artifacts/...`). Delete the two old files there too,
then publish. The artifact must hold one `.pdf` and at most one `.pptx`.
</workflow>

<design>
The bar: a deck a good designer would present without changes.

- **Type does the work.** Big, clear hierarchy: title, then one supporting
  line, then the evidence. Use the theme's `.ts-*` styles only. Body text
  uses the theme's `.ts-body`; never under 28px. Captions and labels are
  never under 18px.
- **Space.** Keep the theme's padding. Leave at least a third of a content
  slide empty. Cut words before you shrink type. Over 40 words of body text
  on a slide means it is two slides or a note.
- **One accent.** The accent marks the one thing to see: the key number,
  the bar that matters, the recommended option. Everything else is neutral.
- **Data.** Show the number that proves the title. A `big-number` slide
  for one figure, a chart for a trend or a comparison, a `summary-table` for
  up to 6 rows. Every number has a unit, a period and a source (caption or
  note). Bars start at zero.
- **Variety with one system.** Different layouts, same margins, same type
  styles, same colors. One motif from the style, repeated.
- **Real content.** No lorem ipsum, no "Add your point", no stock filler
  photos, no decorative icons, no emoji. An image must show the thing the
  slide talks about.
- **Avoid:** a line under every title, cards inside cards, centered body
  text, all-caps paragraphs, drop shadows, a "Thank you" or "Questions?"
  closing slide (close on the decision or the one line to remember).
</design>

<commands>
| Command | Does |
|---|---|
| `bun $DECK validate <index.html> [--json]` | checks the deck; exit 0 = no errors, 1 = errors |
| `bun $DECK render <index.html> [--out <dir>] [--scale 0.5] [--slide <id or n>]` | one PNG per slide (default `.render/` beside the deck) |
| `bun $DECK export <index.html> [--pdf] [--pptx] [--out <dir>]` | `<Title>.pdf` and/or `<Title>.pptx` beside the deck |
| `kortix artifacts publish <folder> --kind slides --title "<name>"` | publish or update the deck artifact |
| `kortix artifacts pull <id> <folder>` | get the current deck to edit |

The tool loads `index.html` in headless Chromium with JavaScript off. The
`--pptx` export serves the deck folder on 127.0.0.1 and runs the editor's
measure code on a sanitized copy of the deck (no deck scripts run). It uses
the box's Chromium, `playwright-core` 1.60.0 and, for `--pptx`, `pptxgenjs`
4.0.1: the copies baked into the image (`/opt/kortix/playwright-core`,
`/opt/kortix/pptxgenjs`), else private copies in `~/.cache/kortix-slides`
and `~/.cache/kortix-slides-pptxgenjs` that it installs once (this needs
network; offline it exits 2 and says what to do). `scripts/vendor/` holds
copies of the deck editor's export code: never edit them. Set
`KORTIX_SLIDES_CHROMIUM` to use another Chromium binary.
`KORTIX_SLIDES_CACHE=<dir>` moves both private copies:
`<dir>` holds `playwright-core` and `<dir>-pptxgenjs` holds `pptxgenjs`.
</commands>

</skill>
