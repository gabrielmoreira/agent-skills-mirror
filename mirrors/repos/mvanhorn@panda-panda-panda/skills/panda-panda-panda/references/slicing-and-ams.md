# Slicing, `.3mf` XML Packaging, and AMS Economics

These rules encode Bambu Studio P2S `.3mf` internals, CLI slicing quirks, and multi-object bed-packing math.

## 1. Official P2S preset IDs and baseline template

- Always set BOTH `print_settings_id` and `inherits` inside `Metadata/project_settings.config` to an installed Bambu Studio P2S preset:
  - `0.08mm High Quality @BBL P2S` (HueForge 4-slab plaques and ultra-fine vertical gradients)
  - `0.12mm High Quality @BBL P2S`
  - `0.16mm High Quality @BBL P2S` (smooth sculpted figurines and curved relief)
  - `0.20mm Standard @BBL P2S` (general parts)
  - `0.24mm Standard @BBL P2S` (fast overnight multi-object plates and blocky voxel/relief builds)
  - `0.28mm Extra Draft @BBL P2S`
- On an H2D (`--printer h2d`) the same two keys take `@BBL H2D` presets: `0.08mm Extra Fine` (HueForge), `0.12mm Fine`, `0.16mm Balanced Quality`, `0.16mm Standard`, `0.20mm Balanced Strength`, `0.20mm Standard`, `0.24mm Standard`. The packer also applies each H2D preset's own speeds and shell counts from `data/bambu_h2d_project_settings_template.json`. On an H2C (`--printer h2c`) they take `@BBL H2C` presets: `0.08mm High Quality` (HueForge), `0.12mm High Quality`, `0.16mm High Quality`, `0.16mm Standard`, `0.20mm High Quality`, `0.20mm Standard`, `0.24mm Standard`. See `references/printers.md`.
- On an A1 (`--printer a1`) or A1 mini (`--printer a1_mini`), the same two keys take `@BBL A1` or `@BBL A1M` presets (`0.08mm High Quality` for HueForge, `0.24mm Draft` for art/functional), with the Prime Tower parked back-left (`X 15, Y 206` on A1; `X 15, Y 130` on A1 mini).
- On X1C, X1E, and P1S (`--printer x1c|x1e|p1s`), use `@BBL X1C` presets; on P1P (`--printer p1p`), use `@BBL P1P`; on H2S (`--printer h2s`), use `@BBL H2S`; on H2D Pro (`--printer h2d_pro`), use `@BBL H2DP`; on X2D (`--printer x2d`), use `@BBL X2D` presets (`0.2`/`0.4`/`0.6`/`0.8 mm` via `--nozzle`; `0.08mm High Quality` for HueForge on `0.2`/`0.4`, `0.24mm Standard` on `0.4` otherwise). See `references/printers.md`.
- Never invent custom preset names that do not exist in Bambu Studio's system directory; Bambu Studio silently falls back to `0.20mm Standard` and drops your settings.
- `bambu_3mf_pack.py` bundles a sanitized P2S `project_settings.config` template at `data/bambu_p2s_project_settings_template.json` (deployed to `~/.panda-panda-panda/data/bambu_p2s_project_settings_template.json` on install, overridable via `--template-3mf` or `--template-json`).
- For 0.08 mm 100%-dense HueForge/color-blended flat slabs, set `sparse_infill_density: "100%"` and `sparse_infill_pattern: "alignedrectilinear"` (never `rectilinear`, which Bambu Studio flags/warns on at 100% density).

## 2. Parent `<object>` extruder metadata invariant

- In `Metadata/model_settings.config`, EVERY `<object id="...">` MUST declare `<metadata key="extruder" value="N"/>` on the parent `<object>` element in addition to each child `<part>`.
- Omitting parent `<object>` extruder metadata causes single-part objects (or objects without per-triangle `paint_color`) to silently revert to Extruder 1 (slot A1) when sliced.

## 3. Single-pass `paint_color` remapping

- Bambu Studio encodes per-triangle filament painting as XML attributes on `<triangle>` elements:
  - Slot 1 (A1) -> `paint_color="4"`
  - Slot 2 (A2) -> `paint_color="8"`
  - Slot 3 (A3) -> `paint_color="0C"`
  - Slot 4 (A4) -> `paint_color="1C"`
  - A second AMS continues the series: slot 5 (B1) -> `2C`, 6 -> `3C`, 7 -> `4C`, 8 -> `5C`. In `remap-paint --map`, write slot 8 as `s8` on every token (`s1:s8,s8:s1`) because a bare `8` is slot 2's code.
