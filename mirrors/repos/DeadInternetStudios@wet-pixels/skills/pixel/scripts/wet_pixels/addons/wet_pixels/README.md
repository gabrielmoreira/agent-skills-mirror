# Wet Pixels stage

One JSON plan controls the floor, ledges, sprites, materials, lamps and weather. Keep it beside the source art. Build a fresh standalone project, export an image or update a stage in an existing game.

## First use

Use Python 3.10+ and Pillow 10+. Run `python3 pixel.py` at the top of the program ZIP or source checkout. A wheel installation also provides `pixel`. In the skill, use `python3 -B -m wet_pixels` with the skill's `scripts` folder on `PYTHONPATH`.

```sh
python3 pixel.py doctor
python3 pixel.py plan idle.png --cell 48 48 --ms 100 --cycle -o set.json
python3 pixel.py stage set.json --no-godot -o pose.png
python3 pixel.py stage set.json -o rehearsal
```

Open `rehearsal/project.godot` with Godot 4.8 stable and press **F5**. No plug-in switch is necessary for the runtime. The optional editor plug-in shows registration marks on selected 2D actors.

`plan` looks for an exact same-stem timing file unless you specify timing, cell size, frame count or duration. If several files match, choose one with `--timing`. If a pack contains only one PNG, `plan` selects it. It sizes the viewport from all visible cels, keeping their original pitch. Use `--size W H` for a specific viewport. Without `--cycle` the sun stays at the chosen hour as the lights move.

To choose one animation inside a pack, copy the exact IDs from the catalog. A directory can contain both unpacked files and ZIPs. A file in a ZIP beneath that directory has an ID such as `Monsters.zip!Blue/Walk.png`. When the source is the ZIP itself, the ID is `Blue/Walk.png`.

```sh
python3 pixel.py catalog Monsters.zip -o inventory.json
python3 pixel.py plan Monsters.zip --member 'Blue/Walk.png' -o walk.json
python3 pixel.py stage Monsters.zip --member 'Blue/Walk.png' --timing 'Blue/Walk.aseprite' -o walk
python3 pixel.py import Monsters.zip --member 'Blue/Walk.png' --timing 'Blue/Walk.aseprite' --clip walk -o editable
python3 pixel.py proof editable --scale 3 -o walk-proof.png
```

The PNG supplies the pixels. A matching `.ase` or `.aseprite` supplies dimensions and frame durations for a row-major sheet. An exported Aseprite JSON array or ordered hash also restores trimmed offsets. Rotated atlas cells must be exported upright. For a loose PNG use `--timing path/to/sidecar`. Otherwise give `--cell W H`, optional `--count N` and `--ms N`. Choose one timing method. A lone PNG defaults to a single frame.

The catalog lists potential documentation, duplicate file hashes and skipped entries. Check the creator's terms for your intended use. Keep the pack and its documentation available. The catalog does not grant rights or interpret licenses. ZIPs can use stored or deflated members. Limits include 64 MiB per member, 512 MiB of PNGs scanned per ZIP, 20,000 members and one archive layer. The scanner skips symbolic links. Selected files are read in memory.

## One editable plan

For a handwritten plan, save this example as `set.json` next to a 48 × 48 character sheet named `idle.png`. Swap the example values for the actual measurements. Omit every setting you do not need.

```json
{
  "size": [240, 144],
  "horizon": 84,
  "backdrop": {"color": "#28344f", "material": "matte"},
  "ground": {"color": "#596477", "material": "stone"},
  "actors": [
    {
      "name": "runner",
      "source": "idle.png",
      "cell": [48, 48],
      "ms": 100,
      "at": [114, 105],
      "material": "cloth",
      "inks": {"#fff1e8": "metal"}
    }
  ],
  "platforms": [
    {"name": "step", "at": [204, 110], "size": [52, 16, 11]}
  ],
  "cycle_ms": 12000,
  "keys": [
    {"ms": 0, "hour": 22, "wet": 1, "rain": 0.8, "wind": 0.3},
    {"ms": 4000, "hour": 6, "wet": 0.6, "mist": 0.3},
    {"ms": 8000, "hour": 14, "wet": 0.1}
  ]
}
```

```sh
python3 pixel.py stage set.json --no-godot --at-ms 250 -o layout.png
python3 pixel.py stage set.json -o room
python3 pixel.py stage set.json --at-ms 250 --view shadow --zoom 4 -o shadow.png
python3 pixel.py stage set.json --duration-ms 12000 --fps 30 --zoom 3 -o take.gif
```

A folder holds `paint.png`, `slope.png`, `response.png`, the compiled `stage.json` and `sources.json`.
Composed actors add `ident.png`. A stage using ramp light adds `tone.png` and `ramps.png`.
The receipt in `sources.json` lists source names, fingerprints and supplied `credit` and `license`
notes. Keep it private. A playable project includes selected art. Review it before sharing.
Keep the original input plan to rebuild the scene.

