# Printer Profiles: 12 Bambu Lab Printers

Every script takes the target printer from `--printer`, then the plate manifest's `"printer"` key, then `$PANDA_PRINTER`, then defaults to `p2s`. `bambu_printers.py` prints the profiles and hardware capabilities (`bed_exclude_zones`, `enclosed`, `camera_protocol`, `max_temps_c`) the scripts use:

```bash
python3 "$SCRIPTS_ROOT/bambu_printers.py" --printer x1c
```

| Printer | Key (aliases) | Plate (mm) | Cutter keepout | Nozzles | AMS + external | Presets | LAN model |
|---|---|---|---|---|---|---|---|
| Bambu Lab P2S | `p2s` | `256 x 256 x 256` | none | 1 | 20 + 1 | `@BBL P2S` | `N7` |
| Bambu Lab X1 Carbon | `x1c` (`x1 carbon`) | `256 x 256 x 250` | `X 0-18, Y 0-28` | 1 | 20 + 1 | `@BBL X1C` | `BL-P001` |
| Bambu Lab X1E | `x1e` | `256 x 256 x 250` | `X 0-18, Y 0-28` | 1 | 20 + 1 | `@BBL X1C` | `C13` |
| Bambu Lab P1S | `p1s` | `256 x 256 x 250` | `X 0-18, Y 0-28` | 1 | 20 + 1 | `@BBL X1C` | `C12` |
| Bambu Lab P1P | `p1p` | `256 x 256 x 250` | `X 0-18, Y 0-28` | 1 | 20 + 1 | `@BBL P1P` | `C11` |
| Bambu Lab A1 | `a1` | `256 x 256 x 256` | none | 1 | 4 + 1 (AMS lite) | `@BBL A1` | `N2S` |
| Bambu Lab A1 mini | `a1_mini` (`a1mini`) | `180 x 180 x 180` | none | 1 | 4 + 1 (AMS lite) | `@BBL A1M` | `N1` |
| Bambu Lab H2S | `h2s` | `340 x 320 x 340` | none | 1 | 20 + 1 | `@BBL H2S` | `O1S` |
| Bambu Lab H2D | `h2d` | `350 x 320 x 325` | none | 2 (L `0-325` Z `320`, R `25-350` Z `325`) | 24 + 2 | `@BBL H2D` | `O1D` |
| Bambu Lab H2D Pro | `h2d_pro` (`h2dpro`) | `350 x 320 x 325` | none | 2 (L `0-325` Z `320`, R `25-350` Z `325`) | 24 + 2 | `@BBL H2DP` | `O1E` |
| Bambu Lab H2C | `h2c` | `330 x 320 x 325` | none | 2 (L `0-325` Z `320`, R `25-330` Z `325`, 6 Vortek) | 24 + 2 | `@BBL H2C` (0.2/0.4/0.6/0.8) | `O1C2` |
| Bambu Lab X2D | `x2d` | `256 x 256 x 260` | none | 2 (M `0-256` Z `260`, A `20.5-256` Z `256`) | 24 + 2 | `@BBL X2D` (0.2/0.4/0.6/0.8) | `N6` |

A packed `.3mf` records its printer, so `audit`, `bambu_cad_preview.py inspect`, and `bambu_slice_gate.py` read it from the file. Only `pack` and `bambu_preflight.py status` need to be told (and `status` detects it when the printer announces its model on the LAN).

## X1C, X1E, P1S, and P1P

All four CoreXY workhorses share a `256 x 256 x 250 mm` build volume and Bambu Studio's front-left filament cutter exclusion corner (`X 0-18 mm, Y 0-28 mm`). Both `bambu_3mf_pack.py audit` and `bambu_cad_preview.py inspect` block any object or prime tower overlapping that corner. X1C, X1E, and P1S share official `@BBL X1C` process presets; P1P uses `@BBL P1P` and is open-frame (`enclosed: false`). P1S and P1P use the TCP:6000 JPEG camera protocol; X1C and X1E use RTSPS:322.

## A1 (`a1`) and A1 mini (`a1_mini`)