- Never run sequential `.replace()` calls when swapping slots (for example replacing `4 -> 0C` and then `0C -> 8` corrupts both slots into `8`). Always use `bambu_3mf_pack.py remap-paint`, which applies a single-pass regex callback.

## 4. Flush multiplier floor for dark-to-light details

- Whenever a dark filament (blue, black, red, dark purple) borders small light detail zones (white eyes, yellow trim, bright text), enforce `flush_multiplier >= 0.75` (`0.80-0.85` standard, `>= 0.90` whenever pure white sits adjacent to red, dark blue, or yellow).
- Dropping `flush_multiplier` to `0.55` saves a small amount of purge waste on giant solid blocks (`--allow-low-flush-blocks`), but smears muddy blue/gray or pink streaks across white and yellow details.
- **Arachne negative-spacing guard:** At `layer_height >= 0.20 mm`, prefer `wall_generator: "classic"`. Combining `wall_generator: "arachne"` with `0.20 mm+` layers and `min_bead_width: 85%` on curved inlaid text can crash Bambu Studio CLI (exit code 156: `Flow::spacing() produced negative spacing`).

## 5. Bambu Studio CLI `--export-3mf` relative filename rule

- When invoking `/Applications/BambuStudio.app/Contents/MacOS/BambuStudio --slice 0 --outputdir <dir> --export-3mf <file>`, `--export-3mf` MUST be a bare relative filename (for example `plate.gcode.3mf`), NEVER an absolute path.
- Passing an absolute path to `--export-3mf` triggers a Bambu Studio CLI double-path join bug (`<outputdir>/<abs-path>`) that fails export. `bambu_slice_gate.py` strips/normalizes this automatically and asserts no path separator is passed.
- Always check BOTH `result.json` `return_code == 0` AND `warning_message == ""`. Note that Bambu Studio 2.9 writes `"error_string": "Success."` on clean slices; `bambu_slice_gate.py` accepts benign success strings when `return_code == 0` and falls back to `Metadata/slice_info.config` inside the exported `.gcode.3mf` for exact `prediction_seconds` and `weight_g`.

## 6. Build-plate layout, Prime Tower, and multi-set swap-sharing economics

- P2S and A1 build volumes are `256 x 256 x 256 mm`; A1 mini is `180 x 180 x 180 mm`; X1C, X1E, P1S, and P1P are `256 x 256 x 250 mm` with a front-left filament cutter exclusion corner (`X 0-18 mm, Y 0-28 mm`) enforced by `audit` and `bambu_cad_preview.py inspect`; H2S is `340 x 320 x 340 mm`. Maintain >= 6 mm clearance between objects.
- H2D plate is `350 x 320 mm`, but the left nozzle only reaches X `0-325` (`320 mm` tall) and the right nozzle X `25-350` (`325 mm` tall). Parts printed by both nozzles must stay within X `25-325`; the default Prime Tower sits back-right at about `[222..288, 246..320]`. `audit` enforces all of this.
- H2C plate is `330 x 320 mm`: same left nozzle as the H2D, but the right (Vortek) nozzle reaches X `25-330`. Two-nozzle parts still stay within X `25-325`; the default Prime Tower sits back-right at about `[209..275, 246..320]`.
- What the Prime Tower is and why to keep it: after each AMS filament swap, the printer purges the bulk of the old color out the rear poop chute, then prints a small pass on the Prime Tower to re-stabilize nozzle pressure and wipe stringing before touching the visible model wall. Keep Prime Tower enabled for multi-color cosmetic prints and reserve a clear corner (default back-right `[162..203, 203..252]` with brim and rib).
- Layer-sharing economics for multi-object and multi-set builds (for example making 2+ plaques for siblings):
  - Combining multiple multi-color models of similar height onto one build plate shares filament swaps at every layer across all objects on the plate.
  - When making 2 full sets whose frames cannot both fit on one plate, pack **all** multi-color small parts (both caps + all 4 lane ropes) onto Frame #1's plate (shares all ~60 swaps for only ~30 extra minutes), print Frame #2 solo (only 2 colors / ~11 swaps, ~3.5h), and pack **2x HueForge tiles side-by-side** on Plate 2 (shares the exact same ~14 swaps).

## 7. AMS filament runway and missed-RFID detection