A normal build adds `project.godot`, `stage.tscn` and the runtime add-on. Image output uses a disposable project and the actual graphics device. Set `WET_PIXELS_GODOT` or pass `--bin` for a custom engine location. PNG captures one time. APNG and lossless WebP retain millisecond timing. GIF rounds cumulative time to centiseconds, combines intervals shorter than 20 ms, and reserves colors for the moving sprites. The sampling rate sets the target for light updates. Drawn cel changes remain separate. Use `--no-godot` to write the portable files or see the unlit layout. The preview limit is 8,192 frames.

### One-file Chrome viewer

Use `pixel doctor --require-web` to check Godot 4.8 stable and the matching single-threaded Web release template. Set `WET_PIXELS_GODOT_TEMPLATES` to the folder containing `version.txt` and `web_nothreads_release.zip` if it is outside the standard location. Run `pixel stage set.json -o room.html` and open the file in current desktop Chrome with WebGL 2. Press **?** for help and the engine notices. The export contains the generated viewer and compiled art. It excludes editable sources, receipts and custom game scripts.

## Placing the art

When drafting a plan the tool measures the visible ink across the action. Its automatic frame leaves room for the mirror below the foot where the stage limits permit it. An explicit `size` takes priority. For a hand-placed character check that the distance from the feet to the bottom covers the height of the tallest pose plus a few rows for the wake.

- The camera is orthographic. `size` is the native viewport. The back wall ends at `horizon`. The floor runs from there toward the viewer. An actor's `at` is the pivot's ground contact in screen pixels. Larger y comes closer. `lift` raises the pivot without moving the contact. To stand on a platform, place the actor inside its footprint and set the actor's lift to the platform's lift plus rise.
- Platforms use `at` for the front center at floor level, `size` for [width, rise, projected depth],
  optional `lift` for elevation, and `top` and `front` for independent surface textures. The stage
  draws horizontal and vertical meshes with a fixed viewing direction. The 32 lighting surfaces
  include two base planes, two faces per ledge and one per sprite by default. With `"ranks": true`,
  compatible actors can share a surface. Reserved spares count towards the same limit.
- Substitute a PNG path for a color surface, or set `source` on its object. Surface textures repeat at native pitch from the top left. Use `day_backdrop` alongside `backdrop` for registered day and night paintings of identical size and alpha. The two follow the solar angle. A single painted sky keeps the same motifs at all hours.
- Actors accept a PNG, a local drawing directory, a flat ORA stack or a `source` plus `member`. Use `timing` or supply `cell`, `count` and `ms`. The latter can be one number or a list of individual holds. Other controls include `loop`, `offset_ms`, `flip`, `scale` (integer 1–8), `casts` and `pivot`. By default a loose sheet uses its center x and the lower edge of the last row with alpha 128 or higher across the entire action. Set the pivot explicitly when an effect extends below the feet or an entire sheet is airborne. A saved drawing keeps its own pivot.
- Source paths are relative to the plan. Actor and light names use lowercase letters, digits, hyphens and underscores, beginning with a letter. Keep distinct names. Texture pages share one 4096 × 4096 maximum atlas. The spatial shader uses a cutout threshold of 128. For translucent glows use emission and lights. Keep a full-size alpha original.

For a far skyline use `"backdrop": {"source":"harbor.png","distant":true}`. It follows the global sky and sun and can appear in the water. It receives no local lamp light, shadows or diffuse bounce and sends no local bounce. The default back wall is a nearby surface. Put a separate wall or shed in front of a distant painting if the building should catch local light.

Precipitation falls through the depth of the set. Drops that cross the nearest wall continue beyond the bottom of the view. Their impacts lie outside the visible floor. A roof shelters surfaces beneath it while rain can still pass between the roof and the camera.

## Materials and light

Use `material` for a whole item and `inks` for source colors. Choices are `cloth`, `skin`, `wood`, `stone`, `metal`, `glass`, `light` and `matte`. A three-number array gives specular strength, emission and wet response, each 0–1. Use `swap` to replace source RGB values. An ink assignment still refers to the original color. A bare cutout gets a one-cell bevel. Set `relief` from 0 to 1 to use luminance changes inside the shape. Inspect the normals. A painted shadow does not establish a surface orientation.

For art-directed response give a `normal` PNG with tangent red pointing right and green pointing up, or a `response` PNG with specular, emission and wet response in RGB. Supply a single repeated cell, an aligned sheet, or a matching `source` and `member` object. Transparent areas in an override map retain the automatic response. Baked lighting in the art stays present. Use neutral paint when a lamp has to turn all the way off.

Omitting `lights` gives two stationary studio lights. An empty list turns both off. Use up to eight lamps. Add an explicit orbit when the source should move on its own.

