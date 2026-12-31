# Design, Visualization, and CAD Quality Rules

These rules encode physical 0.4 mm FDM nozzle limits, AMS color constraints, and hard mechanical tolerances validated on Bambu Lab P2S prints.

## 1. Filament-honest concept visualization

- Query live loaded AMS slots (`bambu_preflight.py status`) and your off-printer spool shelf (`bambu_spools.py palette`) first, and map every visual region strictly to hex colors the user actually owns.
- Prefer currently loaded AMS slots first; when proposing options that use owned shelf spools, include the exact swap plan from `bambu_spools.py plan-swaps`. Never silently render colors missing from both the AMS and the local spool shelf without flagging them.
- Render realistic FDM aesthetics: matte PLA surfaces, visible horizontal layer lines, slight seam fillets, and grounded proportions - not glossy injection-molded renders.
- Exception for thin backlit or flat multi-layer relief plaques (HueForge / color-blended slabs): when using 0.08 mm layer height with 4-slab vertical blends (for example White over Red -> pink/peach, White over Blue -> sky blue, Yellow over Red -> orange), explicitly state that the intermediate tones come from translucent 0.08 mm layer blending and enforce `alignedrectilinear` 100% infill in `pack`.

## 2. Hard scale floor for detailed multi-color characters (70 mm minimum)

- On a 0.4 mm nozzle (0.42 mm line width), detailed multi-color characters with eyes, facial bands, gloves, or badges MUST be at least 70 mm tall (`--profile detailed-character` in `bambu_cad_preview.py`).
- Below ~50 mm (for example a 43 mm miniature figurine), eyes and muzzle stripes shrink to 1-2 extruded lines wide, causing jagged staircase color patches, dark-to-light purge bleed, and unreadable faces.
- Small prints under 50 mm are only safe for `--profile simple-block` designs: chunky low-detail silhouettes, flat badges, large solid-color zones, or coarse voxel blocks (>= 2.5 mm per voxel).

## 3. Face and detail coloring rules (ban on 2D single-view projection)

- Never paint an untextured 3D AI character mesh by projecting a single flat 2D reference image onto triangles. Single-view projection smears across depth silhouettes, wraps eye/mouth colors onto cheeks and back-facing ears, and breaks on curved noses or hands.
- Approved multi-color character pipelines:
  1. True UV-textured 3D mesh where face/eye/body regions map cleanly to mesh topology before quantizing per-triangle colors to the loaded AMS palette.
  2. Separate boolean-clean CAD solid sub-parts per color (eyes, pupils, snout, visor, trim, base) assigned distinct extruders in `model_settings.config`.
  3. Coarse voxel / blocky pixel-art meshes where each voxel cube belongs cleanly to one filament slot.

## 4. Print-in-place articulated / flexi joint tolerances

- Spherical or pin-in-socket print-in-place joints need at least 0.60 mm radial clearance on horizontal axes (0.45 mm spherical sockets bridge-sag and fuse shut on a 0.4 mm nozzle).
- Shape upper socket ceilings as 45-degree teardrops rather than flat horizontal overhangs so bridging never sags onto the inner pin.
- Recess the bottom spine/belly bridges at least 0.4-0.6 mm above `Z=0` so layer-1 elephant's foot never welds adjacent segments or legs together.
- Verify joint separation visually in a cross-section slice before printing.

## 5. Thin accessories and props (separate snap-in CAD parts)

- Never trust an image-to-3D AI generator for thin spears, staffs, swords, clubs, golf sticks, or antlers: they come out blobby, fragile, or floating.
- Author thin props cleanly in parametric CAD, lay them flat on the build plate for maximum XY layer-bond strength, and attach them with a keyed peg/socket (0.20-0.25 mm radial press-fit clearance) into the figure's hand or base.

## 6. Proven hardware cavity specs

- Mechanical keyboard switch (Cherry MX / Gateron clicky tactile fidget):
  - Square cutout: `14.10 x 14.10 mm` with a `1.50 mm` thick snap-in lip/shelf on top so the switch housing clips cleanly.
  - Underneath switch body clearance: >= `6.0 mm` clear depth for the center stem and metal pins (plus relief for the 2 contact pins).
