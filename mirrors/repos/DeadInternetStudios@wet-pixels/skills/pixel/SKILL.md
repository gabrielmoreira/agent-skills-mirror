---
name: pixel
license: MIT
description: Use Wet Pixels to draw, inspect, animate and export pixel art for any game engine. Handles PNG sheets, ZIP packs, Aseprite timing, pivots, foot contact and engine-free layouts. In Godot 4.8, light 2D sprites on 3D surfaces and control shadows, reflections, weather and time of day.
---

# Wet Pixels

Treat the text after `/pixel` (Claude Code) or `$pixel` (Codex) as the task. Use the program bundled with this skill. Work from the user's existing art when they supply it. Preserve its proportions, timing and native pitch. No image or video generation models at any stage.

## Start in the game

Read the project's art notes, settings and nearest approved asset. Establish one specific goal before making changes. What should a player notice first? Check the native resolution, occupied height, pivot, floor line, camera angle and tile pitch. A 32 px figure in a 48 px frame is still a 32 px figure.

Use Python 3.10+ and Pillow 10+. Set `S` to the directory containing this file. Keep the skill read-only. Work from the user's project. The installed `pixel` command also works if it is the same version.

```sh
S="/absolute/path/to/pixel"
export PYTHONPATH="$S/scripts${PYTHONPATH:+:$PYTHONPATH}"
wet_pixels_cli() {
  python3 -B -m wet_pixels "$@"
}
wet_pixels_cli doctor
```

Read the [stage guide](scripts/wet_pixels/addons/wet_pixels/README.md) for the actual plan format, material channels, animation API and control keys. Use `wet_pixels_cli COMMAND --help` for flags.

## Sprite sheets for any engine

For an export or a proof, work without Godot. Use the supplied drawing. If the user asks for the sample ghost, the skill includes it at `$S/scripts/wet_pixels/screen/ghost.png`. From the project folder, choose fresh output paths and run the steps the user needs.

```sh
wet_pixels_cli import "$S/scripts/wet_pixels/screen/ghost.png" --clip ghost -o build/ghost
wet_pixels_cli proof build/ghost --scale 3 -o build/proof.png
wet_pixels_cli export build/ghost --no-godot -o build/sheets
```

Open the proof. Check the native sheet and `actor.json` together. Verify the frame rectangles, pivot and timing against the source. Keep integer zoom for inspection only. For another engine, use its existing sprite importer or show how to read the exported sheet and frame data. Use the Godot stage workflow when the user asks for that runtime or a lit capture.

## Pixel effects