```json
{"name":"torch","at":[128,106],"height":46,"color":"#ff8b41","power":2.4,"range":135,"glow":1,"orbit":[48,10,19],"period_ms":6000,"phase":0.1}
```

`orbit` is the travel amplitude in x, depth and height. Leave it out for a stationary source. `phase` is a fraction of a turn. A zero `glow` hides the visible core while keeping the light. `bounce` scales diffuse light from sampled areas of the current meshes. Zero turns it off. `shadows` and `reflections` are booleans. Shadow rays test individual cutout pixels. Wet horizontal faces trace the current lit pose, ledges and walls. Only registered stage surfaces and stage lamps participate in this solver. Other game meshes, collision and free-camera rendering remain with the game.

To attach a lamp to a moving fixture, give the actor a socket on every cel, including each action. A carried lantern can itself be attached to a hand.

```json
{"name":"flame","attach":{"actor":"lantern","socket":"wick","depth":1},"range":36,"color":"#ffac54","power":2.4,"glow":0.27}
```

The attachment adds `depth` to both depth and lift, keeping the projected pixel fixed. The default is 1, just ahead of the glass. Use an integer from −256 to 256. Omit `at`, `height`, `orbit`, `phase` and `period_ms`. Mounted lamps follow the resolved pose and cannot be dragged. The halo follows the visibility of the bulb, so it can spread over a floor edge and disappear behind an opaque post.

Free lamps allow pointer dragging near the bulb by default. Use `"draggable":false` to reserve a free lamp for game code. `move_light(name, foot, height)` returns false for a missing or mounted light or a nonfinite position. `set_light` can tune either kind.

### Sunlight, open sky and reflected color

The optional `environment` object belongs at the top level of the plan. This example gives the floor a cooler fill and deepens the shade under roofs.

```json
{
  "environment": {
    "sun_energy": 1,
    "sky_energy": [0.72, 0.84, 1],
    "sky_occlusion": 0.8,
    "occlusion_radius": 48,
    "bounces": 2
  }
}
```

`sun_energy` multiplies directional light. `sky_energy` multiplies diffuse fill in red, green and blue. Both use linear energy values from 0 to 4, with 1 as the default. These scales preserve the clock, the sky painting, the lamps and self-lit inks. To make a dark room, turn off both the sky and sun, then check the lamps and the green channel of each response map.

`sky_occlusion` ranges from 0 to 1 and defaults to 0. At positive strengths the stage tests twelve rays toward the open sky through the current cutouts. A nearby roof blocks more fill than a high one. `occlusion_radius` sets the reach of these rays in world pixels from 1 to 8192, default 48. Turning off shadows also disables this test.

`bounces` chooses one diffuse transfer by default. At 2, the stage samples light reaching each patch from the other patches and carries that color to the next surface. Wet reflections also include indirect light. Both passes run on the current pose, so a jump in time needs no warm-up frames. This is a sampled approximation. Very small patches and thin obstructions can be missed. The extra pass and sky rays cost more on large stages.

Set `hour` from 0 to 24 and `wind` from −1 to 1. `rain` and `snow` control precipitation, `wet` and `cover` control surface water and settled snow, and `mist` controls atmospheric depth. All five are 0–1. Separate surface values let the rain stop while the floor stays wet. Cycle keys start at 0 ms, increase to below `cycle_ms` and interpolate back to the first. Hours take the shorter route across midnight. Omitted values come from the top-level climate. The light, actor and precipitation clocks are independent. Matching endpoints for one clock cannot guarantee a seamless movie of all three.

## Clothing in rain and wind

Add `"fabric": true` to an actor to let the entire drawing absorb rain. For a character with a face and equipment, select the clothing. Start with one actor and inspect `--view weather` before adjusting its lights.

```json
{
  "name": "traveler",
  "source": "traveler",
  "at": [114, 105],
  "fabric": {
    "layers": ["coat", "sleeve"],
    "colors": ["#206060", "#398778"],
    "soak_ms": 1600,
    "dry_ms": 3800,
    "strength": 1
  }
}
```

All selectors are optional. A pixel must match every supplied selector.

- `layers` names paint layers in a drawing. Only the frontmost visible paint at that pixel counts. A hand over the sleeve keeps its own finish. On an actor with clips, use layer names that exist in every clip.
- `colors` matches exact `#RRGGBB` values before `swap`. This works on a flat PNG.
- `mask` accepts a local PNG or a `source` and `member` object. Use white for cloth and black or transparency for protected areas. Luminance and alpha each need to reach 128. Supply one cell to repeat or a sheet registered like the paint.

