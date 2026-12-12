# People: characters, poses, goals and motion matching

People in a scene are bodies on SOMA's skeleton (`raea/character`; NVlabs SOMA-X, Apache-2.0). A body's pose comes from one place: a held pose, a clip of motion capture at the frame's
time, or a performance the motion matcher works out from where the scene sends the body. Goals on top of the pose put
its hands, feet, gaze and seat on the scene's real things, said in the scene's coordinates.

## What to do

- The body is SOMA's: `raea make clothes` makes the machine's copy once in raea's models folder (`soma/body`: `body.glb`,
  `joint.glb`, `skeleton.json`), and `raea make clothes wear OUT ...` writes a dressed body folder. Import its skeleton:
  `import soma from "./media/characters/soma/skeleton.json" with { type: "json" }`. A body made on MakeHuman's
  game_engine rig before SOMA (joints named pelvis, thigh_l) is refused with a message: make it again on SOMA.
- Register it once (`registerBody(soma)`: its glbs are in `media/characters/soma`) and draw it:
  `<Character body="soma" pose={p} position yaw scale goals />` (`skeleton` and `src` still work). Place it
  with its own `position`, `yaw` and `scale`, never inside an `<Entity>`: its skin's joints are placed in the skin's own
  frame, and entities are flattened before the engine sees them. Use `outline={false}` under a look that draws its own
  ink.
- Break the body up with `glitch={{ explode, scramble, jitter, snap, smear, seed }}` (physics.tsx's `Glitch`, keyed
  per frame): the skin's own triangles break up in its bind pose and the skin still poses them, so it keeps moving
  with the bones; the hull is glitched the same. `smear` is metres in the world, turned into the body's bind pose
  through its heaviest joint. The whole body is one part, so the values bite harder than on a prop: explode 0.05-0.15,
  scramble 0.02-0.06 (higher pulls vertices right across the body into spikes), jitter 0.01-0.03, snap 0.03-0.08.
- Draw echoes of a body with `ghost={{ color, opacity, emissive, emissiveIntensity, unlit }}`: the skin in one flat
  colour (unlit by default, its picture off), see-through under `opacity`, glowing with `emissive` under Bloom, and no
  hull unless `outline` asks for one. Each echo is its own Character of the same body with its own `name` (`soma-echo1`,
  ...) posed at an earlier frame.
- A held pose is bones aimed in the body's frame (x its left, y up, z ahead):
  `held(soma, { [B.upperarm("R")]: [-0.3, 0.9, 0.2], [B.lowerarm("R")]: [-0.1, 1, 0.3] })`. Joints carry SOMA's names,
  which `B` in `raea/character` holds: Hips, Spine1, Spine2, Chest, Neck1, Neck2, Head, LeftShoulder, LeftArm,
  LeftForeArm, LeftHand, LeftLeg, LeftShin, LeftFoot, LeftToeBase, the fingers' LeftHandThumb1 to LeftHandPinky4 (a
  finger's 1 is the bone in the palm, so `B.finger("index", 1, "L")` is LeftHandIndex2), and each with Right.
- Goals, in the scene's coordinates:
  - `hands: { R: { at: MOUSE, point: [0, 0, -1] } }` rests the right palm on the mouse, flat, fingers pointing that way.
    Leave out `point` to bring the hand there as the pose holds it.
  - `feet: { L: { at } }` stands the left ankle over a floor point, with the sole flat.
  - `look: SCREEN` turns the head, with the neck sharing the turn.
  - `sit: { at: SEAT_TOP }` gives a static seated pose.
  - `weight` (0..1) eases all of them in or out.
  - The back leans toward the hands until they're in easy reach; `lean: false` keeps it upright.
- Motion matching (`raea/matching`) walks a body where the scene says:
  - `const lib = motionLibrary(soma, readClips(clips), { locomotion: [...walks, turns, standing], sit: { clip, down, sat, up } })`
  - `const perf = perform(lib, { at, facing, frames, steps })`. Steps are `{ walk: route(from, to, footprints, { bounds }), face }`, `{ wait: s, face }` and `{ sit: seat, for: s }`.
  - Draw `pose={perf.pose(frame)}` with the Character at the origin.
  - Walk to `seatApproach(lib, seat)` before a sit step.
  - `perf.phase(frame)` says when the body is sat, so hand and gaze goals can ease in and out.
  - The routes keep 0.3 m clear of the footprints, which are the scene SDK's `runFootprint`, `modelFootprint` and
    `seatFootprint` boxes.
  - From a scene SDK `Plan`, say where in its terms: `through(room, opening)` is a spot just inside a doorway,
    `before(run, "fridge")` a spot before a unit facing it, and `walkPlan(plan, from, to)` the walk step between them
    round the plan's runs, islands, furniture and seats, inside its walls (`planFloor(plan)` gives the obstacles and
    bounds). A front wall's `at` runs from the right-hand corner.
  - `perf.step(frame)` says which step a frame is in (`walk`, `wait`, `sit`), with seconds since and left, and null
    after the steps: ease a hand goal in while the body waits (`{ hands: { R: { at: HANDLE } }, look: HANDLE }`).

