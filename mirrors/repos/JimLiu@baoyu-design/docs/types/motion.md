# Motion

[中文](motion.zh-CN.md) · [All artifact types](../artifact-types.md)

**Motion** creates short animated films—explainers, product promos, launch clips, UI walkthroughs, title sequences, and animated GIFs—built as deterministic HTML, CSS, and JavaScript scenes drawn as a pure function of time `t` over painted, lit sets, backed by small JSON documents (`db/`). One film can hold several versions and play in several aspect ratios.

> **When NOT to use Motion:** Don't use it when a human presenter wants to step through static slides at their own pace (use [Slides](slides.md)) or for static marketing graphics (use [Design](design.md)).

## Key features

- **Deterministic time-driven scenes**: Each scene (`modules/scene-<id>.js`) renders cleanly from time `t`, ensuring smooth interactive scrubbing in the browser and frame-accurate video export.
- **Rough cut → live finalize workflow**: Opens immediately after the rough cut (`stage: "rough"`), so you watch the storyboard play while the agent builds out scenes, drawings, music, and polish live. Once the film is whole, the agent looks at stills of every scene and mends what they show before handing it over.
- **Painted sets and a plan you can edit**: Each scene paints its set in layers with one key light, depth and weather, and moves things by a shared plan (`W.plan`), so later changes to a camera move or a thing's timing are small data edits.
- **Scene transitions**: Each scene can come on with a fade, push, wipe or iris (`"enter"` in `scenes.json`); change it on the page too.
- **Procedural score & captioned voiceover**: Synthesize background music and sound effects in code (`modules/score.js`), attach recorded voiceover clips with synced captions (`modules/narration.js`), or play a video clip's own sound (an interview, a talk) sentence by sentence under captions, with no audio file cut by hand.
- **Direct by-hand editing without code**: Right inside the player, you can **retype** text, **recolor** palettes, **refont** typography, **recut** scene lengths and transitions, **retouch** individual element styles, add **titles**, and lay **videos, photos, shapes and sounds** over scenes—stored in separate non-destructive records that the agent respects on future turns.
- **Filmstrip timeline**: Scene cards with thumbnail frames, a ruler and zoom, plus a row each for titles, captions, transitions, overlays and sound.
- **Your own photos, videos and captions**: Add a photo or a video as a scene from the page, edit what's said right on the picture, or load captions from an SRT or VTT file.
- **Versions and aspect ratios**: Ask for three more versions or a different one, pick between them in a strip above the player, or add Vertical 9:16, Square 1:1 or Portrait 4:5 to the same film—laid out again for that shape, not cropped.
- **Undo the agent's turn**: When the agent finishes, the page offers to undo everything it just changed in one step.
- **Design System & real UI assets**: Install a [Design System](design-system.md) or upload your product's real logos, icons, fonts, screenshots, and clips.
- **Flash-safety & visual verification**: Built-in Rust/WASM flash analysis enforces safe motion (no flashing/cutting > 3 times/sec), and agents can render headless Chromium `stills` at exact timestamps to inspect every scene visually.
- **Moment & spot comments**: Pin comments to an exact timestamp or a specific point in the frame, then click **Send to agent**.
- **Exports**: Export to **MP4**, **GIF**, **MOV** with transparency (for overlays), a **standalone HTML player**, or a **source ZIP** from **Share → Export**. Before an MP4, GIF or MOV starts, the dialog says how big the file will be and about how long it will take, timed on a few short runs of frames drawn the way the export draws them. While the frames render, the progress also says how many frames a second this computer is drawing (over the last two seconds), a quick read of how fast it makes this film. While a MOV is written, its frames wait on disk in the browser's own storage for the page (its origin private file system), not in memory, so a long one does not fill the computer's memory; they are removed once the file is saved and no longer needed (or, if the page closed first, the next time the editor opens). Where the browser has no such storage, or no room left in it, they wait in memory.