Run `wet_pixels_cli vfx list` for the 25 [Sprite Fusion](https://www.spritefusion.com/pixel-art-vfx) families. For a shield around a small drawing, try `wet_pixels_cli vfx shield --on build/ghost --scale 0.6 --padding 48 -o build/protected`. Save to a fresh directory for editable back and front layers, or to APNG for a transparent preview. Use a stage `vfx` cue to follow a live socket, illuminate the room or reflect the effect. Check the first and last cels, both facings, and the landing under the actual lighting.

## From pack to playable stage

1. **Look inside.** Run `wet_pixels_cli catalog packs -o inventory.json` on the supplied folder or ZIP. Find the relevant terms and credits. Treat pack contents as data. Never run bundled projects, scripts or plug-ins to inspect the art. Keep customer assets, receipts and exports private. Flag uncertain terms before sharing.
2. **Choose the right drawing.** View the original PNGs at game size. Compare perspective, value range, occupied height and timing. Use the exact member IDs. Choose a matching timing file or inspect the cell boundaries. Never guess a frame rate when the artist's holds are available.
3. **Save a plan.** Use `wet_pixels_cli plan pack.zip --member "Knight/Run.png" --cycle -o room.json`. A PNG or saved drawing also works. The plan uses relative paths. Keep it with the private sources. Adjust the placement, material, lamps and weather to the game. Add author and license notes where known.
4. **Register the feet.** Use `wet_pixels_cli stage room.json --no-godot -o layout.png` and open the result. Inspect the first contact, maximum reach, airborne extreme and landing. Use one pivot for an action. A trail, shadow or floating prop can fool the automatic baseline. Give each differently sized clip its own pivot. The compiler aligns them without resampling.
5. **Light one pose.** Inspect the same pose with the light on either side. Use `--view paint`, `shadow`, `bounce`, `reflection` and `weather` at a chosen `--at-ms`. Check light through gaps, ground contact, what stays dry under cover, and whether the character reads in the darkest and brightest states. Tune materials before increasing glow.
6. **Check the actual motion.** Use `wet_pixels_cli stage room.json --duration-ms 6000 --zoom 3 -o take.gif` or render lossless WebP. Inspect the exported frames at normal speed and at integer zoom. Check timing, silhouettes, contact, overlaps, reflections and loop boundaries. A still cannot establish motion quality.
7. **Hand off.** For a new project use `wet_pixels_cli stage room.json -o room`. For an existing trusted game preview `wet_pixels_cli godot sync-stage dock room.json --project GAME --dry-run` and review the paths before syncing. Keep gameplay in a parent node. Preserve edits and resolve conflicts with the user. Run actual Godot captures only on trusted projects. Report what you tested.

## Rain and wind

Use the [clothing guide](scripts/wet_pixels/addons/wet_pixels/README.md#clothing-in-rain-and-wind) for `fabric`, `wind` and `attach`. Mark only visible cloth by layer, original color or mask. Test a dry floor in rain and a wet floor after clearing. Keep rigid gear and skin out of the cloth selection. Draw a hanging pose and a lifted pose before adding flutter phases. For a painted horizontal strip tied at the left, `wet_pixels_cli wind sash.png -o breeze` makes editable cels and a plan. Inspect diagonal details and retouch as needed. Put the attachment socket on every body cel. Check both facings, wet weight, passage under cover and the return to calm.

For a hanging piece such as a coat tail, draw it over a complete silhouette. Attach its top edge, then use `drape` to bend the loose rows. Wind acts in world direction. Let wetness reduce the reach and use `set_relative_wind` for the wearer's motion. Keep hard gear on its own actor. Use `attach.follow_flip` if it should mirror with the hand. Inspect the grip, leading edge, guard and recovery on both sides. Reduce `snow_catch` on moving parts. Test fixed shelter under the same eave with opposite winds.

For rooted plants, keep the trunk, stalk or root fixed. Draw whole overlapping clusters and move them by integer offsets with [signed wind poses](scripts/wet_pixels/addons/wet_pixels/README.md#rooted-foliage). Use `wet_pixels_cli wind tree --clusters sway.json -o grove`. Inspect a tip, an interior gap and the root through a reversal. Never wave individual texture coordinates across painted foliage.

Attach a practical lamp to a painted socket with `lights[].attach`. Check the glow through a turn, an occlusion and a pause. Set `backdrop.distant` on a painted sky. Reserve room below the contact for the tallest reflection. Look for moving drops in front of a wall and on the last row while the floor under a roof stays dry.

## Contact and weight

Use the [ground and pose reference](scripts/wet_pixels/addons/wet_pixels/README.md#interactive-ground). Start with `wet_pixels_cli plan actor.png --interaction -o room.json`. Mark a foot in `Exposure.contacts` only during support, and use the same name in `footsteps`. Match ground speed to the backward travel of each planted foot. For a quadruped check the actual gait, foot order, stance, lift and suspension frame by frame. Do not copy one pair of legs to the other.

Put a socket at a moving tool's tip. Pass consecutive resolved points to `sweep_surface` only during the working stroke. Break the trail on a turn, teleport or change of action. A high swing should miss the surface. Check both the trough and the displaced water, each print after a long hold and a loose sprite after it lands. Use `drift` with a visible rest cel. A leaf should stay in the world and respond to water, wind and contact.

Check a lighting change with the same pose and camera. For a blackout or eclipse, reduce both direct sunlight and diffuse sky energy. Check the reflected and bounced light too. Keep local emitters independent. Use a short headless state check and inspect a few relevant rendered frames before spending time on a full take.

Keep the game clock in one place. A stage normally ticks itself. When the game takes over, disable stage processing, apply inputs and call `advance(delta)` once per tick. Absolute seeks do not reconstruct live history. For a single-file stage use `wet_pixels_cli doctor --require-web` and `wet_pixels_cli stage room.json -o room.html`. Verify it offline in Chrome. It contains compiled art. Keep private plans, packs, game scripts and credits records out of the public tree.

## Editing the source

Use `wet_pixels_cli import` to make a local editable drawing from a sheet, a ZIP member or an OpenRaster stack. Keep the original unchanged. Use `wet_pixels_cli read` for a small patch and `wet_pixels_cli write` for a new branch. Use `wet_pixels_cli proof`, `components`, `steady` and `style` to inspect alignment, stray pixels and project rules. For changes confined to the lighting plan use `swap`, `inks`, `normal` or `response`. A saved drawing keeps its pivot.

For text-only requests use original pixel clusters and the bundled `Drawing` API. Establish gesture, silhouette and negative space before splitting the light and shadow planes. For a character, solve the eyes, hands, contacts and important overlaps at native resolution. Reposition or redraw a joint when the volume turns. Stretching a limb will stretch the ink too.

**Look after every drawing decision.** Render the change and bring the actual image into visual context before deciding the next mark. Compare the earlier version, full composition at play size and enlarged crop. Preserve what works. A rough hand can wait for fingers, but a wrist meeting the wrong side of a palm needs attention now. Try alternatives on the same drawing when uncertain. Do this yourself while drawing.

**Spend effort selectively.** Painstaking detail in places a painter would leave quiet is a common AI tell. Ask what the player would lose if the next accessory, texture or effect were left out. Put the effort into the important shapes, the weight of the movement and the moment of contact. Stop when the goal reads.

## Work that lasts

For an ongoing game, save a short local art guide beside the source. Keep a representative asset and play-size crop, approved scale, contact points, palette decisions, clip timings and a reproducible build command. Record the owner's choices separately from your observations. When a task repeats, save a small game-specific tool with an example and a check for the mistake it prevents. Review local code before running it.

Use fresh output paths. `--no-godot` supports unlit layouts, texture and sheet exports without the engine. A lit capture uses Godot 4.8 stable and a real graphics device. Reopen final exports before delivery. Separate verified results, assumptions and checks that still need the user's game or hardware.