- `bambu_preflight.py status` decodes `tray_exist_bits`, `tray_is_bbl_bits`, and `tray_read_done_bits` alongside each tray's `state` and `tray_type`:
  - `present: true` + `needs_manual_assignment: true` means a spool **is physically seated** in that slot, but RFID was missed or it is a non-Bambu spool (never misreport it as empty!).
  - Assign the filament type (`Bambu PLA Basic`) and color in Bambu Studio's Device tab before opening the Send dialog; otherwise Bambu Studio silently hides that slot and maps its color onto another loaded slot (e.g. Blue -> White).
- `bambu_preflight.py runway` compares per-slot `total_used_g` from `result.json` (or `Metadata/slice_info.config` inside a sliced `.gcode.3mf`) against live `remain_grams` (`tray_weight_g * remain_pct / 100`) with a 15% safety buffer, and automatically retries once on transient LAN SSDP misses.
- Unsliced `.3mf` files do not contain gram totals; `runway` fails closed on them rather than guessing.
- Active spool state in the extruder reports `state == 27` (idle loaded slots report `state == 11`); both are valid ready states. On an A1 + AMS lite, seated hand-assigned non-RFID spools can report `state == 3` (or omit `state`), so `bambu_preflight.py` treats seated AMS lite trays with assigned material and valid non-transparent color (outside dropout states `9`/`25`) as ready.
- Non-RFID or manually assigned spools report `remain_pct == -1` or `tray_weight == 0` (the A1 sends `remain == 100` with `tray_weight == 0`); `runway` flags `UNKNOWN_RUNWAY` rather than assuming a 1 kg spool so you verify the physical spool before printing.

## 8. Verified multi-material presets, safety gates, and dual-nozzle swap planning

- `bambu_3mf_pack.py pack --material <key>` applies verified Bambu Studio 2.9.2.62 temperatures, densities, max volumetric speeds, flow ratios, costs, `filament_id`, `required_nozzle_HRC`, and exact per-printer `filament_settings_id` per slot using each template key's actual stride (`pla`, `pla-matte`, `pla-silk`, `pla-glow`, `pla-translucent`, `pla-cf`, `petg-hf`, `petg`, `petg-cf`, `abs`, `asa`, `tpu`, `tpu-ams`, `pc`, `pp`, `pa-cf`, `paht-cf`, `ppa-cf`, `pps-cf`, `support-pla`).
- **Automatic AMS sub-brand sync (`--ams-status`):** When packing with live `--ams-status`, `bambu_3mf_pack.py` automatically detects RFID-verified Bambu sub-brands (`PLA Glow`, `PLA Translucent`, `PLA Matte`, `PLA Silk`, `PLA-CF`, `PETG HF`, `PETG-CF`, `TPU for AMS`, `Support for PLA`) and applies the exact Studio profile per slot (only touching modified slots so untouched printer defaults remain intact, while explicit `--material` / `slot_materials` always win).
- **Support toolpath G-code check:** `bambu_slice_gate.py slice` parses `; FEATURE: Support` / `; FEATURE: Support interface` (and `; TYPE:Support`) extrusion moves from sliced G-code, reporting `support_requested`, `support_evidence`, `support_toolpaths_present`, and `support_g`. When `enable_support=1` produces `0 g` of support toolpaths, it emits an advisory so you verify overhang coverage in Studio Preview before sending.
- **Safety gates (enforced in both `pack` and `audit`):**
  - Abrasive filaments (`*-cf`, `*-gf`, `pla-glow` / `Bambu PLA Glow`) are blocked on `0.2 mm` nozzles (high clog hazard, `audit_3mf` checks both `filament_type` and `filament_settings_id`).
  - High-warp / chamber materials (`abs`, `asa`, `pc`, `pp`, `pa-cf`, `paht-cf`, `ppa-cf`, `pps-cf`) emit an explicit enclosure warning when targeting open-frame printers (`a1`, `a1_mini`, `p1p`).
- **Dual-nozzle swap planning (`bambu_spools.py plan-swaps`):** On dual-nozzle printers (`h2d`, `h2d_pro`, `h2c`, `x2d`), `plan-swaps` checks both retained bays and swap destinations against each nozzle's `unprintable_materials` list (e.g., moving `TPU for AMS` off an H2C left-nozzle bay onto a compatible right-nozzle Vortek bay, and routing `PPA-CF` / `PPS-CF` onto left-nozzle bays).