- Doorpost mezuzah case (standard 10-12 cm scroll / klaf):
  - Rear scroll cavity length: `122 mm` minimum internal height, ~`15-17 mm` width, ~`12-14 mm` depth.
  - Top ceiling of the rear cavity: 45-degree self-supporting vaulted arch so the interior prints clean with zero internal supports to dig out.
  - Flush snap-in rear cover (0.20 mm perimeter clearance) with recessed nail/screw holes or double-sided mounting tape strip channels, plus raised front Shin emblem (>= 1.2 mm relief in contrast filament).

## 7. HueForge ("Oil Painting" Filament Painting) as the default for detailed art

- For portraits, animals, scenes, wall plaques, and mezuzah art, default to **HueForge optical transmission layering** at `0.08 mm` layer height (`0.16 mm` initial layer, `100%` `alignedrectilinear` infill, zero supports) rather than coarse 3D AI meshes or flat vector terraces.
- **Impasto "oil painting" relief recipe:**
  - Enhance local detail with mild contrast boost + `UnsharpMask` before mapping luminance onto a continuous `0.40 mm`-pitch heightfield (exact match to a 0.40 mm nozzle) quantized cleanly to `0.08 mm` vertical steps.
  - Simulate every optical shade using Beer-Lambert transmission calibrated to real Bambu PLA Basic Transmission Distance (TD): e.g. Dark Blue `~2.0 mm`, Red `~4.0 mm`, White `~5.0 mm`, Orange `~5.0 mm`, Yellow `~6.0 mm`.
- **Z-staggered selective HueForge for incompatible color branches (e.g. sky blue + peach skin on one tile):**
  - Never force blue water through a global `Blue -> Red -> Orange -> White` stack (Red/Orange under White turns water purple/brown).
  - Instead, stagger non-overlapping Z bands: e.g. `0.00-0.64 mm` Dark Blue base -> `0.64-1.92 mm` White-only continuous water/splash relief + white under-pedestal -> `1.92-2.88 mm` solid Orange/Navy/Red graphic details -> `2.88-3.44 mm` White-only continuous impasto skin glaze over Orange. Yields 7+ painterly tones with ~14 filament swaps total.

## 8. Sculptural relief quality gates (anti-stair-stepping, anti-bleed, zero-support backing)

- **No coarse `0.24 mm` layers on upward-facing curved faces, eyes, or beaks:** Printing curved facial domes horizontally at `0.24 mm` turns eyes and beaks into concentric bullseye rings. Use `<= 0.12 mm` (or variable layer height) for horizontal curved faces, or orient sculpted characters upright.
- **Solid-core white backing (`>= 1.6 mm` / 4 walls) + `flush_multiplier >= 0.90` next to red/blue/yellow:** Bambu White PLA has `TD ~ 5 mm`, so thin painted white shells over red/yellow infill bleed salmon-pink or cream-yellow. Model pure white features as separate solid CAD bodies with >= 1.6 mm thickness.
- **Ban narrow `2-5 mm` overhang crevices behind mounted reliefs:** Never float a rounded head/neck slightly in front of a flat backing plate (traps ragged fused tree-support scars). Either loft the relief smoothly into the backing at `<= 45 deg` (zero supports) or print the figure and backing separately as flat-back snap/glue parts.
- **Ban AI-mesh `paint_color` on eyes, faces, and crisp edges:** Eyes, pupils, badges, and lettering must be separate watertight CAD solids or `0.08 mm` HueForge layers.

## 9. Non-coplanar boolean hygiene & hardware dry-fit checks

- **Strictly non-coplanar multi-body inlays:** When subtracting a multi-color inlay (badge, strap, lettering) or cutting a heightfield slab at `Z = z0`, oversize cutting envelopes by `+0.05..0.50 mm`, stagger inner shell depths between colors, and push 0-layer heightfield troughs below `z0` (e.g. `0.56 mm` for a `0.64 mm` slab floor) so zero `< 0.0001 mm` coplanar slivers trigger non-manifold edges.
- **Rear hardware cavity collision checks:** When a clicker button sits high on a wall plaque, explicitly verify >= 3.5 mm solid wall between the top keyhole hanger (`Z = 0..5.8 mm`), the switch pin cavity (`16 x 16 mm`), and the outer edge.
- **Multi-plate socket concentricity rule:** When authoring a variant HueForge tile intended for an existing frame, compare the new tile's button/cap coordinates `(cap_x_mm, cap_y_mm)` against the existing frame's switch/keycap socket. If `hypot(dx, dy) > 0.25 mm`, regenerate the frame socket concentrically for the new tile and verify the >= 3.5 mm minimum solid wall clearance to the rear keyhole hanger and outer edge.
- **Design for glue-free dry-fit testing:** Size tile cutouts slightly wider than press-fit keycaps (`>= 0.60 mm` radial gap) so users can drop the art tile in dry, test the switch click, and lift the tile straight back out over the installed cap before gluing.

