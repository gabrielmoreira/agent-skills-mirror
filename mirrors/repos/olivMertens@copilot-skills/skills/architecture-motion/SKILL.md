---
name: architecture-motion
description: >-
  Animate an architecture diagram from a repository, a sketch or a flow described
  in words. Use this skill to show the API calls, JSON payloads, documents, tool
  calls or answers that travel between services and agents, even when the request
  only says "make the arrows move" or supplies a reference GIF. Produces a looping
  GIF for PowerPoint or an MP4 for LinkedIn, with verified icons and an editable
  source. Use for "animated architecture diagram", "API call animation", "agent
  flow animation", "data-flow loop", and French requests such as "anime le schéma
  d'architecture", "fais bouger les flèches" or "animation des appels d'API".
  Not for static diagrams, slide decks or screen recordings.
compatibility: Python 3.9+, Node.js 22+ with npm and npx, HyperFrames 0.10.18, GSAP 3.15.0, a compatible Chrome, FFmpeg and FFprobe.
---

# Architecture in Motion

Follow **one object from its origin to its result**. Viewers must be able to tell
who calls whom, what travels and what the user receives. Keep the diagram still:
a halo moves from one component to the next, a packet travels along the active
link and the caption bar explains the step. Deliver the media files, not only a
storyboard or a script.

![The bookshop example: a page asks an API, which checks the catalogue and returns the stock as JSON](assets/preview.gif)

## Choose what to show

1. Identify the trigger, the final recipient and the channel. Prefer 16:9 for a
   slide and 4:5 for a mobile feed. If both are requested, tell the same story
   in two compositions. Match the language to the audience. The loop is silent
   and must be understandable without commentary.
2. If a reference animation is supplied, look at several moments: what stays
   still, which signal moves, when the focus changes, how the loop closes?
   Reuse this grammar, not the brands, pixels or circuit of the example.
3. Read the source diagram and trace **a single path** through the code or the
   contracts. For each exchange, record `origin → destination | object | evidence`.
   Distinguish a network call from an internal function, and an alternative
   from a mandatory step. Do not draw an assumed reply, check or service. If the
   flow is only a proposal, label it "Conceptual diagram".
4. Write 3 to 5 short steps: one active sentence and one concrete detail per
   step. Use consistent made-up data, labelled as such. No secrets, tenant IDs,
   customer documents or private URLs in the images, the shareable sources or
   the metadata. Illustrating a call does not require running it. The pacing
   does not measure the system's latency.

## Choose the right symbols

