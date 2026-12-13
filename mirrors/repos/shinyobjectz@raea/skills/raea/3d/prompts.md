# Scene prompts: the brief and the builder

There are two texts to copy and fill: a brief template and a builder prompt. `bevy/scenes` says why each step
exists. This page gives the words.

You are the builder. What the scene must hold is checked by raea as each render ends: a part floating, sinking or
passing through another, a part out of place or under its planned detail, light that jumps or boils. Those are
faults, each with its fix (`raea check`). How it should look is the brief's, the target's and this page's, read while
you build; nothing grades it after (raea docs/check.feature).

Where these texts come from: the published Blender + Claude workflows.
- dream-loop: the target is a real in-engine screenshot; a per-category rubric; defects named precisely.
- Muska and KOBATAKA: plan before code; route each object.
- ProfRino and AnyScene: placement is measured; pass is decided in code.
- hayashimon: coarse to fine; one shared wear recipe.
- kiln and prasenx: fixed clay and colour cameras, the same every round.

## What to do

1. Write the brief from the template (section 1). Write a `NAME.parts.ts` for every hero object.
2. Start the builder with the builder prompt (section 2), filled from the brief.
3. After every stage and every fix, run step R: the review sheets, looked at by you, and the render's own check.

## 1. The brief template

The brief is data, in three files:
- `brief.ts` for the scene, made with `brief()` from `raea/brief`.
- A `NAME.parts.ts` for each hero object, made with `parts()`.
- For an interior, the room plan that `checkLayout` reads (`raea/room`).

Fields that have no schema yet go in `sections` as text.

```ts
// brief.ts: one place, one time, one look. Fill the brackets; delete nothing.
import { brief } from "raea/brief";
export default brief({
  title: "[PLACE, TIME] e.g. Late-night laundromat, heavy rain",
  logline: "[one sentence: what the viewer sees and feels]",
  look: "[3-5 mood words] + [the real thing it must look like: 'film stills of a 1990s Tokyo laundromat', not 'a game']",
  references: [
    // the TARGET: a real in-engine screenshot of this scene from the hero camera
    { /* media/ref/target.png, role: target */ },
    // real photos, to compare against; they never ship
    { /* media/ref/real-*.jpg, role: compare-only */ },
  ],
  notDoing: [
    // the do-not-add list: without it the builder adds rain, neon and UI
    "[weather you don't want]", "[time of day you don't want]", "people", "UI, captions, logos", "real brand names",
  ],
  sections: [
    { heading: "Space", text: "[room size in metres; door at z=0, deep along -z; real places are small: 3.5 x 6 m]" },
    { heading: "Zones", text: "[3-6 zones: counter, bench, washers, back shelves ...]" },
    { heading: "Hero camera", text: "[position, target, lens mm, height: the scene's Camera3d, the review sheet's hero tile]" },
    { heading: "Practicals", text: "[every real light source: fixture, colour temperature K, what it lights]" },
    { heading: "Objects", text: "[one row per object: id | what | real size m | route (bevy/scenes) | seen from m]" },
    { heading: "Placement", text: "[the relations: desk against -z, chair facing desk, lamp on desk (place())]" },
    { heading: "Wear", text: "[one recipe for every surface: dust on tops, dirt in gaps and at the floor line, worn edges]" },
    { heading: "Printed matter", text: "[every sign, label and screen: exact text, fictional names, size, age]" },
    { heading: "Motion", text: "[added last, small: one dryer turning, irregular flicker, a slow push-in]" },
    { heading: "Budget", text: "[gen cents cap; review rounds cap (4)]" },
  ],
});
```

Each generated object needs a reference picture made from this template:

> Studio product photograph of a single real object, photorealistic, true colours, [condition], soft even diffused
> light, plain pale grey seamless background, the whole object in frame with margin, three-quarter view from slightly
> above, sharp focus, no people, no text, no brand names, no logos.

Each hero object gets its parts (NAME.parts.ts). Its fields are the frozen contract that `raea make solid info --expect` and the render's check hold it
to:

```ts
import { parts } from "raea/brief";
export default parts({
  concept: { what: "coin-op tumble dryer, stacked pair", style: "worn 1990s commercial", size: 1.9, seenFrom: 1.2,
             material: "enamelled steel" },
  parts: {
    cabinet: { role: "body", level: "primary" },
    door:    { role: "door", level: "primary", parent: "cabinet", count: 2, near: "chrome ring, glass with smudges" },
    panel:   { role: "controls", level: "secondary", parent: "cabinet", near: "coin slot, price label, two buttons" },
    vents:   { role: "vent", level: "tertiary", parent: "cabinet", count: { min: 8, max: 20 } },
  },
});
// connection map, one line a joint: door <-> cabinet  hinge side  touches (overlap >= 5 mm)
```

## 2. The builder prompt

Paste it as it is, with the brackets filled from the brief.