## 10. Honest preview calibration & mandatory multi-angle + cross-section CAD verification

- Every multi-color build or packed `.3mf` must go through `bambu_cad_preview.py inspect`, which runs the full FDM physics suite (`solids`, `mesh`, `build_volume`, `floating`, `overhang`, `min_wall`, `hole_ceiling`, `warp_risk`, `stability`, `pin`, and `character_scale`), renders multi-angle PNGs (`--views turnaround|operator|full`) with depth-tested crease edge strokes and optional cross-section slicing (`--cut AXIS=MM`), and writes a SHA-256-bound `cad-preview-receipt.json`.
- Before printing any new sculptural, clicker, or cavity design, inspect both an underside/top view (`--views operator`) and a cross-section cut (`--cut z=...` or `--cut x=0`) to confirm internal wall thicknesses, switch sockets, magnet pockets, and joint gaps, or open the offline interactive viewer via `bambu_viewer.py serve`.

## 11. Mechanical FDM physics rules (zero-support geometry, fasteners, flex, and warp)

- **Sacrificial 2-layer bridge counterbores and hex nut pockets:** Never float a smaller screw bore on a flat ceiling above a bed-side counterbore or nut pocket (`hole_ceiling`). Step the transition with two sacrificial bridge layers (slot across pocket, then 90-degree square opening) using `cad_lib.counterbore` or `cad_lib.nut_pocket` so it prints cleanly with zero supports. Size hex nut pockets across flats + `0.20 mm` (never across corners).
- **45-degree corbel rule:** Support-free means no downward surface overhangs steeper than 45 degrees. Carry protruding shelves on a 4-6 mm front vertical tip followed by an exact 45-degree slope back into the body (`cad_lib.corbel`).
- **Horizontal holes:** Keep horizontal bores circular up to `16 mm` diameter (short crowns bridge cleanly); above `16 mm`, add a 30-degree self-supporting low roof (`cad_lib.horizontal_hole`). Avoid printed holes under `2.0 mm` diameter (model a `1 mm` center dimple and drill to size).
- **Load-path cantilever reinforcement (projection-to-height ratio):**
  - `<= 1.5x`: 3 mm inside-corner relief + 1 mm exposed chamfers.
  - `1.5 - 2.5x`: outer-end truncated-quadrilateral gussets (6 mm vertical front tip, never sharp knife-edge triangles).
  - `> 2.5x`: increase mounting back height until under `2.5x`, then add outer-end gussets.
- **Skinny vertical pins (`< 5 mm` diameter):** A tall vertical pin under `5 mm` across is hollow perimeters loaded across layer welds and snaps at the base. Thicken `>= 5 mm`, add a base chamfer, or press in a steel dowel pin.
- **Snap-fit arms bend in-plane, never across Z layers:** Print flexing arms flat on the bed so continuous extruded strands carry bending. Check cantilever root strain `y * t / (k * L^2)` (`k = 1.09` tapered to half thickness at tip, `0.67` uniform) against material limits (`PLA 1.0%`, `ABS/ASA 1.5%`, `PETG 2.5%`; multiply by `0.60` for repeated snaps), keep width `>= 5 mm`, length `>= 10 * t`, and give engaged catches `0.50 mm` resting clearance so plastic does not creep (`cad_lib.snap_arm`).
- **Warp risk and auto-brim escalation:** Large first layers peel sharp corners as they cool (`> 20,000 mm^2` in PLA/PETG, `> 4,000 mm^2` in ABS/ASA, `> 2,500 mm^2` in PC/PP). Round vertical corners `>= 8 mm`, rib large floors, or let `bambu_3mf_pack.py pack` auto-enable a `5 mm` outer brim.
- **Press-fit vs embedded magnets and lettering depth:**
  - Press-fit magnet pockets add `0.20 mm` to the diameter or sides and `0.15 mm` to the depth. Leave at least `1.2 mm` of surrounding plastic. Only embedded cavities need a pause. For embedded magnets or nuts, leave a `0.60 mm` cover (three layers at `0.20 mm`) and pass the top of the cavity to `bambu_3mf_pack.py pack --pause-z` (`M400 U1`).
  - Flush multi-color lettering/inlays must be `>= 0.60 mm` deep (3 layers) to prevent color show-through. Never put raised lettering on the `Z=0` bed face (use `flush` or `engraved`).