`rain` wets exposed fibers first. The inner folds take longer to soak and to dry. Saturation darkens the dye, changes highlights, colors the light returned to nearby surfaces and appears in reflections. `wet` controls the ordinary surface film independently. A wet floor alone leaves dry cloth dry. `strength` scales the effect from 0 to 1. The time settings above are the defaults, in milliseconds. Use integers from 1 to 600000. They set the pace of absorption and evaporation. A light shower can reach a balance below full saturation.

Without climate keys the fabric starts dry. A repeating climate starts with the moisture left over from the previous period. The compiler traces wind-driven rain through platform tops, including holes in their alpha masks. The wearer's registered pivot is the sampling point for the whole garment and its attachments. An umbrella painted into an upright sprite does not provide shelter.

### Make wind poses from a painted strip

Paint one horizontal sash with its tied end at the left. A single PNG, a flat OpenRaster stack or a one-cel drawing works. Keep the visible strip at least two columns wide and no taller than its length.

```sh
pixel wind sash.png -o breeze
pixel stage breeze/plan.json --no-godot --at-ms 1200 -o layout.png
pixel stage breeze/plan.json -o room
```

Open `breeze/strip` as a Wet Pixels drawing to edit any pose. The default is nine wind strengths, each with eight 80 ms cels. Set `--groups` from 2 to 64, `--phases` from 1 to 64 and `--ms` from 1 to 600000. Include the whole drawing in the stage atlas budget. In the generated plan, a breeze builds, the cloth takes on rain, then the wind reverses.

The command trims transparent margins and draws one unit of length per source column along a curve. The slack group hangs still. A traveling wave bends the other groups. Layers share the same coordinates, and tangent normals turn with the surface. The new drawing gets a fixed `tie` and a moving `tip` socket. Keep the original for its earlier timing and registration. Check fine patterns at diagonal angles. A wide strip can lose individual details when sampled on the pixel grid. The one-pixel cord mode keeps a separate pixel for each mark.

To use the result on a character, put the `strip` folder next to your plan. Reuse its actor entry, remove `at` and `lift`, and add an `attach` object as below. Keep its saved pivot and the generated phase count. You can also draw every wind pose by hand.

### A scarf tied to a moving shoulder

Put a socket named `knot` on each frame of the traveler's drawing, for example `doc.frames[i].sockets["knot"] = (14, 6)`. Add the scarf later in the same `actors` list. Give the scarf a pivot at its tie. The example uses an 8 × 8 cel, two frames per wind strength and two or more strengths.

```json
{
  "name": "scarf",
  "source": "scarf.png",
  "cell": [8, 8],
  "pivot": [1, 1],
  "ms": 100,
  "fabric": true,
  "wind": {"phases": 2, "direction": 1, "gain": 1, "response_ms": 180, "wet_weight": 0.44},
  "attach": {"actor": "traveler", "socket": "knot", "depth": -1}
}
```

Draw groups in reading order from slack to fully extended. Each group has the same number of phases and frame durations. For a two-cel sheet with just one hanging and one extended drawing, use `"wind": {}` and a shared hold. The stage picks a strength and keeps the phase clock running as the wind changes. A wind actor uses one sheet or drawing. Put action clips on the wearer. An unattached wind actor can sit at a fixed `at` point, as on a flagpole.

- `direction` is 1 for art drawn to the right, −1 for left, or 0 to keep the authored facing. Opposing wind mirrors the drawing about its pivot. `flip` still reverses the result.
- `gain` multiplies the airflow, from 0 to 16. `response_ms` controls lag from 0 to 600000 ms. Zero follows the air immediately. A wet scarf loses a fraction of its lift according to `wet_weight`, from 0 to 1.
- `attach` follows a socket across action changes, scale, facing and placement. Omit the child's `at` and `lift`. `depth` ranges from −256 to 256, with −1 placing the attachment just behind its wearer. The child's scale and facing remain independent.

`--no-godot` respects wind poses and attachment placement in unlit paint. Use the actual runtime for wet dye and light.

For a rigid tool add `"follow_flip": true` inside `attach`. The item mirrors about its own pivot when the wearer turns away from the plan's original facing. The default keeps its orientation independent. Position always follows the socket. Set `"snow_catch": 0` on a blade or lantern to keep its edge readable. Values from 0 to 1 scale the settled cover on that actor. The default is 1.

### Rooted foliage

For a tree, crop or reed, paint the grounded part in full. Put each moving cluster on its own named layer with enough transparent margin for its travel. Use integer offsets for a complete group of leaves. Whole layers preserve the color pattern and holes inside a cluster. Keep any matching material layers on the same track.

Save a motion file such as `sway.json` for a one-cel drawing named `tree` with layers `crown` and `tips` and a socket named `bud`.

```json
{
  "tracks": {
    "crown": [[0,0],[1,0],[1,0],[0,0]],
    "tips": [[1,0],[2,-1],[3,-1],[2,0]]
  },
  "levels": 2,
  "sockets": {"bud":"tips"}
}
```