Single-nozzle open-frame bed-slingers with AMS lite (4 slots + 1 external): `256 x 256 x 256 mm` on A1 (`@BBL A1`, Prime Tower at `X 15, Y 206`) and `180 x 180 x 180 mm` on A1 mini (`@BBL A1M`, default center `90, 90`, Prime Tower at `X 15, Y 130`). HueForge mode defaults to `0.08mm High Quality` and art/functional to `0.24mm Draft`. An AMS lite reports `state=3` (or no `state`) for seated, hand-assigned non-RFID spools and sets `tray_is_bbl_bits` for them, so on AMS lite units a seated tray with an assigned material and valid non-transparent color (outside dropout states `9`/`25`) counts as ready, and an explicitly supplied `tag_uid` is authoritative for `rfid_verified` on every printer. Hand-assigned spools report no real remaining amount (`remain=100`, `tray_weight=0`), so `--check-runway` returns `UNKNOWN_RUNWAY`: ask the user to confirm each used spool holds at least the buffered grams before sending.

## H2S (`h2s`) and H2D Pro (`h2d_pro`)

- **H2S**: single-nozzle `340 x 320 x 340 mm` enclosed H-series (`O1S`, `@BBL H2S` presets, default center `170, 160`, up to 4 AMS 2 Pro + 4 AMS HT + 1 external).
- **H2D Pro**: dual-nozzle enterprise H2D (`O1E`, `@BBL H2DP` presets) following every H2D rule below (`X 25-325 mm, Z 320 mm` shared reach, `extruder_nozzle_slot=["0", "1"]`).

## X2D (`x2d`)

Dual-nozzle enclosed CoreXY (`N6`, `256 x 256 mm` plate, `300 C` hotend, `120 C` bed, `65 C` active chamber) with asymmetric nozzle reach:

1. **Main vs auxiliary reach.** The main (Direct Drive) nozzle covers the full width `X 0-256 mm` up to `Z 260 mm` (capped to Bambu's published 260 mm spec rather than Studio's 261 mm); the auxiliary (Bowden) nozzle reaches `X 20.5-256 mm` and `Z 256 mm`. Any plate using the auxiliary nozzle (including auxiliary support/interface filaments and the prime tower brim) must stay within `X 20.5-256 mm` and `Z 256 mm`; a main-only plate can use `X 0-20.5 mm`.
2. **Pinning nozzles and live AMS status.** Save `bambu_preflight.py status > status.json` and pass `--ams-status status.json` to `pack` (or pass `--filament-nozzles "1:main,5:aux"` / `1:M,5:A` when offline). Live X2D hardware reports LAN model `N6`, with `device_id=1` feeding the main (left) nozzle and `device_id=0` feeding the auxiliary (right) nozzle (external spools map to `Ext-L` = main, `Ext-R` = auxiliary). `audit` blocks pinned objects, auxiliary supports, or prime tower brims that cross `X = 20.5 mm`, and `auto-layout` / `--auto-arrange` shifts both parts and the prime tower into shared reach.
3. **Presets, nozzle sizes, and Prime Tower.** Uses `@BBL X2D` presets across `0.2`, `0.4`, `0.6`, and `0.8 mm` nozzles (`pack --nozzle 0.2|0.4|0.6|0.8`, manifest `"nozzle"`, or `$PANDA_NOZZLE`; all nozzles in a plate must match):
   - `0.4 mm`: `0.08mm High Quality` (HueForge), `0.24mm Standard` (art/functional).
   - `0.2 mm`: `0.08mm High Quality` (HueForge), `0.10mm Standard` (art), `0.12mm Balanced Quality` (functional); abrasive filaments blocked.
   - `0.6 mm`: `0.18mm Balanced Quality`, `0.24mm Balanced Quality` (art), `0.30mm Standard` (functional); HueForge refused.
   - `0.8 mm`: `0.24mm Balanced Quality`, `0.32mm Balanced Quality` (art), `0.40mm Standard` (functional); HueForge refused.
   Because most X2D presets use a 60 mm wide prime tower with an 8 mm rib and 3 mm auto-brim, the bundled templates park the Prime Tower at `(164.864, 183)` so it fits inside the 256 mm plate depth.

## H2D rules