## 12. Measurement provenance, stepped fit tests, and Part Design Cards

- **Ask for real measurements; never improvise a mating dimension.** Record real-world dimensions and their source in `measurements.json` via `bambu_measurements.py record` (flagging untested clearances with `--provisional`). Use `bambu_measurements.py lookup` for ISO fasteners (`M2`-`M8`), printed fit clearances (`press 0.1`, `snug 0.2`, `moving 0.3`, `free 0.5 mm`), and proven Bambu P2S hardware specs.
- **Stepped tolerance coupons before long prints:** Before committing a multi-hour housing with an untested press/snug/moving clearance, generate a 10-minute 5-step labeled coupon with `bambu_fit_test.py --kind bore|slot|peg`, print it, and run `bambu_measurements.py confirm` so future projects on the same `(printer, material, nozzle)` start from the empirically proven clearance (`bambu_measurements.py suggest`).
- **Part Design Card (`<part>.card.md`) for reusable builds:** Keep a short companion card next to reusable CAD scripts with four sections: `What it is`, `Design notes`, `Don't` (explicitly listing tried-and-rejected geometry changes so future edits never re-introduce retired mistakes), and `Accepted baselines` (matching `--accept RULE=COUNT` flags).

## 13. Curved-surface inlays, radial magnet sagitta, accessory assembly checks, and wind-up payload limits

- **Curved-wall radial magnet sagitta (`cad_lib.radial_magnet_pocket`):** On cylindrical or beveled outer walls, never measure radial magnet pocket depth from the nominal outer radius at the pocket center. Evaluate the minimum outer chord radius `sqrt(R_outer(z)^2 - half_chord(z)^2)` across the entire vertical footprint `z in [-d/2, +d/2]` (accounting for both chord sagitta and lower bevel tapers) and check `r_bottom - R_inner_max >= 1.2 mm`. When wall thickness is tight, use `add_flat_boss=True` to build a self-supporting 45-degree tangential boss and union it BEFORE subtracting the cutter (`(host + boss) - cutter`).
- **Flat plaques/faces on tapered curved bodies (`cad_lib.flat_inlay_pocket_on_cylinder`):** A flat rectangular face tile recessed into a cylinder of radius `R` has edge sagitta `R - sqrt(R^2 - (W/2)^2)`. Check both the tapered outer chord and the maximum inner cavity radius across the full tile height; when a flush recess would breach an internal cavity, narrow the tile or enable `with_bezel=True` to union a self-supporting surround frame before cutting the recess (`(host + bezel) - cutter`).
- **Mandatory assembled-state collision and occlusion check (`bambu_cad_preview.py assemble-check`):** Flat build-plate previews cannot detect mounted badges colliding with each other or blocking a character's face/smile. Before slicing any multi-part build with mounted badges, hats, or face plates, author an `assembly_poses.json` (with `poses`, `exclude`, `allowed_contacts`, and `no_occlude_zones`), run `bambu_cad_preview.py assemble-check --input <packed.3mf> --poses <poses.json> --fail-on-collision`, visually inspect the `--views assembly` (`FRONT ORTHO`, `3/4 LEFT`, `3/4 RIGHT`, `SIDE`) PNG, and bind the SHA-256 `assembly-check-receipt.json` into `bambu_slice_gate.py slice`.
- **Small clockwork wind-up walker shells (`cad_lib.windup_walker_cavity`, `windup_walking_small`):**
  - Forward-walking orientation (verified on jarbins small white walkers): the side wind-up key sits on the character's right / viewer's left (`-X` when the character faces `-Y`). Never assume `+X` or an unverified brand matches; check physical walking direction before printing.
  - Internal grip and dome contact: subtract vertical crush/friction ribs (`radial_clearance + rib_interference`, e.g. `0.25 + 0.15 = 0.40 mm` projection for true `0.15 mm` interference) from the cavity cutter BEFORE unioning the through-wall arched keyway so ribs never obstruct the key. Use `roof_mode="stepped_ring"` to give glue or museum putty a flat annular landing pad at `dome_height + 0.25 mm` without an unproven long blind flat bridge.
  - Payload envelope (`<= 20 g`, `<= 52 mm` assembled height including crown): keep walls thin (`2` loops, `5%` lightning infill) and low CG. Because `52 mm` conflicts with `--profile detailed-character` (`>= 70 mm`), use `--profile simple-block` (with a flat bed-printed face inlay) and certify real shell grams on a dedicated single-object slice with `bambu_slice_gate.py slice --hardware windup_walking_small`.

