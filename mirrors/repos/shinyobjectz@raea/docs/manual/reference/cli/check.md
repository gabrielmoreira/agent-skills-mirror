---
title: "raea check"
summary: "The one check: a project against every rule it holds, or an export against the floor: text, contrast, safe areas, freezes, flashing, cues and loudness."
order: 43
sources: ["sdk/goal/src/run.ts", "sdk/goal/src/world.ts", "apps/check/src/source.rs", "apps/check/src/lib.rs", "apps/direction/src/check.rs", "apps/direction/src/world.rs", "apps/direction/src/notes/source.rs", "apps/scene/src/source.rs", "engine/systems/faults/src/contact/lint.rs", "engine/systems/faults/src/stage/mod.rs", "engine/systems/faults/src/lod_plan/mod.rs", "engine/systems/faults/src/notice/mod.rs", "engine/systems/faults/src/motion/mod.rs", "apps/scene/src/clearance.rs", "sdk/goal/src/mesh.ts", "engine/io/gen/src/fit.rs", "engine/core/shape/src/meshcheck/mod.rs", "engine/runtime/world/src/lib.rs", "engine/core/facts/src/record.rs", "sdk/raea/src/check.ts"]
---

`raea check` is the one check. A render runs it on its own export at its end and keeps what it found in
OUT.check.json beside it; run it yourself to check an export again. On an exported video, it measures everything the
floor asks of a finished piece. Each finding is an error, a warn or a note (raea's one finding, as every source of the check and
a render's manifest have it), says on which frames and how to fix it, and the command exits 1 while an error stands.
A check of a file in a raea project keeps its findings in the project's record (`.raea/record/`), beside its
renders', and says what changed since the check before it (below); `raea goal next` reads it too.

```sh
raea render piece.tsx -o piece.mp4 --manifest render.json
raea check piece.mp4 --manifest render.json
```

What the floor can see depends on what the render left beside the export. The file alone gives loudness, true peak,
sound that stops dead, frozen stretches and blotching in dark areas. The render's manifest (beside the export, or
named with `--manifest`) adds text clipped off the frame, text under the networks' buttons (the strictest zones for
its shape), captions held too briefly and caption contrast. Text clipped off the frame is one finding, the render's
own (`render.clipped`): its end checks measured the same text as it drew it.

On a render made in a raea project, the check also uses the project's record. A finding an earlier export of the
same composition had at the same moment ends `[also in …]`: the change between them didn't move it, so don't do that
again; try something else, or say why it stands. A rule an encode can cause (blotching) is measured again on the
composition drawn without encoding, so what the footage already holds is a note and only what the encode added is an
error. A take or a download under the project's `assets/` or `media/` is a source, not a delivery: its loudness is
reported as a note, since the mix sets the delivery's level.

## Against the record

Every `raea check` and `raea render` of a file in a raea project keeps what it found in the project's record,
`.raea/record/`: one entry a run, with what was checked or rendered, what it wrote and the commit the project was at
(with a `+` when the file had changes not yet committed). Each check is set against the entry before it of the same
thing and kind (a check against a check), so each finding is new or carried, with the entry it has stood since, and
what the check before found that this one hasn't is fixed.

```sh
raea check out/piece.mp4 --json                       # each finding's status and since; "fixed": what's gone
raea check out/piece.mp4 --open                       # only what stands
raea check piece.tsx --about crate                    # only what is about the crate
raea check out/piece.mp4 --since 20261110-165445      # against that entry instead of the one before
```

A finding is the same one in a later run when its rule and what it is about (or, about nothing, its words) are the
same, whatever frames it is on, so a clip that moves as the piece is cut stays one finding. Nothing is fixed by hiding
it: a part renamed without moving reads as carried, with the name it had (`was`), and a clip the camera turns away
from is still said, as a note that it stands in the scene unseen.

## Every rule a composition holds