For a product, first look for a local SVG or PNG of known origin. Otherwise check
the vendor's catalogue and its terms of use, for example the
[Azure icons](https://learn.microsoft.com/azure/architecture/icons/) or the
[Power Platform icons](https://learn.microsoft.com/power-platform/guidance/icons).
Verify the **exact service**, including renames. Keep its name, colours, shape and
proportions. Record the source, version or date and the usage rights in the
delivery folder. Without a reliable match, keep the name without a logo and state
the limitation. Never invent a service logo.

Reserve the built-in glyphs for **functions**: `@route` (delegate), `@search`
(search), `@file` (document), `@data` (data), `@code` (code), `@chat` (message).
The service icon stays on its card. On the arrow, show what is transmitted
instead: `POST`, `{ }`, `f()`, a file, then `[S1]` if the answer actually cites a
source. The readable detail stays in the caption bar.

## Describe the flow

Copy [the bookshop example](assets/example.json) into the working folder as
`flow.json`. Replace all the domain content, including the title, legend,
captions and sample data. This UTF-8 JSON file drives [the generator](scripts/flow.py)
and [the visual template](assets/scene.html).

| Field | Content |
| --- | --- |
| `brand`, `title`, `note` | Short name, question or outcome, visible context. Optional `logo`. |
| `legend` | Two short labels, for example `["Call", "Reply"]`. Colour shows the role, the arrowhead shows the direction. |
| `nodes` | Object keyed by stable identifier. Per card: `title`, `sub`, optionally `icon` and `color` as `#RRGGBB`. |
| `grid` | Rectangle of 1 or 2 rows and 2 or 3 columns. Each identifier appears once. Use `null` for an empty cell. The `feed` format transposes the grid. |
| `steps` | Ordered list. Each step holds `caption`, `detail` (JSON object or string), `moves` and optionally `seconds` (2.4 by default). |
| `moves` | One or more **successive** transfers of equal duration: `from`, `to`, and either `packet` (1 to 5 characters) or `icon`. Add `"reply": true` for the return trip. |

Two linked cards must be neighbours on the same row or column. For example,
`[["app","api","stock"],[null,"log",null]]` gives the API two branches. Calls
and replies have separate lanes. If a link would cross another card, reorder
the grid or split the story into linked views; do not add a technical relay to
fix the drawing. For genuine concurrency, state that the sequence breaks the
exchanges down for readability.

Aim for 1 to 2 moves per step. Each step lasts 1.6 to 12 seconds, in multiples
of 0.4, with at least 0.8 per move. For example:

```json
{
  "caption": "The API checks the stock.",
  "detail": {"book": 42, "stock": 3},
  "seconds": 2.4,
  "moves": [
    {"from": "api", "to": "stock", "icon": "@search"},
    {"from": "stock", "to": "api", "packet": "3", "reply": true}
  ]
}
```

Place trusted images under the JSON's folder, or give their root with `--assets`.
Use simple relative paths such as `icons/service.svg`. No remote links, scripts
or external dependencies in the SVGs. The generator copies only the referenced
files. Do not use it to sanitise untrusted files.

## Produce the files

Work in a dedicated folder **outside the skill**. In this PowerShell example,
`$skill` points to the folder that contains this `SKILL.md`; adjust the paths to
your installation. Reuse the dependencies already available. If some are missing,
prepare the folder according to the project's installation policy:

```powershell
$skill = (Resolve-Path .github\skills\architecture-motion).Path
$env:HYPERFRAMES_NO_TELEMETRY = '1'
$env:HYPERFRAMES_NO_UPDATE_CHECK = '1'
$env:HYPERFRAMES_SKIP_SKILLS = '1'
New-Item -ItemType Directory animation
Set-Location animation
npm init -y
npm install --save-exact gsap@3.15.0 hyperframes@0.10.18
npx --offline --no-install hyperframes@0.10.18 doctor
Copy-Item "$skill\assets\example.json" flow.json
```

The first run may download the Inter and JetBrains Mono fonts. If Chrome is
missing, run `npx --offline --no-install hyperframes@0.10.18 browser ensure` to
download it. Here `--offline` applies to npm, not to HyperFrames downloads.
Rendering happens on the machine. Once the JSON is adapted:

```powershell
$flow = "$skill\scripts\flow.py"
python $flow build flow.json slides
python $flow build flow.json mobile --format feed
npx --offline --no-install hyperframes@0.10.18 snapshot slides --at 0,1.1,3,5.8
npx --offline --no-install hyperframes@0.10.18 snapshot mobile --review
```

Adjust the timestamps to the transfers. Open the images and, to edit the scene,
run `npx --offline --no-install hyperframes@0.10.18 preview slides` rather than
opening `index.html` directly. `--gsap` accepts another local path to
`gsap.min.js`. To preserve manual edits, rebuild into a new folder.

```powershell
python $flow export slides --gif
python $flow export mobile
```

Produce only the useful variants. The export checks the scene in Chrome before
rendering. If text overflows, shorten it rather than shrinking the whole image.
On failure, fix the cause or report the blocker; never present a preview as a
video.

## Review and deliver

- Inspect the **decoded** files at the start, in the middle of each transfer,
  on the return trip and at the loop seam. Arrowheads, packet and halo agree.
  No cut words, blank frames or real data. Review the 4:5 version at 360 px.
- Compare the duration with the sum of `seconds`. Check the H.264 MP4 at 30 fps
  (1920 × 1080 or 1080 × 1350) and, if requested, the GIF at 12.5 fps, looping
  forever, at most 1280 px wide. Each project writes `renders/flow.mp4` and,
  with `--gif`, `renders/flow.gif`.
- Rename the exports by subject and channel. For PowerPoint, insert the GIF as a
  picture and play it in slide show, or insert the MP4 as a video. Prefer the
  4:5 MP4 for LinkedIn. Also hand over the JSON, the icon provenance and the
  commands to reproduce. Never post anything to a social network without an
  explicit request.