- The motion library is a folder of clip files on SOMA's skeleton, one folder a source (`LIB/<source>/*.json`).
  `bun sdk/raea/tools/library.ts kimodo SKELETON.json LIB wave.clip.json ...` puts `raea make motion`'s clips in it
  (`LIB/kimodo/`, each clip labelled with its prompt; name a clip `STYLE_what`, `Old_walk`, to put it in a style).
  `bun sdk/raea/tools/library.ts index LIB` writes `index.json` (what each clip is), `tables`
  a `.table.json` per clip file (the matcher's per-frame table: pass them as `motionLibrary(..., { table: [...] })` and
  nothing is worked out at load), `styles` its `styles.json`, and `db` the one motion database (`motion.db`). Copy the
  clip files a scene uses next to its edit (the bundler sees only the edit's folder).
- A walk in a state: `perform(lib, { ..., state: "Old" }, { effects })`. A state is a style's name (`Old`,
  `LimpLeft`, `Zombie`), a state's (`sad`, `happy`, `angry`, `proud`, `tired`, `drunk`, `scared`, `crouched`,
  `limp-left`, `walking-stick`; `STATES` in `raea/effects`), a mix (`{ sad: 0.6, "limp-left": 0.8 }`) or measurements
  (`{ trunkPitch: 25, headPitch: 30 }`), on the spec or per step. The matcher picks the library's own frames of the
  style where it has them, at the style's pace; `effects` (`effects.json`) lays what they lack over them (posture,
  amplitude, cadence learned by `learnEffect` from a style's walk against a neutral one; asymmetries, so a limp, are
  kept per side).
- Style measurements (`raea/style`): `styleOf(skel, clip, f0, f1)` gives 23 readable numbers for a stretch
  (speed, cadence, arm swing per side, trunk and head pitch, shoulder raise, knee bend, bounce, sway, asymmetry,
  energy, jerk); `nearestStyles(table, { trunkPitch: 25 })` searches a table of them.
- Actions through a course: `motionLibrary(..., { actions: [CLIP] })`, then a step `{ act: CLIP, anchor, at: [x, z],
  face }` plays the clip with its moment over the obstacle (`anchor`) at the spot, along `face`. Lay the course out
  from what each clip clears: `fitAction(body, clip, "hurdle" | "box" | "duck" | "dive" | "gap")` gives the anchor, the
  run-up and run-out speeds and distances, and the obstacle's place and height. The walks between carry the speed
  through: `{ walk, speed, enter: fit.vOut, leave: next.vIn }`.
- Clothes are made for SOMA's body with `raea make clothes`, never modelled by hand:
  - `raea make clothes make tee --plain --set shirt.length=1.5 --colour "#e8e2d6"` sews one: a sewing pattern cut to
    SOMA, draped on the body and baked, for nothing, in about 20 seconds. `--plain` starts from a plain
    short-sleeved top; each `--set PATH=VALUE` changes one setting. Trousers:
    `--set meta.upper=none,meta.bottom=Pants,meta.wb=StraightWB,pants.length=0.8`. A hood:
    `--set collar.component.style=Hood2Panels`. `raea make clothes settings` lists every setting and what it may be.
  - `raea make clothes make hoodie "a hooded sweatshirt"` takes the pattern from the words instead, as a first guess.
    It says what it made ("made: ..."); correct it with `--set`.
  - Look at the garment's pictures in `assets/clothes/NAME/` (`NAME_front.png` ...) before you wear it.
  - `raea make clothes cover shorts --parts hips,thigh:0.5 --colour "#1f2a44"` lays one on the skin by procedure: for
    what is skin-tight (leggings, a swimsuit, socks). It can't hang free.
  - `raea make clothes wear assets/characters/dressed trousers tee --body assets/characters/NAME --head HEAD_DIR` writes
    a dressed body folder. Register that folder with `registerBody`, and give each garment's glb to `<Character>`
    as one of its `parts`.