## 14. Modular organizer primitives & hardware-preserving scaling (`cad_lib.modular`, `cad_lib.scaled_with_preserved_hardware`)

- **Gridfinity (`cad_lib.gridfinity_baseplate`, `cad_lib.gridfinity_bin`):** Built strictly on the 42 mm XY / 7 mm Z spec with 45-degree support-free stepped socket and foot geometry, `0.25 mm` per-side clearance (`42 * u - 0.5 mm` bin footprint), optional stackable rim, and optional 4-corner 6x2 press-fit magnet holes (`magnet_holes=True`).
- **Multiboard (`cad_lib.multiboard_snap`, `cad_lib.multiboard_tile_mount`):** Built on the 25 mm grid pitch with octagonal press-fit snaps (`clearance=0.15 mm`, 45-deg tip lead-in chamfer) ready to union with custom tool holders.
- **Scale a body without distorting hardware cavities (`cad_lib.scaled_with_preserved_hardware`):** Always pass the UNCUT source body (before cutting pockets) along with `(sx, sy, sz)` and a list of `{"cutter": ..., "anchor": (x, y, z), "meta": ...}` specs. The helper scales the body and anchor coordinates, subtracts each unscaled 1:1 hardware cutter at its scaled anchor, and returns exact updated `pause_z_mm` heights under non-uniform Z scaling.

## 15. Translucent FDM optics, wired LED lamp bases, cantilevered limbs, and tiny loose parts

- **Translucent FDM is a frosted diffuser, never a clear glass window:** Layered `PLA Translucent` or `PETG Translucent` scatters light like frosted acrylic. Anything suspended more than `~4 mm` behind a closed translucent wall turns into a blurry silhouette. Never enclose a detailed hero figure inside a closed translucent shell and expect it to read clearly; cut a real open front viewing window, mount the figure flush against the wall (`< 4 mm`), or use clear cast acrylic. `bambu_cad_preview.py assemble-check` (including multi-plate `--extra-plate`) flags translucent diffuser occlusion (`translucent_occlusion`) automatically.
- **Open-top drop-in cord channels for wired LED pucks (`cad_lib.led_lamp_kit_001_well`):** Permanently wired USB pucks (like LED Lamp Kit 001 with its 14 mm USB-A plug and inline dimmer switch) cannot pass through a closed side tunnel. Always route the cable through an open-top U-channel (`channel_mode="open_top"`, `>= 7.4 mm` wide, `>= 5.0 mm` vertical headroom below any mating upper lip or diffuser shelf) so the cord drops in straight from above. `bambu_cad_preview.py inspect --hardware led_lamp_kit_001_rgb` blocks closed cord tunnels (`cord_tunnel`).
- **Cantilevered limbs and tiny inline AMS accents:** Avoid running dozens of inline AMS color swaps for a tiny `< 5%` accent (like a small chest heart or nose dot) across the exact Z band of slender cantilevered limbs (`0.8-6.0 mm` cross-section), where every wipe/travel pass risks bumping or detaching a fragile arm. Separate tiny mid-height accents into drop-in or snap-in parts, add solid arm/body connections or 45-degree gussets, and verify that Studio actually generates support toolpaths (`support_g > 0`) under any overhanging limb. `bambu_cad_preview.py inspect` emits `fragile_swap_band` warnings on this pattern.
- **Avoid tiny `< 10 mm` loose alignment dowels:** Small loose cylinders (`sorted(size_mm) <= (8, 8, 12) mm`, such as `4x8 mm` dowels) look like support scraps or purge pellets on a busy build plate and get swept into the trash. Prefer integral built-in bosses/lips, interlocking mortise-and-tenon tabs, or a dedicated high-contrast tray; when small parts are unavoidable, `bambu_cad_preview.py inspect` emits `tiny_loose_part` and `bambu_guide.py` prepends a `small_parts_keep` rescue step right after any mid-print pauses.