1. **Each filament prints from one nozzle, fixed by where its spool is plumbed.** An AMS unit feeds exactly one nozzle. `bambu_preflight.py status` reports that nozzle per slot (`nozzle`, `extruder`) and per unit (`ams_units[]`). Never assume which side an AMS is on; read it.
2. **Always pack with the live AMS state.** Save `status` to a file and pass it to `pack --ams-status`. The packer then writes `filament_map_mode: Manual` with each used filament pinned to the nozzle its slot feeds, so the CLI slice and the GUI slice agree and the Send dialog can map every filament. It also copies the loaded spool colors into the plate and recomputes the per-nozzle flush volumes for them, so previews and purge amounts match the real spools. Without it the plate falls back to `Auto For Flush`, where Bambu Studio picks nozzles to minimize purging and may choose a nozzle the spool is not on; `audit` warns about this.
3. **Filament slot numbers are global.** Filament 1-4 are AMS A, 5-8 are AMS B (`A1`...`B4` in `status`). A single-slot AMS HT is numbered after the four-slot units. Use `"extruder": 5` in a manifest for B1.
4. **Keep parts inside the reach of every nozzle that prints them.** `audit` blocks an object that leaves the reach of its pinned nozzles: a plate using both nozzles must stay within X `25-325 mm` and `320 mm` tall. A part that only fits one nozzle (X below 25 or above 325, or taller than 320 mm) must have all of its filaments on that nozzle.
5. **Presets are H2D presets.** `0.08mm Extra Fine`, `0.12mm Fine`, `0.16mm Balanced Quality`, `0.16mm Standard`, `0.20mm Balanced Strength`, `0.20mm Standard`, `0.24mm Standard` (all `@BBL H2D`). HueForge mode defaults to `0.08mm Extra Fine @BBL H2D`. A manifest that names a P2S preset is mapped to the H2D preset at the same layer height and the swap is listed in `notes`.
6. **Two nozzles cut purge waste only when colors are split across them.** Swaps between filaments on different nozzles need no flush; swaps between filaments on the same AMS still do. For a 4-color HueForge tile with all four spools on one AMS, expect the same swap count as a P2S.
7. **Send dialog:** in addition to the 1-to-1 slot check, confirm each filament row shows the expected nozzle (left/right) before clicking `Send`.

## H2D commands

```bash
set -euo pipefail
SCRIPTS_ROOT="${PPP_SCRIPTS_DIR:-${PPP_HOME:-$HOME/.panda-panda-panda}/scripts}"
export PANDA_PRINTER=h2d

python3 "$SCRIPTS_ROOT/bambu_preflight.py" status > "$PPP_RUN_DIR/status.json"

python3 "$SCRIPTS_ROOT/bambu_3mf_pack.py" pack \
  --manifest "${PLATE_MANIFEST:?Set PLATE_MANIFEST JSON path}" \
  --output "${PACKED_3MF:?Set PACKED_3MF output path}" \
  --mode "${PACK_MODE:-art}" \
  --ams-status "$PPP_RUN_DIR/status.json"

python3 "$SCRIPTS_ROOT/bambu_3mf_pack.py" audit --input "$PACKED_3MF"
```

When the printer is unreachable (or when a unit sits behind a Filament Track Switch with no fixed nozzle), pin nozzles by hand instead of `--ams-status`: `--filament-nozzles "1:right,2:right,5:left"` (or `"filament_nozzles": {"1": "right", "5": "left"}` in the manifest). External spools reported by `bambu_preflight.py status` (`Ext-L` / `Ext-R`) are already mapped automatically by `--ams-status`. Every filament the plate uses must be listed.

`bambu_slice_gate.py slice --check-runway` compares the nozzle each filament was sliced for against the live AMS and blocks on a mismatch or missing assignment. For standalone H2D runway checks, pass the sliced `.gcode.3mf` to `--sliced`. A `result.json` file contains gram totals but lacks the nozzle map.

## H2C rules

The H2C follows every H2D rule above (pin filaments with `--ams-status`, global slot numbers, per-nozzle reach, check the nozzle per row in the Send dialog), with `PANDA_PRINTER=h2c` and these differences:

1. **The right nozzle reaches X `25-330`, not `25-350`.** The Vortek rack takes the last 20 mm of the H2D plate. Two-nozzle plates still stay within X `25-325`.
2. **Presets are H2C presets.** `0.08mm High Quality` (HueForge default), `0.12mm High Quality`, `0.16mm High Quality`, `0.16mm Standard`, `0.20mm High Quality`, `0.20mm Standard`, `0.24mm Standard` (all `@BBL H2C`). P2S and H2D presets map to the H2C preset at the same layer height.
3. **Some materials only work on one nozzle.** `pack` blocks TPU on the left nozzle and PPS-CF or PPA-CF on the right (Vortek) nozzle. It reads each slot's type from `--ams-status` (`TPU-AMS` counts as TPU), or uses `--material` when there is no live status. Fix it by loading the spool on the AMS that feeds the other nozzle.
4. **Colors on the right nozzle swap hotends, not filament.** With enough Vortek hotends installed, each right-nozzle filament gets its own hotend, so those swaps need almost no purge. Pass the number of installed Vortek hotends to `pack --hotends N` (or `"hotends": N` in the manifest) so the slice uses them (`--hotends 2+1hf` for two Standard and one High Flow); without it the plate assumes one hotend and purges on every right-nozzle swap. To save the most filament, put the most-swapped colors on the AMS that feeds the right nozzle.

5. **Nozzle sizes.** `pack --nozzle 0.2|0.6|0.8` (manifest `"nozzle"`, or `$PANDA_NOZZLE`) switches to that size's presets and template; every hotend in the print must be that size, because Bambu Studio cannot mix diameters. Presets: 0.2 mm `0.08mm High Quality` (HueForge), `0.10mm Standard` (art), `0.12mm Balanced Quality` (functional); 0.6 mm `0.18mm`/`0.24mm Balanced Quality`, `0.24mm Balanced Strength`, `0.30mm Standard`; 0.8 mm `0.24mm`/`0.32mm Balanced Quality`, `0.32mm Balanced Strength`, `0.40mm Standard`. HueForge is refused on 0.6 and 0.8 (their thinnest layers are 0.12 and 0.16 mm).
6. **2 x AMS 2 Pro + 1 x AMS HT (Ultimate combo).** Recommended wiring: both AMS 2 Pros on the right (Vortek) nozzle, the HT on the left. `status` then reports `A1-A4`, `B1-B4` (slots 1-8, right) and `HT-A` (slot 9, left). Pack with `--ams-status status.json --hotends N`; the template grows to 9 filaments and each filament is pinned to its unit's nozzle. Unit letters follow the data-cable chain, not physical position, so always read them from `status`.
7. **External spools.** External spools count too. `status` adds each external spool as a slot after the AMS and AMS HT slots: on the H2D and H2C `Ext-L` (left nozzle) then `Ext-R` (right nozzle), on single-nozzle printers one `Ext`. External slots count toward usable project slots (A1 up to 5, P2S up to 21, H2D/H2C up to 26), and `--ams-status` pins their nozzles and syncs their colors automatically. An external spool reports no remaining weight, so `--check-runway` returns `UNKNOWN_RUNWAY` for it: confirm by hand that it holds enough.
8. **Filament Track Switch is not supported yet.** A unit behind the switch reports no fixed nozzle; pin its filaments by hand with `--filament-nozzles`.

## Several AMS units (all printers)

Slots are global: four-slot units first in the order the printer reports them (`A` = 1-4, `B` = 5-8, `C` = 9-12, `D` = 13-16), then each single-slot AMS HT, then external spools (`Ext-L`/`Ext-R` or `Ext`). `pack` grows the bundled template to the highest slot a plate uses (up to the printer's total AMS + external limit) by copying filament 1's settings, and `--ams-status` fills in the real loaded spool colors (on both single-nozzle and multi-nozzle printers) and nozzles (on dual-nozzle printers). Many filaments make Bambu Studio's prime tower bigger (about `19 mm x sqrt(filaments) x (0.24 / layer height)^(1/3)` per side, brim included); `pack` moves it back onto the plate when it would overhang, and `audit` checks parts against that footprint. Paint codes past slot 16 use Bambu Studio's longer form (`17` = `EC`, `18` = `0FC`); `--remap` accepts bare slot numbers except `8` (write `s8`).

## Adding a printer

Add a `PrinterProfile` to `scripts/bambu_printers.py` and a project settings template under `data/`. `tools/build_printer_template.py` regenerates a template from the official presets in a Bambu Studio source checkout.