## How to use (for users)

### Create an animated film
```text
/open-artifacts motion a 20-second launch animation for our open-source CLI tool
/open-artifacts motion a 30-second animated explainer showing how DNS resolution works
/open-artifacts motion a 10-second looping promo GIF using our Acme design system
```

### Play, tweak by hand & export
- **Watch & scrub**: Play/pause, scrub the timeline, toggle captions/audio, and watch scenes arrive live starting from the rough cut.
- **Tweak directly**: Click on-screen copy to retype it, swap colors or fonts, trim/extend scene durations, change a transition, add a title or a shape, or restyle single elements by hand.
- **More versions & aspect ratios**: Use the strip above the player to ask for more versions, duplicate or rename one, or add another aspect ratio.
- **Pin feedback in time & space**: Pause on any frame, pin a comment to that moment or a spot on screen (e.g. *"slow down the reveal here and make the headline punchier"*), and click **Send to agent**.
- **Export**: Open **Share → Export** to render MP4, GIF, MOV, standalone HTML player, or source ZIP. An MP4 or MOV renders its sound while the frames are drawn; if the frames are done first, the dialog shows how far the sound has come. **Cancel** stops both.

### Import a film's source ZIP

A film's source ZIP becomes a Motion film here: one saved with this type's own export (**Code** in **Share → Export**), or one Motion on claude.ai exported. Give the ZIP to your agent ("import this film: ~/Downloads/launch.zip"), or run:

```bash
open-artifacts import ~/Downloads/launch.zip                     # into your Open Artifacts folder
open-artifacts import ~/Downloads/launch.zip --folder ./launch   # into a folder of your choice
```

In Open Artifacts Desktop, **File > Import…** takes it too.