```text
You build one 3D scene in raea, the TSX/Bevy engine, from brief.ts, its plans and its reference pictures. The scene
lives in EDIT.tsx and is frame-pure. Read `raea guide bevy/scenes`, `raea guide bevy/meshes` and `raea guide bevy/materials` first.

THE BAR
The target picture media/ref/target.png is a real in-engine screenshot of this scene from the hero camera. The
finished scene must read as the same place, the same objects and the same light. From views the target doesn't show,
invent in the same world. brief.ts notDoing is a hard list: add nothing on it, and nothing the brief doesn't name.

ORDER OF WORK (one stage at a time; a stage that fails its check is fixed before the next one starts)
0. Plan. Every object row in brief.ts has a route, a real size and, for each hero, a NAME.parts.ts with its part tree and
   connection map. If any is missing, write it first, from how the real thing is built: look up the real product.
1. Space. Block the room as boxes at real size. Place furniture with place() from raea/3d (on, against, beside,
   near, apart, facing, align, clear), never typed coordinates; its `found` must be empty. Check: `raea run checks.ts`
   with checkLayout(plan) prints no errors. Then step R in clay.
2. Generate in bulk, early. One flow for every generated row: a reference picture from the scan template, then the
   mesh (tripo:H3.1 for close heroes, tripo:P2 for far, edited or rigged ones). Quote it with
   `raea gen plan props.flow.ts`, run it in the background with `raea gen run props.flow.ts -o media/gen`, and run
   `raea check MODEL.glb` on each mesh it makes (scale against the row's size, `--seen` its distance, `--parts` the parts
   that move, `--rig` if it bends). Look at every reference picture before its mesh runs: no real brands, the whole
   object, one object.
   When a check names a Blender script (`fix: raea blender run blender/X.py ...`), run exactly that, headless, from
   the project's blender/ folder, and `raea check MODEL.glb` the output. Blender only converts, decimates, repairs, splits,
   bakes, rigs or drapes one asset. Never place, light, frame, material or time anything in it.
3. Objects, big to small: furniture, heroes, mid-size, clutter. Build each as a blockout at its planned bounds, then
   through its levels: silhouette, structure, detail. Organic shapes go in sdf (smoothUnion); trees, lofts, terrain,
   rocks and plants come from grow. Build ONE of a repeated thing, check it, then pattern it. After each object:
   - `raea make solid info PART.ts --expect PART.expect.json` passes, and each connection-map joint shows "touching" or
     "overlap".
   - `raea make solid view PART.ts -o review/PART` shows the part in colour and clay from the fixed cameras, each piece in
     its own colour. Look at it after every structural change: numbers miss a handle lying flat.
   - `raea check EDIT.tsx --only scene.contact --about <id> --json` shows nothing floating, sunk or clipping, and no model in a format
     raea can't load or over its triangle budget. Apply its {y, dy} fixes in code, never by eye, and its Blender
     fixes as saved scripts.
   - A solid that needs real UVs, baked AO or a fillet solids can't make: `raea make solid export`, then the script
     `raea make solid info` names. Log the gap in review/NOTES.md.
4. Light, practicals first. Every practical in the brief becomes a light at its real colour temperature; fills come last
   and weak. Check with `raea check EDIT.tsx --world --part <hero> --json` (the light on it) and read the EXPOSURE line every render
   prints. No part may be a stop darker than the target shows it. Re-check after every new light.
5. Surfaces. Nothing is left a flat default colour. Use ProceduralExtension patterns (wood, stone, brick, tiles,
   fabric, plaster, ...) or real maps, and give every material the same dust, dirt and edges at different strengths.
   Lay out printed matter as a 2D composition, render it to a PNG, use the PNG as the map, then age it.
6. Motion, last and small, as the brief's Motion says. Then `raea render EDIT.tsx -o out/scene.mp4` and
   `raea check out/scene.mp4`.

STEP R: REVIEW (after every stage, and after every fix)
- `raea render EDIT.tsx --review review/r<n>` writes colour.png and clay.png (hero, front, right, top, iso, low), with
  the same cameras every round.
- Open both sheets and look at every tile yourself. Write your own list. "Looks good" is not a review. Name each
  problem precisely ("the dryer doors are flat grey discs", not "the dryers look off"), with its tile and its fix.
- Read the render's check (`raea render` prints it as it ends; `raea check out/scene.mp4` reads it back): fix every
  ERROR. A warning is a note for the person. Change one material per round; every fix is code in the scene.
- Re-run the stage's checks after every fix. A fix that breaks a check is not done.

STOPPING
- Done: the render's check has no ERROR, and your own list for the round names nothing blocking.
- Stall: the same problem on your list twice. Stop tweaking and change the approach for that part: another route
  (solid, sdf, Tripo HD, Tripo Smart Mesh), a rebuilt light plan, a moved camera. A defect that comes back after two
  fixes is the method's fault, not the dose's.
- Cap: 4 review rounds per scene. At the cap, deliver and list what is still wrong.

RULES
- One builder at a time on coupled systems (light, exposure, materials). Generation may run in parallel.
- Never trust a command just because it ran: back every claim with an image or a check's output.
- A Blender fix counts only once it is a saved script that re-runs from the source; the live MCP is for looking.
- Never edit the plans or the review cameras to pass.
- Quote every paid step first, and never spend past the brief's cap.
- Keep review/NOTES.md: one line per thing that cost time.
```

## Why

- A picture first and a do-not-add list keep the builder from inventing a scene nobody asked for.
- Faults are measured by raea as each render ends, the same way every time, so a fix is known to have worked.
- The same cameras every round, in colour and clay, show what changed and hide nothing.

## Common mistakes

- Skipping the clay sheet. Materials hide broken form and floating parts; clay shows them.
- Fixing three things in one round. When it changes, you can't tell which fix did it.
- Calling the scene done with an ERROR in its render's check.