```sh
pixel wind tree --clusters sway.json --ms 110 -o grove
pixel stage grove/plan.json -o grove-view
```

Each track describes the same number of phases at full right wind. Left wind reverses x alone. `levels` counts strengths per side, 1–31, default 3. Omit `sockets` if no marks should move. The default hold is 100 ms. Unlisted layers and marks stay anchored. The tool rejects travel that clips painted pixels. The Python equivalent is `wind.clusters(drawing, tracks, levels=2, ms=110, sockets={"bud":"tips"})`.

Use the resulting `grove/clusters` drawing with `"wind":{"signed":true,"phases":4}`. The order is strongest left through calm to strongest right. Supply an odd number of groups with identical phase timing and omit `direction`. A gust selects a pose in world space. An asymmetric trunk keeps its facing. Existing one-sided cloth banks keep their mirror behavior.

### Pinned cloth

Use an upright hanging piece for a coat tail, cuff or pennant. Set the pivot on the seam. Keep a complete drawing underneath it. For example, put this actor after a wearer with a `hem` socket on each cel.

```json
{
  "name": "tail",
  "source": "tail.png",
  "pivot": [4, 0],
  "attach": {"actor": "wearer", "socket": "hem", "depth": -1, "follow_flip": true},
  "fabric": true,
  "drape": {"pin": 2, "reach": 3, "response_ms": 170, "wet_weight": 0.5}
}
```

`pin` fixes the first rows of the source cell, starting at the top. The pivot's y must be between zero and `pin`. A saved drawing carries its own pivot. `reach` limits the free end in source pixels, from 1 to 32 and at most the number of unpinned rows. The atlas adds `reach + 1` transparent columns on each side. Adjacent rows can move apart by at most one pixel. `response_ms` controls how quickly the panel follows a gust. `wet_weight` sets the fraction of travel lost at full saturation.

All ink in this actor bends, including its material, shadow, reflection and registered points. A fabric mask controls moisture only. Keep the face and hard gear on separate actors. Use one of `wind`, `drape` or `drift` per actor.

## Interactive ground

Use `pixel plan actor.png --interaction -o set.json` or add an `interaction` object to the top level of a plan. Without the object, the stage allocates no simulation grid. An empty object enables both effects across the ground. This example restricts the simulation to a strip.

```json
{
  "size": [240, 144],
  "horizon": 88,
  "interaction": {
    "surface": "ground",
    "area": [16, 94, 208, 42],
    "water": true,
    "snow": true
  }
}
```

Choose `ground` or the top of one platform, for example `bridge-top`. The optional area is `[left, back, width, length]` in native x and projected depth, before subtracting the platform lift. It must fit the face and contain at most 32,768 pixels. The two switches enable physical disturbance. The plan's `wet` and `cover` control how much water and snow are present. Keep at least one switch enabled.

The floor's alpha cutout, painted water response and overhead platform masks define the patch. A transparent hole or dry material stops the flow. Roofed pixels stay dry. An interactive scene uses `"environment": {"shelter": "fixed"}` so gusts change the path of falling rain and snow while the protected footprint stays still. Other plans can select `fixed` or keep the original `wind` behavior.

### Steps and sweeps

Add `"footsteps": ["left", "right"]` to a walking actor that has those named contacts in its source drawing. Mark each foot only while it bears weight. The first live tick with a contact within one pixel of the patch height plants it. A held foot stays planted until lifted or omitted. A single foot in use needs only one contact name. For game-driven landings omit `footsteps` and call the method directly.

```gdscript
stage.footstep(Vector2(82, 110), 1.0, -1, 1.0)
stage.sweep_surface(Vector3(90, 110, 9), Vector3(118, 110, 0), 0.8)
var here: Dictionary = stage.surface_at(Vector2(116, 110))
```

* `footstep(at, strength = 1, facing = 1, size = 1)` takes an unlifted `Vector2(x, depth)`. Use −1 to face left. Size scales the sole from 0.5 to 4. Automatic contacts use the actor's scale.
* `sweep_surface(a, b, strength = 1)` takes two `Vector3(x, depth, lift)` points. It clips a stroke against the patch and the band from one pixel below to four above its surface. The impact weakens with height. A stroke can also hit a loose sprite in the air. Both methods cap strength at 2.
* `surface_at(at)` returns an empty dictionary for a hole or a point outside the area. Otherwise it reports `lift`, `covered`, relative `water`, `velocity` in projected pixels per second, snow `pressure` and loose `bank`. Water can pile above its resting level. Snow compaction remains in memory through weather changes.
* `reset_interactions()` clears water disturbances and prints, releases planted contacts and restores loose actors. It keeps the clock and lighting overrides. The viewer's **0** key resets the whole scene.

### Loose sprites