- An act the library lacks (wave at the camera, shrug, look at a watch) is made from its words with `raea make motion`:
  Kimodo, run on the machine itself (no cloud GPU). On a Mac it runs on MLX. On Linux and Windows it runs upstream
  Kimodo on PyTorch. Both write the same clip file.
  - `raea make motion "A person waves at the camera" --keys stand.json --seconds 4 --seed 2 -o wave.clip.json` takes about
    8 seconds on a Mac. Say who moves ("A person ..."), as Kimodo's captions do. `--keys` holds the body to poses or
    places on given frames: `bun sdk/body/tools/between.ts` writes standing keys at both ends, so the act starts and
    ends where the walks around it can join it.
  - Each seed is another take, and a take can stand still through its line. `bun sdk/body/tools/makedo.ts SKELETON
    LIBDIR OUTDIR "wave at the camera" ...` makes a stage's `do` lines with three seeds each, and keeps the take
    that passes the body's checks and moves most. A seed is a different take on MLX and on PyTorch, because their
    noise is drawn differently.
  - On a Mac, the first use fetches the motion model (1.1 GB), and the first new line the text encoder (8.8 GB).
  - On Linux and Windows, run `raea setup motion` once first. It needs uv (https://docs.astral.sh/uv) on PATH. It
    makes a Python environment in raea's models folder with PyTorch and upstream Kimodo, then fetches the weights,
    about 26 GB in all. With an NVIDIA GPU the motion runs on CUDA. The text encoder (16 GB in bf16) joins it on a
    GPU of 18 GB or more; on a smaller card it runs on the CPU and needs about 18 GB of memory. Without an NVIDIA GPU
    everything runs on the CPU, which is slower. `raea setup motion --check` says what is set up and where each part
    runs.
  - A line's words are read once and kept, so the text encoder loads once a line.
  - Licences: Kimodo's code is Apache-2.0 and its weights are under NVIDIA's Open Model License (commercial use
    allowed). The text encoder is Meta Llama 3 8B Instruct (Meta Llama 3 Community License) with LLM2Vec's adapters
    (MIT).

```tsx
const perf = perform(lib, { at: [0.4, 0, 2], facing: Math.PI / 2, frames: 450, steps: [
  { walk: route([0.4, 2], seatApproach(lib, SEAT).at, [TABLE], { bounds: ROOM_BOX }), face: seatApproach(lib, SEAT).face },
  { sit: SEAT, for: 5 }, { wait: 1.5 }] });
const ph = perf.phase(frame), on = ph?.stage === "sat" ? Math.min(1, ph.since / 0.7, ph.left / 0.7) : 0;
<Character body="soma" pose={perf.pose(frame)}
  goals={on > 0 ? { weight: on, hands: { R: { at: MOUSE, point: [0, 0, -1] } }, look: SCREEN } : undefined} />
```

## Why

The skeleton is SOMA's, raea's one skeleton for people: 23 joints for the body, the fingers (a bone in the palm
and three phalanges each), the head's eyes and jaw, and 32 twist joints the engine sets. Each joint's rest frame is
the world's, standing in the pose the skin is bound in. The skin is bound to those same joints, so body.glb's bones
are the skeleton's joints by name and a pose turns them directly. A clip is made on that same skeleton, so it plays joint by joint, and
the goals are analytic: two-bone IK, soft over the last 3% of reach so pinned feet don't snap the knees. A performance is
simulated once from frame 0 for its spec, and each frame reads its pose, so a render and a live play agree. The feet
are pinned to the floor while they stand, and switches between clips are blended out over a fifth of a second.

## Common mistakes

- A Character inside an `<Entity>`: the skin goes twice as far. Use its `position`, `yaw` and `scale`.
- A seat goal's `at` at the seat's middle height, or a chair's origin: it is the seat's top surface under the hips.
- A hand goal at the middle of a mouse's box: give the point the palm rests on (its top).
- A performance's `frames` shorter than its steps: it stops where it is. Leave `frames` out and it lasts as long as
  the steps.
- Walks whose arms barely swing read as weightless: keep the library's walks with a real arm swing (about 40 cm at
  1 m/s).
- No standing clip in the library: a body that can't find a still frame never quite stops. Make one ("A person
  stands still, breathing") and put it in.
- A state's walk at the default pace: a style walks at its own, so leave the step's `speed` out and let the state
  set it.
- An obstacle placed by eye: lay it from `fitAction`, or the body clears air beside it.
- Reaching past the arm and the lean (0.9 rad at most): the arm locks straight. Move the seat or the target nearer.
- Forearms in a desk's front edge: the elbows hang lower than a real typist's, a known limit of the elbow's pole.