On a composition's file (`raea check edit.tsx`), `raea check` runs every rule that applies to each of its compositions
over its frames, then the floor and the render's end checks on its newest render, as on any export. The rules are
every line with a check in your taste, the workspace's `taste.ts` and the project's own; their findings name the
source `world` (`world.caption`), and `--only` takes a rule's id bare or that way. When the project has notes, each
note's asks run beside them as the notes source (`notes.n1.2`; [raea notes](notes.md)), and a 3D composition's scene
is held to its own rules (below). A rule is such a
line: its words, and the check that holds it, one of raea's six measured forms, one of raea's checks by name with its
values, or a `.ts` check of your own by its path.

raea's reading check, `text-read`, runs on the newest render too, with nothing asking for it. Each text's reading
time (0.3 s a word, at least a second) is held to the frames it can be read on (in the frame, at an opacity, size and
contrast that read, and not covered), not the frames it's on, and the finding says which frames were lost and why.
Text that can be read where OCR doesn't read it is an error: it's broken. Render with `--layers` so what covers a
text is counted.

```ts
// taste.ts, in the project
{ text: "Captions clear the button band", check: "checks/caption.ts", values: { band: 0.8 } }
```

A check is a system over the composition's world, the same world `--world` prints, so it reads a caption, a
footage cut, a cue and a 3D part the same way. It says which frames it ranges over and whether it needs a render, and
calls `found` for each thing that breaks the rule; it never prints.

```ts
// checks/caption.ts
import { check, found, type Layer, type Text } from "raea/check";

export default check({ id: "caption", text: "a caption clears the platform's button band" }, (world, _frame, values) => {
  const band = Number(values.band ?? 0.8);
  for (const t of world.find({ with: ["Text", "Layer"] })) {
    if (world.component<Layer>(t, "Layer")!.medium !== "2d-type") continue;
    const box = world.component<Text>(t, "Text")!.box; // in frame fractions: left, top, right, bottom
    if (box && box[3] > band) found({ about: [t], says: `the caption reaches ${Math.round(box[3] * 100)}% down the frame` });
  }
});
```

What needs a render and has none waits, and the report says what it waits for. A render older than the composition's
last change is still joined, with a note that what it measured may have moved.

## A composition's facts

`raea check EDIT.tsx --world` checks nothing: it prints the facts a composition's checks run over, each frame read
into one world as raea/ecs holds a world, entities with components by name. React is stepped to the frame and nothing
is drawn. The page is laid out (styles and layout, no paint), so a run of text has its box, size, font and line count;
`--no-layout` skips that. Every medium is in the same world: the 3D layer with its camera and parts (each measured
from its triangles), the page's text, pictures and footage in their stacking order, the Sequences as shots, the sounds
as cues and the lines sung or said on the frame. Each entity carries its Source: the file and line that wrote it and
the component it was used in. `--frames` reads one frame (`120`), a range (`120-150`) or a list (`0,48,96`), each its
own world; frame 0 when it names none.

`--find` is one query across all of it: the entities with every component `with` names, none of those `without`
names, and each `where` field equal to its value.

What only a render knows joins the same world. The newest render of the composition in its project's record (or the
one `--render` names) adds each text's `Contrast` against the pixels behind it, the frame's and each shot's
`Picture` (light and movement), the `Mix`'s loudness and each cue's `Onset` in it, and, from a render with
`--layers`, which layers `Covers` which. Each is measured on the output the first time it's asked for and kept in the
render's manifest. The `Rendered` resource names the render, and says `stale` when the composition changed after it.
With no render, or on a frame the render didn't draw, the `Waits` resource says what waits for one. Nothing is kept
in the record, and a check's own flags (`--at`, `--only`...) are refused beside `--world`.

```sh
raea check edit.tsx --world --frames 120
raea check edit.tsx --world --frames 0-29 --json > world.json
raea check edit.tsx --world --frames 48 --find '{"with": ["Text", "Layer"], "where": {"Layer.medium": "2d-type"}}'
raea check edit.tsx --world --frames 48 --find '{"with": ["Part"], "where": {"Part.kind": "text3d"}}'   # the words that are 3D
```

### Components

