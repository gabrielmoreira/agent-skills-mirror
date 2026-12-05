# Test artifacts

Ready-made artifacts for trying the editors by hand. Open one of these instead of making a fresh one for each test.
There is a folder per type, a folder per artifact, and next to each artifact the script that builds it
(`<name>.gen.mjs`).

Build first (`npm run build`).

## The home page

```bash
npm run test-artifacts                    # serves the home page at http://127.0.0.1:4790/ (Ctrl+C stops it)
npm run test-artifacts -- --port 4800     # on another port
```

It runs a daemon of its own, with its home folder in `test-artifacts/.home/` (out of git), so your real Open Artifacts
library is left alone. Every artifact in this folder is in its library: the home page lists them, and a click opens
one in the Shell, where you can edit it, comment and share as usual. Rename, pin and delete on the home page change
only that library; deleting never deletes the folder, and the next start adds it back. A new artifact made in this
folder shows up at the next start.

## One artifact, without the daemon

To try one with its type's own CLI instead (the type server alone, the way an agent's skill opens it):

```bash
node test-artifacts/open.mjs                                  # lists the test artifacts
node test-artifacts/open.mjs whiteboard/elements              # opens one and prints its URL
node test-artifacts/open.mjs whiteboard/elements --stop       # stops its server
```

Stop it before opening the same artifact from the home page, so two servers don't write to one folder.
The home page and the standalone Data server both configure the local mock `sales` MCP connector for the Data fixtures.
To test replacing a CSV, open `data/sales-and-signups` and choose Sources → Monthly signups → File → Edit the file → Replace with a file. Pick `data/signups-replacement.csv`. The preview should show seven rows, ending with 310 signups and a single `Email, referral` field.

## Start over

Edits made on the page change the artifact's data (`db/` for dashboards and whiteboards, `sheet/` for spreadsheets). Close the editor
and stop its server before running the generator again. The generator replaces the data and runs the type's `check`.

```bash
node test-artifacts/whiteboard/elements.gen.mjs     # or: node test-artifacts/open.mjs whiteboard/elements --reset
node test-artifacts/sheets/sales.gen.mjs            # or: node test-artifacts/open.mjs sheets/sales --reset
node test-artifacts/slides/locks.gen.mjs
```

`git checkout -- test-artifacts/<path>` works too. After changing a script, run it and commit the result with it.

What the editor writes into the folder while it runs (`_agent/`, `history/`, `.artifact.json`, its own `.gitignore`)
stays out of git.

## What's here

| Path | What it has |
|---|---|
| `data/sales-and-signups` | CSV and JSON sources, a local mock MCP connector, regional revenue filters, charts, calculated totals and page links. The Support tab has a source that deliberately fails. |
| `data/saved-rows` | A form that saves team notes. Open it in two tabs to check that a new note appears in both and survives a reload. |
| `design/locks` | Locked and unlocked layers side by side: a locked heading, card, drawing (its shapes locked through the `<svg>`) and absolutely placed badge next to unlocked ones, a locked artboard, and a locked and an unlocked note. Try ⌘L, the lock in the selection bar, the outline's unlock buttons, and moving, resizing or deleting what is locked. |
| `motion/playback` | A five-second, two-scene film in the current format (`"prompt":"2"`: a plan and its runner in `shared.js`, the cards in `shared-1-kit.js`) with editable text, an animated SVG group, two palettes, a score of one `S.scene` per scene on the band's tracks and a captioned narration clip. Use it to try scrubbing, scene timing, layer edits, anchored comments and exports. |
| `motion/painted` | An eleven-second, two-scene film painted on FX backdrops: a valley at sunrise whose balloon and windmill are things with rows in Layers, and a sea of cloud drawn by a fragment shader, painted flat where WebGL is off. Its code is in `motion/painted-src/`, the same modules paint.md and shaders.md show. Use it to try backdrops, things in Layers, shaders, stills and exports. |
| `motion/entrances` | A twelve-second, five-scene film in the current format (`"prompt":"2"`): a plan and its runner in `shared.js`, `shared-1-kit.js` and `shared-2-scenery.js`, each scene coming on in a different way (cut, fade, push, a 0.8 s wipe, a 1 s iris) and a score of one `S.scene` per scene on the band's tracks. Use it to watch the entrances play, pull stills in the middle of one, and export. |
| `sheets/sales` | A three-row sales table with a total of 240 and a Summary tab that reads the total. Edit an amount to test recalculation, filter by region, or select `Sales!A1:B4` to insert a chart. |
| `slides/locks` | Locked and unlocked elements on one slide: unlocked text, a locked text box, a locked drawing, a locked shape under an unlocked one, and a 2×2 table; a second slide to page to. Try ⇧⌘L and the menu's Lock, deleting, dragging or selecting all with something locked, ⌘] and ⌥⌘], the table cell menu, and the Opacity field and slider. |
| `whiteboard/elements` | One of every element kind, style and option: the twelve shapes, hollow and stroked shapes, left-aligned text, notes and a sticker, arrows (labelled, dashed, two-headed, dot end, no head, with bends, free end), text in every size with wrapping and a placeholder, pen strokes, a table with fills and heat colours, an HTML embed you can vote in, link cards, a timer, pictures (linked and cropped) and an SVG drawing in each of the seven styles |
| `motion/titles` | A nine-second, three-scene film (`titles.gen.mjs`) with two titles a person wrote in `hand-titles.json` (one over the whole first scene, one on a plate for part of the second) and a `base.css` naming five colors with a part and three without. Use it to try Add title, moving titles on the picture and in their timeline row, start and end times, and the Theme tab's Colors rows, More colors and the Edited palette card. |
| `motion/bakery` | The bakery film of the motion reference's aspect-ratio page, nine seconds in two scenes, laid out in all four aspect ratios by its ratios module (`shared-2-ratios.js` sets `W.aspect` and moves the shots for the tall and portrait frames), with a second version, Night bake, in darker colours. Use it to try the strip above the stage, the side-by-side grid, duplicating, renaming and deleting versions, asking for another ratio, and `stills --version` / `--ratio`. |
| `motion/captions` | An eleven-second, three-scene film in the current format: a talking clip with four captions (one in Chinese) split into two scenes that share them, and a photo scene with a description, all three in the form the page writes for clips and photos, with a plan of them in `shared.js` and a `shared-1-kit.js`. Needs ffmpeg to rebuild. Use it to try Edit captions in the scene menu, the caption fields in Properties, the Captions row of the timeline, editing a caption on the paused picture, SRT or VTT files, and removing or adding photos. |
| `motion/laid` | A seven-second, two-scene film in the current format (a plan and its runner in `shared.js`, the cards in `shared-1-kit.js`) with things laid over its scenes: a video clip with its own sound in the first scene, a pointer shape in front, and behind the picture a photo, a shape and a short video. Use it to try Add shape, moving and resizing on the picture, the layer rows on the timeline, the layer card, and detaching the clip's sound and putting it back. Rebuild it with `node test-artifacts/motion/laid.gen.mjs` (needs ffmpeg). |