Give each leaf or scrap its own actor, for example

```json
{
  "name": "leaf",
  "source": "leaf.png",
  "at": [170, 110],
  "lift": 48,
  "drift": {"rest_frame": 0, "fall_speed": 20, "wind_gain": 1}
}
```

The pivot starts on or above a solid pixel of the patch. Use a single sprite, sheet or drawing. A loose actor owns its position, so it cannot use `attach`, `clips`, `footsteps` or manual `place_actor`. Each uses one of the stage's 32 surfaces. `rest_frame` is a visible zero-based cel. `fall_speed` ranges from 1 to 200 native pixels per second and `wind_gain` from 0 to 4. A leaf tumbles, settles and holds its rest cel. A gust can lift dry material. A wet piece rides the surface current. Nearby steps and strokes disturb either. Banks and patch boundaries confine movement.

### Simulation time

The viewer advances live effects in fixed 1/60 s steps. To own the clock, call `stage.set_process(false)`, group edits with `stage.defer_updates = true` and call `stage.advance(delta)` from your game. Use `stage.advance(0.0)` to submit pending edits without an impact. An explicit `advance` runs even when automatic playback is paused. Automatic contacts are sampled at the simulation rate. For a shorter event send the impact directly.

`wet_pixels_seek(ms)` samples the authored animation, lighting and weather. It leaves live
disturbances and loose positions alone. An image or movie produced by seeking a fresh stage
shows the authored layout.

Use the current add-on or set `"state": true` in a standalone plan to save live effects.
Keep `var_to_bytes(stage.save_state())` with your own game data. Pass the decoded dictionary
to `stage.load_state(snapshot)`. A mismatched bed or incompatible save returns `false`.
For debugging, set `stage.journal = true` before playing and call `stage.seek_live(ms)`
to rewind to a recorded time. The next input or advance replaces the old future.

## Sprite Fusion effects