- The film is a new motion artifact of this computer, named from the film's title (`film.json`, or claude.ai's `film/meta.json`), in a folder named after the ZIP's folder.
- What is kept: the cut (`cut.js`, or claude.ai's `film/script.js`), every module in `modules/` (one too large for a single document is split the way the film stores it), and the pictures, fonts, clips and sounds in `assets/`, which become the film's uploads.
- Left out without a word, because an export makes them again: the readme, `index.html`, `score.mid` (the score is `modules/score.js`) and `fonts/` (the player has its own typefaces, and the page fetches the Google Fonts families the film names).
- Any other file is left out too, and the answer's `notes` list it: `open-artifacts import` prints them, while Desktop's Import… does not show them.
- An asset's size and note are not restored: only its file and its type come back.
- A ZIP that cannot be stored as a film (for example, no title in its `film.json` or `film/meta.json`, a module or asset whose name ends in a way the film does not know, text that is not UTF-8, a module too large even in parts) is refused, naming the ZIP and the file; nothing is written. Nothing in the ZIP runs while it is imported.
- The round trip: a film saved with **Code** and imported again plays as it did. The export writes words, colours and typefaces changed by hand into the film's code, and the cut, modules and assets come back as they were saved; the film's time is the export's.

## How to use (for agents)

- **Type ID**: `motion` (`type_url: "open-artifacts://type/motion"`)
- **Storage model**: Live JSON document store under `<root>/db/`:
  - `db/film/meta.json` — `{"v": 1, "title", "updatedAt"}`
  - `db/film/script.json` — `{"code": "window.CUT = kit.scenes();"}` (written last in the first batch)
  - `db/modules/scenes.json.json` — scene list and transitions, stage (`"rough"` → `"final"`), dimensions, FPS, palettes, fonts, `"prompt": "2"`, other aspect ratios (`"ratios"`)
  - `db/modules/base.css.json`, `shared.js.json` (the plan and its runner), `shared-<n>-<thing>.js.json` (the kit and shared drawings), `scene-<id>.js.json`, `score.js.json`, `narration.js.json`
  - `db/versions/`, `db/version-modules/`, `db/version-edits/` — the film's other versions
  - `db/assets/<name>.json` — uploaded images, fonts, video/audio clips (`/_blob/<id>`)
  - **Page-owned by-hand records (read-only for agents)**: `retyped.json`, `recolored.json`, `refaced.json`, `fetched-fonts.json`, `recut.json`, `retouched.json`, `laid.json`, `hand-titles.json`.
- **Limits**: 1–24 scenes; up to 36,000 seconds (10 hours); 200 KiB per document (larger modules split into `<name>~1`…`~99`); up to 500 modules (16 MiB total) and 96 assets; batches up to 50 writes / 1 MB.
- **From a source ZIP**: `open-artifacts import <file.zip> [--folder <dir>]` (Open Artifacts' own command, through the daemon) makes a film's source ZIP (this type's **Code** export, or Motion on claude.ai's) a new motion artifact; the answer's `notes` list files it left out ([Import a film's source ZIP](#import-a-films-source-zip)). `Artifact import` takes links only.

### Workflow & commands

| Task | Under daemon (MCP tools) | Standalone CLI (`artifact-types/motion/scripts/cli.mjs`) |
| --- | --- | --- |
| Create | `Artifact {action: "publish", type_url: "open-artifacts://type/motion", title, open: "after_first_write"}` | `open-artifacts open <root> --type motion --title "<title>" --json` |
| Read store | `ArtifactData {action: "list" \| "get", url, ...}` | `open-artifacts read-db <root> [path] [--text]` |
| Write / batch | `ArtifactData {action: "batch" \| "set" \| "update" \| "str_replace", url, ...}` | `open-artifacts write-db <root> '<writes>'` (supports `{"$file":"..."}`) |
| Upload media/audio | `Artifact {action: "call", url, name: "upload", args: {file: "<abs path>"}}` | `open-artifacts upload <root> <file>... [--name N]` |
| Validate | `Artifact {action: "call", url, name: "check"}` | `open-artifacts check <root>` |
| Look at frames | `Artifact {action: "call", url, name: "snapshot"}` (the page as it draws now) | `open-artifacts stills <root> --at <t1,t2,...> [--scale n]` |
| Bring an older film up to date | `Artifact {action: "call", url, name: "upgrade"}` | `open-artifacts upgrade <root> [--dry-run] [--json]` |
| Signal waiting for user | `Artifact {action: "call", url, name: "asking"}` | `open-artifacts asking <root> [--done]` |
| Inspect time/scene/version | `Artifact {action: "call", url, name: "context"}` | `open-artifacts context <root>` |

### Key rules for agents
1. **Open early on rough cut**: Write `film/meta`, `modules/scenes.json` (`"stage": "rough"`, `"prompt": "2"`), `modules/base.css`, and `film/script` first and show the page immediately—before authoring final scenes or score—so the user watches progress live.
2. **Respect by-hand edits**: Never write the page's by-hand records (`retyped.json`, `recolored.json`, `refaced.json`, `fetched-fonts.json`, `recut.json`, `retouched.json`, `laid.json`, `hand-titles.json`). If any exist on a film, read `artifact-types/motion/reference/by-hand.md` in full before editing.
3. **Call `asking`** before asking the user a question while the film page is open so the UI shows *"Waiting for you"*.
4. **Safety & honesty**: No scene shorter than 1 second; nothing flashes/blinks/cuts more than 3 times per second; no deceptive countdowns or external URLs. Always run `check`, then look at the whole film once with `stills` (or `snapshot`) and mend what it shows.
5. **Older films**: If `scenes.json` has no `"prompt": "2"`, run `upgrade` once ahead of the first change.

For complete `kit` API, rough-cut/finalize/look guides, painting, sound synthesis, voiceover, versions, aspect ratios, and explainer craft, read [artifact-types/motion/SKILL.md](../../artifact-types/motion/SKILL.md) and `artifact-types/motion/reference/`.