| Component | On | What it holds |
| --- | --- | --- |
| `Layer` | each composited layer | `medium` (`2d-type`, `2d-graphic`, `3d`, `footage`, `page`), `order` from the back, `opacity`, `blend` |
| `Text` | a run of type, 2D or 3D | `words`, `font`, `size` (px of a frame 1080 on its short side), `box` (0 to 1), `extruded` (metres), `lines` |
| `Part` | a 3D mesh or model | `kind`, `name`, `at`, `rotation`, `scale`, its world box (`min`, `max`), `triangles`, `src`, `material`, `color` |
| `Camera` | the frame's camera | `eye`, `look`, `fov` or `ortho`, `near`, `far`, `velocity` (m/s to the next frame) |
| `Shot` | a Sequence on the frame | `name`, `from`, `to` (composition frames); the shot around it is its parent |
| `Clip` | footage on the timeline | `source`, `hash` (SHA-256), `time`, `in`, `out`, `at`, `words` (TAKE.words.json's) |
| `Cue` | a sound on the timeline | `source`, `at` (seconds), `gain` (dB), `bus` |
| `Line` | a line sung or said now | `text`, `from`, `to`, `words` with their times (the project's words.json) |
| `Source` | whatever was written | `file`, `line`, `component`, `key` (the layer key) |
| `Contrast` | a run of 2D type, from a render | `ratio`: its colour against the pixels behind it (WCAG, 1 to 21), as `raea check` measures it |
| `Picture` | a shot, and the frame as a resource, from a render | `luma` (0 to 1), `motion` (the mean change from the frame before, 0 to 1; a shot leaves out its first frame, the cut into it), `frames` measured on a shot |
| `Onset` | a cue, from a video render | `at`: when the mix rises 6 dB where it starts, to within 10 dB of where it goes (seconds), `late_ms`; both empty when nothing starts there |
| `Covers` | a layer drawn over others, from a render with `--layers` | each layer it covers and the `share` of that layer's box |

Resources belong to the frame, not to one entity: `Mix` (the render's `lufs` and true `peak`), `Rendered` (its
output, manifest, record entry and whether it is `stale`) and `Waits` (each component a render would add, and what
it waits for).

A field raea can't know without a render says so: text from a page that wasn't laid out has `needs: "render"`, and
a `<Speech>` line has `needs: "transcript"` for its word times.

## A 3D composition's scene

On a composition with 3D, `raea check edit.tsx` also steps its frames without drawing and holds the scene to its
rules, each finding named `scene.RULE` (`scene.contact.floats`). A composition with no 3D has nothing for them, and
is passed over unless `--only` names them; then the check stops with exit 2, never passing silently.

- `scene.contact`, at the first frame `--frames` names (0 by default): parts that float, sink into what they stand on,
  clip into each other or tilt. A float or sink is measured at the part's feet (rays down from its lowest points),
  not its box, so a stool whose box clips a table's edge but whose feet are on the floor rests. A clip comes with the
  move that clears it (the part, the axis, how far). Faces of two parts lying in one plane over each other (a rug's
  top in the floor's, which flickers as the camera moves) are an error from 1 cm² up. A model in a format raea can't
  load, or with more triangles than its distance from the camera can show, is said here too.
- `scene.stage`, over the frames: the checks `raea render` runs at its end (docs/stage-guards.feature): 3D words too
  small or turned too far to read, a reveal that never starts or never finishes, a part whose size jumps in one frame,
  a camera that lurches or goes in and back out, frames with almost nothing on screen. No page is laid out, so a frame
  its words or pictures fill reads empty here and is a warning, not an error. RichText `read={false}` leaves a sign
  nobody is meant to read out of it.
- `scene.lod`, over the frames: a part shown finer than its planned detail (below). One level finer is a warning; two
  or more is an error.
- `scene.light`, across the compositions `--composition` names, in order: a jump in exposure or a drift in white
  balance between each shot's last frame and the next one's first.
- `scene.clearance`, when `--only` names it or `--clearance M` is given: every run of frames where the camera comes
  nearer a solid part than M metres (0.45 unless said, for a carried camera; less for a rig), the nearest it gets, or
  that it is inside the part. Glass, decals, volumes and parts under 5 cm are passed over.
- `scene.faults`, when `--only` names it: the contact findings judged as a viewer of the shot would see them. Every
  frame's camera (up to 48 over the shot) is asked whether each one is in frame, facing it and not behind any part,
  and how many pixels it covers there; a small model turns that into the chance it reads as a fault, and the likely
  ones (0.5 or more) are errors, the ones seen but likely fine notes. A finding the last run said that is gone while both its parts remain is kept beside
  the project as fixed, so real, and the model learns from it (docs/notice.feature).
- `scene.motion`, when `--only` names it: the composition's characters (each `<Character>`'s joints) held to what a
  body does on every frame: a knee that buckles while its foot stands, a standing foot that skates, a joint or finger
  past its range, a jolt in one frame, a finger through what the hand holds. A fault the last run said that is gone
  now is kept as a real verdict at its size.

A part's planned detail is how large it is meant to be seen, which is how much of it gets built:

| lod | for | across the frame |
| --- | --- | --- |
| 0 | the hero | 50% or more |
| 1 | featured | 20% to 50% |
| 2 | set dressing | 8% to 20% |
| 3 | background: a grey box reads | 2% to 8% |
| 4 | far: a silhouette | under 2% |

The plan is the part's own `lod` prop (`<Mesh3d lod={3}>`, `<Model lod={4}>`, or a parent `<Entity transform lod>`
or `<Group lod>` for every part inside), else the `lod` of the object with the part's name in the job's plan (`make`
on the brief.ts above the composition). What a frame shows is how much of it the part's box spans through that
frame's camera. A part hidden behind other meshes isn't counted as seen; RAEA_LOD_CHECK=0 leaves the check out of a
render.

`--world` on a 3D composition prints the scene as facts after the world's: what every part rests on, the light on the
shot's subject (`--part NAME` meters another part; across several compositions, each cut), and the table of every
part's planned detail beside the largest the frames show it, the parts seen closer than planned first and the parts
nobody planned last, so a part forgotten since the plan was written is found by reading down it.

```sh
raea check room.tsx                                           # its taste lines, notes, and the scene's rules
raea check film.tsx --composition shot1,shot2,shot3 --only scene.light   # the light across the cuts
raea check walk.tsx --only scene.clearance --clearance 0.45   # the camera kept off the set
raea check film.tsx --only scene.stage --frames 1800-2400     # the stage checks on 20 s of it
raea check room.tsx --world --part hero                       # what each part rests on, the light on the hero
```

A `scene.faults` or `scene.motion` finding is about its key (`floats:r106_socks|r106_carpet`, `skate:LeftFoot`),
printed after its line.
`--real KEY` or `--fine KEY` (each may repeat) gives a verdict on it, kept beside the project with what the finding
measured, so the judge learns from it without running the scene again; `--by NAME` says who looked (an agent says
`claude`), and a motion verdict can cover only some sizes (`--fine-upto 20`: a pinky's small bends fine). A key no
finding has refuses the whole call, and nothing is kept, not even the other verdicts. Fitting the models to the verdicts kept, and measuring them on faults of known size planted
in a scene or a motion clip, is the notice bench's (tools/bench/notice: `notice faults|clip|train`).

```sh
raea check room.tsx --only scene.faults --fine "floats:r106_socks|r106_carpet"   # seen, and fine as it is
raea check walk.tsx --only scene.motion --real skate:LeftFoot --by claude         # looked at the render: real
```

## A model

`raea check MODEL.glb` measures a model before a scene uses it, as raea check's mesh source: its size against
`--h` or `--dims`, where its origin is, which way it faces, its triangles against `--faces` or what `--seen` metres
away can show, loose pieces and holes (`--solid`), the parts the brief says move as pieces of their own (`--parts`), a
skeleton (`--rig`) and its textures. Each finding is `mesh.RULE` and says the Blender script that fixes it. A format
raea can't load (FBX, OBJ, .blend, USD, STL, PLY, or a Draco-compressed glTF) is an error naming convert.py, and a
model that isn't there stops the check (exit 2). `--fit FIXED.glb` writes a copy fitted to its real size, turned by
`--turn`, its origin at the bottom centre. `raea gen mesh` runs the same measure on every model it makes.

```sh
raea check media/chair.glb --h 0.8 --solid                   # measured against its real height
raea check media/chair.glb --h 0.8 --fit media/chair-fit.glb  # and a fitted copy written
raea check media/vise.glb --parts jaw,body --seen 1.5         # its moving parts, and triangles for 1.5 m away
```

<!-- generated:begin by tools/manual-ref/cli.ts from `raea help --json`; edit only the flag descriptions -->

## Usage

```sh
raea check [FILE...] [--at edit|render|publish|done] [--goal NAME] [--only ID,...] [--manifest render.json] [--since ENTRY] [--open] [--about NAME] [--json]   (the one check (docs/check.feature): every rule each goal of brief.ts holds at that moment, real faults only, one line a rule a file; with no goal, the floor. A render runs it on its output at its end and keeps OUT.check.json beside it; publish and done read that and never run it again. review/goal.json, and what it found kept in the project's record, each finding new or carried since which entry, and what the check before it found that is fixed (--since ENTRY: against that entry; --open: only what stands; --about NAME: one part's or text's); exit 1 on an error. `raea goal check` is its old name)
raea check EDIT.tsx|NAME.story.ts [--composition ID[,ID...]] [--only ID,...] [--render OUT | --no-render] [--frames N|A-B] [--clearance M] [--real KEY]... [--fine KEY]... [--by NAME] [--real-from N] [--real-upto N] [--fine-from N] [--fine-upto N] [--since ENTRY] [--open] [--about NAME] [--json]   (a composition's own rules over its frames (docs/direction.feature DR4): the person's, the workspace's and the project's taste.ts lines, each one of raea's checks by name or a project's .ts check, and the notes' asks (each must fail before the work changes: one that passes first is refused); a 3D composition's frames stepped without drawing (the scene source: contact, stage, lod, and light across the compositions named; --only scene.clearance with --clearance M, scene.faults, scene.motion, and --real KEY or --fine KEY a verdict on one of their findings by its key, kept for the judge to learn from, a motion verdict only on the sizes --real-from/--real-upto/--fine-from/--fine-upto bound); then its newest render's file checks; a story's checks with no frames; --only takes a rule's id (world.ID or ID, notes for every ask or notes.ID for one, with no file the project's); what needs a render and has none waits, and says so)
raea check EDIT.tsx --world [--composition ID] [--frames N|A-B|A,B] [--find JSON] [--part NAME] [--no-layout] [--render OUT | --no-render] [--json]   (not a check: a composition's frames as the facts its checks run over (docs/direction.feature DR1), each frame's layers, text, parts, camera, shots, clips, cues and lines as entities with components, each measured, with what its newest render measured (contrast, light and movement, loudness, onsets, covers) or what waits for one; a 3D one's scene too: what each part rests on, the light on its subject (--part NAME) and each part's planned detail beside how large it shows; --find '{"with": ["Text", "Layer"], "where": {"Layer.medium": "2d-type"}}' is one query across media; nothing is kept)
raea check MODEL.glb|.gltf|.fbx|.obj|.blend|.usd|.usdz|.stl|.ply [--h METRES] [--dims W,D,H] [--turn DEG] [--faces N | --seen METRES] [--parts a,b] [--rig] [--solid] [--fit FIXED.glb] [--json]   (a model measured before a scene uses it (the mesh source): its size against --h or --dims, pivot, facing, triangles against --faces or what --seen METRES away can show, loose pieces and holes (--solid), the parts the brief says move (--parts), a skeleton (--rig), textures, and the Blender script each fault needs; a format raea can't load is an error naming convert.py; --fit writes a copy fitted to its real size, turned by --turn, its origin at the bottom centre)
raea check TAKE IN-OUT [IN-OUT...] | raea check TAKE [TAKE...] -o NAME.points.json   (whether a clip of a take from IN to OUT, its seconds, starts and ends between words, judged as a render's sound check judges a cut, before anything is rendered; or every place in each take a clip may start and end)
```

Headless: it needs nothing running and opens no window. Takes any number of arguments besides its flags.

## Flags

| Flag | Takes | What it does |
| --- | --- | --- |
| `--about` | `NAME` | Only the findings about this part or text, by its name or key. |
| `--at` | `edit\|render\|publish\|done` | The moment it checks at: each goal's rules that hold then (done unless said). |
| `--by` | `NAME` | With `--real` or `--fine`: who looked (an agent says `claude`); a person when not said. |
| `--clearance` | `M` | With `--only scene.clearance` (or alone, which adds it): hold the camera M metres off every solid part on every frame (0.45 for a carried camera, 0.15 on a rig). |
| `--composition` | `ID` | Check these compositions of the file or project instead of every one; the scene's light rule compares their cuts in this order. |
| `--dims` | `W,D,H` | On a model: its real width, depth and height in metres, to measure it against and fit it to. |
| `--faces` | `N` | On a model: its triangle budget. |
| `--find` | `JSON` | With `--world`: only the entities that match: `with` names components each must have, `without` those it must not, and `where` maps `Component.field` to the value it must equal. |
| `--fine` | `KEY` | A verdict on a `scene.faults` or `scene.motion` finding by its key: fine as it is, kept for the judge to learn from (may repeat; a key no finding has is refused). |
| `--fine-from` | `N` | With `--fine` on a `scene.motion` finding: only its findings this size or larger, in the finding's own units (degrees past the range for a finger or a limit). |
| `--fine-upto` | `N` | With `--fine` on a `scene.motion` finding: only its findings this size or smaller (a pinky's small bends fine, its big one not). |
| `--fit` | `FIXED.glb` | On a model: write a copy fitted to its real size (`--h` or `--dims`), turned by `--turn`, its origin at the bottom centre; a licence or provenance sidecar travels with it. |
| `--frames` | `N\|A-B` | With `--world`: the frames to read, each its own world: one, a range (`120-150`) or a list (`0,48,96`); frame 0 when not given. On a check: the frames the scene's rules hold (contact at the first, the rest over the range); every frame when not given. |
| `--goal` | `NAME` | Check one goal of brief.ts instead of every one. |
| `--h` | `METRES` | On a model: its real height, which is what scales it. |
| `--json` | – | Print the findings as JSON (one Finding each, as the project's record keeps them) instead of lines; with `--world`, each frame as JSON: its size, fps and every entity with its id, parent and components. |
| `--manifest` | `render.json` | The manifest `raea render --manifest` wrote for this export: where each element was on each frame, for the text, contrast and safe-area checks. |
| `--no-layout` | – | With `--world`: don't lay the page out. Faster, but text has no box, size or line count and carries `needs: "render"`. |
| `--no-render` | – | Join no render: run only the checks that need none, and list the rest as waiting. |
| `--only` | `ID,...` | Run only these rules' checks: a goal's check (`floor`), a check of raea's by name (`text-above`, or `world.text-above`), a project check's id (its `check({ id })`), `notes` or `notes.ID` for the notes' asks, `scene` or `scene.RULE` for a 3D composition's scene rules. |
| `--open` | – | Only what stands: leave out what the check before found that is fixed. |
| `--part` | `NAME` | With `--world`: the part the light meter reads, in place of the shot's subject. |
| `--parts` | `a,b` | On a model: the parts the brief says move (a vise's jaw, a lid), each to be its own piece. |
| `--real` | `KEY` | A verdict on a `scene.faults` or `scene.motion` finding by its key: a real fault, kept for the judge to learn from (may repeat; a key no finding has is refused). |
| `--real-from` | `N` | With `--real` on a `scene.motion` finding: only its findings this size or larger. |
| `--real-upto` | `N` | With `--real` on a `scene.motion` finding: only its findings this size or smaller. |
| `--render` | `OUT` | Join this render instead of the composition's newest in the project's record. |
| `--rig` | – | On a model: it must have a skeleton (the brief says it moves). |
| `--seen` | `METRES` | On a model: the nearest the camera comes, so its triangle budget is what that distance can show. |
| `--since` | `ENTRY` | Set this check against that entry of the record (its id, or the start of one, like a time) instead of the one before. |
| `--solid` | – | On a model: it must be solid: no loose debris, holes or edges shared by three faces. |
| `--turn` | `DEG` | On a model: the degrees to turn its front to +z. |
| `--world` | – | Check nothing: print the composition's frames as the facts its checks run over (see A composition's facts). |
| `-o` | `NAME.points.json` | With takes: write where each take's clips may start and end, as JSON. |

<!-- generated:end -->

## See also

- [Rendering and checking](../../concepts/rendering.md) lists what the full check measures and how loudness is set.