Use a `vfx` array in the editable plan. Run `pixel vfx list` for all 25 [Sprite Fusion effects](https://www.spritefusion.com/pixel-art-vfx) and named variants. Keep the [MIT notice](SPRITE_FUSION_LICENSE.txt) with the add-on.

```json
"vfx": [
  {"name":"guard", "kind":"shield", "attach":{"actor":"courier"}, "scale":0.65},
  {"name":"spark", "kind":"impact", "attach":{"actor":"courier","socket":"hand","depth":1}, "autoplay":false},
  {"name":"torch", "kind":"fire", "at":[120,72], "seed":5, "light":0.75}
]
```

The pivot or socket is resolved after the actor's current action, drape and facing. A mount and a fixed `at` position are mutually exclusive. Use `offset` for an extra screen-space shift. `start_ms`, `duration_ms`, `fps`, `loop` and `autoplay` control playback. `seed`, `scale`, `angle`, `flip`, `intensity`, `palette` and `wind` adjust the drawing. Four additional lights serve the brightest active effects. Rain and snow respect the stage's shelter setting. To accumulate snow or soak clothing, set the stage weather too.

Call `stage.play_vfx("spark")` at a contact event, or pin that play with `stage.play_vfx("spark", Vector3(x, depth, lift))`. The latter leaves the actor free to move away. `stop_vfx(name)` stops playback and `restore_vfx(name)` returns to the authored schedule. `vfx_pose(name)` returns the last active point, facing and cel index or an empty dictionary. The same calls participate in deferred updates, saves and live replay.

## Directing a take

| Input | Effect |
| --- | --- |
| Drag near a free bulb, then right-click | Move it, then restore free lamps to their authored positions or paths |
| Shift-click or Shift-drag | Plant a foot or sweep through an interactive patch |
| Space or A | Pause everything or hold body poses while wind and moisture continue |
| B | Cycle calm, left wind and right wind |
| W | Compare dry fabric with its live state while absorption continues |
| T, D, N, [ or ] | Run the sun, jump to noon or midnight, step an hour |
| R, S, C | Rain, snow or clearing weather |
| G or V | Toggle bounce or cycle diagnostic views |
| 0 | Reset the scene and clear live surface state |

`--view` selects `lit`, `paint`, `normals`, `shadow`, `bounce`, `reflection`, `weather` or `depth`.
A black region in the shadow view has at least one blocked source. In the weather view, red
shows settled snow, green shows ripples or a sheen on cloth, and blue shows wetness.
For light diagnostics the current viewer also accepts `sky`, `sun`, `lamp`, `secondary`,
`blocker`, `key`, `energy` and `step`. Use `pixel why set.json X Y --ms 5600` to trace a pixel.

## Reuse in an existing Godot 4.8 project

From the folder with the editable plan, supply the existing game's path.

```sh
pixel godot sync-stage dock set.json --project ../MyGame --dry-run
pixel godot sync-stage dock set.json --project ../MyGame
pixel doctor --project ../MyGame
```

Both runs check the destinations before writing. The first reports changes only. The second
installs the matching add-on under `res://addons/wet_pixels` and sends `stage.tscn` with its
required PNGs to `res://wet_pixels/stages/dock/`. A matching manually installed add-on stays
unmanaged. The game keeps its settings, main scene and existing scripts. The source plan
and receipts stay outside the generated stage. The textures contain selected artwork.

Sync again to refresh the same stage. Keep the hidden ownership files with the generated
resources. An unexpected local edit stops the update. Preserve it in a separate source plan
or choose another name. For manual copies, keep the scene beside `paint.png`, `slope.png`,
`response.png` and any generated `ident.png`, `tone.png`, `ramps.png` and `vfx.png`. Moving a standalone
project's main scene also requires updating `run/main_scene` in its `project.godot`.

Use the Compatibility renderer, a viewport at the plan's resolution and integer display scaling. The stage creates its own current Camera3D. Use a dedicated SubViewport if the game already has a camera. Instance the synced stage as `Stage` below your game node. Sync defaults to `interactive = false` for game input. Set `interactive` in the plan if desired.

```gdscript
@onready var stage = $Stage

func _ready() -> void:
    stage.interactive = false
    stage.set_hour(18.5)
    stage.set_weather({"rain": 0.7, "wet": 1.0, "wind": 0.3}, 2.0)
    stage.place_actor("runner", Vector2i(135, 105), 0)
    stage.pose_actor("runner", 250)
    stage.move_light("light-1", Vector2(102, 110), 34)
```

Use `pose_actor("runner", -1)` to release the held pose. `wet_pixels_seek(ms)` samples absolute time. Disable `playing` to hold it. Keep game code in a parent scene so a new export can replace the artwork independently.

- `set_hour(18.5)` holds sunset as the weather and actors continue. Call `follow_sun()` to return to the plan's hour.
- `set_environment_light(0.0, Vector3(0.013, 0.025, 0.073))` cuts direct sun and leaves a faint blue sky. Use `restore_environment_light()` to recall the plan.
- `set_surface_light("backdrop", 1.0, 0.0, 0.2, 0.0)` gives a distant painting its full emission and one fifth of its outgoing diffuse light. Foreground lamps and indirect light no longer illuminate it. The arguments after the name scale emission (0–4), local lamps, outgoing diffuse light and incoming diffuse light (each 0–1). Omitted scales are 1. Use `restore_surface_light("backdrop")` to remove that override.
- Set `stage.defer_updates = true` to group actor and light edits into one upload at the next
  process tick. If your game owns the clock, finish each group with `stage.advance(delta)`.
  Use `stage.advance(0.0)` to submit pending edits without advancing time. The default is
  immediate updates.
- `set_weather({"rain": 0.0}, 1.0)` changes just the rain. Start a slower transition for `wet` to let the ground dry. Water and snow cover take the full interval. Airborne effects ease into place during the first 48%. Use `set_weather({})` to resume the plan.
- `fabric_wetness("traveler")` returns a `Vector2` with exposed fibers in x and inner folds in y. `set_fabric_wetness("traveler", 0.7)` pins the saturation before strength. Pass −1 for live rain. An attached scarf has its own material settings.
- `set_relative_wind("scarf", -0.3)` adds local airflow to this wind actor only. Use values from −1 to 1 and return to 0 at rest. For a global gust that also affects rain, use `set_weather({"wind": -0.7}, 0.8)`.
- For a reproducible seek, use climate keys and authored placement. A game that moves the wearer under a roof supplies the history of those moves. Keep a monotonic clock for live edits. To replay a path, replay its contact and weather changes.
- `set_light("light-1", Color("#ff922c"), 2.4, 140.0, 0.6)` sets the color, power, range and visible glow. Set power to zero to extinguish the lamp. `release_light("light-1")` resumes its path. `restore_light("light-1")` also restores its original appearance.

## Switching actions

Replace one actor in the plan with this form. Shared material and pack fields apply to all clips. A clip can override them. Use a different `source` for each clip if the sheets are separate files. The first named clip plays by default. Give `initial` explicitly when exporting a pose or movie.

```json
{
  "name": "runner",
  "at": [114, 105],
  "initial": "idle",
  "clips": {
    "idle": {"source": "idle.png", "cell": [32, 32], "pivot": [16, 30], "ms": 120},
    "swing": {"source": "swing.png", "cell": [64, 48], "pivot": [18, 44], "ms": 80, "loop": false}
  }
}
```

The compiler pads the drawings around a shared pivot. It applies the same padding to the normal map and surface properties. The actor uses one surface. All padded frames count toward the atlas limit. A `pivot` is measured from the top left of an individual cel, typically on the lower boundary of the planted foot. For a jumping action, mark the implied ground contact.

```gdscript
func attack(facing_left: bool) -> void:
    stage.flip_actor("runner", facing_left)
    stage.play_actor("runner", "swing", true)

func _process(_delta: float) -> void:
    if stage.actor_finished("runner"):
        stage.play_actor("runner", "idle")
```

Replaying the current action does not restart it unless the third argument is true. A one-shot holds its final cel. `actor_finished` becomes true at the end of that hold. A missing actor or clip makes `play_actor` return false. Game code decides which action comes next.

### Read the pose

`stage.actor_pose("runner")` returns an independent snapshot of the last resolved cel. After batched edits, advance or seek before reading it. An unknown actor returns an empty dictionary.

| Key | Meaning |
| --- | --- |
| `clip`, `frame`, `ms` | Action name or an empty string, zero-based frame within the action or sheet, duration of the hold in milliseconds |
| `flipped`, `pivot` | Actual facing flag and registered `Vector3(x, depth, lift)` |
| `sockets`, `contacts` | Named `Vector3` points transformed by clip padding, scale, facing, placement and any panel bend |
| `boxes` | Named projected `Rect2` bounds in native screen pixels |
| `events` | Ordered labels on this cel. A held cel returns the same labels on every read. |

Project a point with `Vector2(point.x, point.y - point.z)`. Use the original three components when passing it to a stroke. Sockets and contacts live on pixel boundaries, so mirroring uses cell width minus x. Keep combat rules, event dispatch and collision in the game.

## Side views and swimmers

Use the scripts directly in an existing Godot scene. Create a 3D world in a
SubViewport at the native pixel size. Give the viewport its own World3D if
more than one camera can run at once. Display it with nearest filtering.

```gdscript
const Diorama = preload("res://addons/wet_pixels/landscape/diorama.gd")
const Swimmer = preload("res://addons/wet_pixels/swimmer.gd")

func place_animal(water: SubViewport, drawing: Image) -> void:
    var room := Diorama.new()
    water.add_child(room)
    room.configure(water.size, 19.0)
    var ink := Swimmer.cutout(drawing)
    if ink.is_empty():
        return
    var paint := StandardMaterial3D.new()
    paint.albedo_texture = ImageTexture.create_from_image(ink)
    paint.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
    paint.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
    var animal := Swimmer.new()
    room.add_child(animal)
    animal.rig(Swimmer.carve(ink), paint)
    animal.scale = Vector3.ONE * 56.0
    animal.position = room.upright(Vector2(90, 62), 85.0)
    animal.pose(0.25)
```

The drawing should face right with a transparent surround. Keep the trimmed
image and the mesh together. A school can share a mesh while each animal has
its own 17 bone poses. Advance `pose` in cycles. Use `Swimmer.pin(ink, pixel)`
once on the prepared image, then `animal.follow(pin)` after each pose for a
moving attachment. The result is local to the animal. Apply the animal's
transform to put it in the room.

Use `room.paper(row, material)` for a vertical painting at a floor row and
`room.floor_sheet(material)` for the horizontal plane. The materials supply
the colour and reflection. A point on the painting reflects across its own
contact row, so a nearby hull can sit closer to the viewer than the far bank.
Use `room.pixel(point)` for the projected position after moving the camera.

For frame events, keep one `cue_track.gd` instance per actor. Pass the same
array to `cross(frames, index, wrapped)` on each update. This returns all
markers crossed, including skipped cels. Call `finish()` to collect the end
of a completed clip, or `seek()` to discard the rest of an interrupted one.

### Preparing native art with Python

With Pillow and NumPy installed, keep the full page as a separate image.
Supply a transparent, isolated drawing for the individual sprite.

```python
from PIL import Image
from wet_pixels import cane, chromolith, undulation

with Image.open("scan.jpg") as source:
    chromolith.page(source, 168, pigments=32).save("plate.png")
with Image.open("cutout.png") as drawing:
    chromolith.sprite(drawing, 56, pigments=14, eye=(0.13, 0.39, 0.012)).save("study.png")

pole = cane.bend((43, 61), 42, -0.85, 0.72)
thread = cane.droop(pole.tip, (97, 88), 64)
exposure = undulation.beat(56, 0.25, origin=(15, 23, 0))
```

The span includes padding and sets the longest edge in pixels. The optional
eye uses fractions of width, height and width for x, y and radius. The fill
palette reserves up to three additional colours for outlines and glints.
Keep an unprocessed copy for comparing the silhouette and narrow marks.

`cane.bend` uses clockwise radians and preserves material length.
`pole.at(distance)` locates a guide along the shaft. `cane.droop` fits a
gravity curve between two sockets. `undulation.beat` is a drawing helper
whose left-facing rest pose starts at the mouth and extends along positive
x. Sample its chain at any phase to draw or compare individual exposures.
