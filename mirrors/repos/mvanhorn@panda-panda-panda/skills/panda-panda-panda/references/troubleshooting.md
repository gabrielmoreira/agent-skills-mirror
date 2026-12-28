# Physical Printing and AMS Troubleshooting Runbook

Follow these exact recovery steps when a live print pauses or a finished print has tight articulated joints.

## 0. Decode any HMS / `print_error` code or wet AMS advisory first

Before guessing a fix, run `bambu_hms.py` on the live `status.json` or raw code (reads local Bambu Studio `hms_en_*.json` catalogs first, then falls back to the built-in offline catalog and runbooks):

```bash
python3 scripts/bambu_hms.py inspect-status --status-file out/status.json
python3 scripts/bambu_hms.py decode 0700-8006
python3 scripts/bambu_hms.py drying-plan --material petg --ams-type ams_2_pro --printer p2s
```

If an enclosed AMS reports high humidity (`humidity_index` 1-2 or `humidity_pct >= 45%` with hygroscopic PETG/TPU/PA/ABS/ASA/PC loaded), dry the spool before printing stringy or brittle parts. Never run an enclosed bed-drying cycle on an open-frame printer (`a1`, `a1_mini`, `p1p`).

## 1. AMS motor overload / filament tangle (`0700-8006`, `0700-8007`, `0700-8010`)

Symptom: Printer pauses with "Unable to feed filament into the extruder" or AMS slot overload / tangled spool warning while a print is active.

### Critical rule: NEVER yank filament that is loaded in the toolhead

When a slot is mid-print and filament runs into the first-stage feeder funnel, the internal feeder gears are clamped shut on the strand. Pulling upward on the strand fights the clamped gears, risks snapping brittle PLA inside the PTFE tube, and does not free the snag.

### Exact recovery steps

1. Leave the print paused on the printer (do NOT cancel or power cycle).
2. Open the AMS lid and inspect the offending slot without touching the feeder lever first.
3. Look for the two most common snags on Bambu reusable spools:
   - Flange-crack pinch: a coil slipped down into the narrow gap between the winding stack and the gray side flange (often right next to a slightly loose two-piece spool rim).
   - Crossed/buried loop: the strand feeding into the funnel ducks underneath an adjacent coil on the spool.
4. Relieve tension safely:
   - Gently rotate the spool slightly backward (counter-feed direction) by hand to create 5-10 cm of slack in the loop above the funnel.
   - Use fingers (never metal pliers that nick PLA) to lift the pinched strand straight out of the flange gap or uncross the loop cleanly from the side.
   - Check that the two halves of a reusable refill spool are fully twisted and locked together so the flange gap cannot reopen.
   - Gently snug adjacent loose coils flat against the spool wall so another coil cannot slip behind the flange on the next retraction.
5. Do NOT unplug the PTFE tube or unload the toolhead unless the strand snapped or jammed inside the hub.
6. Close the AMS lid tightly and tap `Finished, Continue` / `Retry` / `Resume` on the printer screen (or in Bambu Studio).
7. Verify recovery immediately with `bambu_preflight.py status`: confirm `state == "RUNNING"`, `print_error == 0`, and layer count advances over the next 2-3 minutes.

## 2. Print-in-place articulated / flexi legs feel fused after printing

Symptom: Hinged or ball-jointed legs on a flexi figurine feel welded to the body when pulled off the build plate.

### Critical rule: NEVER pull a flexi leg straight outward sideways

Pulling outward snaps the thin horizontal internal axle pin across its weakest layer lines.

### Safe break-free protocol

1. Let the build plate and print cool completely to room temperature (warm PLA bends and smears instead of cracking cleanly along the clearance seam).
2. Inspect the underside (`Z=0` first layer) where elephant's foot commonly bridges across the narrow gap.
3. Score ONLY the layer-1 underside seam lightly with a hobby blade or fingernail (never pry deep into the hidden socket).
4. Hold the torso firmly with one hand right behind the joint.
5. Rock the leg gently back and forth strictly along its designed swing axis (forward-backward walking arc) with small, increasing micro-motions until you hear/feel a crisp pop.
6. Never twist or yank sideways perpendicular to the axle. Once popped, work the joint smoothly through its arc 10-15 times to smooth residual micro-bridges.
7. For future prints of the same model, update CAD tolerances per `references/design-and-cad-rules.md` (>= 0.60 mm radial clearance, 45-degree teardrop ceiling, recessed bottom spine).

## 3. Slicer / `.3mf` silent-fallback symptoms

| Symptom in Bambu Studio | Root cause | Fix |
|---|---|---|
| Single-color object slices as Slot A1 (white) instead of assigned slot | Missing `<metadata key="extruder" value="N"/>` on parent `<object>` | Re-pack with `bambu_3mf_pack.py pack` and verify with `audit` |
| Layer height resets to `0.20mm` or generic profile | Unrecognized `print_settings_id` / `inherits` string | Use an official `@BBL P2S` preset validated by `bambu_3mf_pack.py audit` |
| Two swapped paint colors collapsed into one color | Sequential string `.replace()` corrupted `paint_color` tokens | Re-run single-pass `bambu_3mf_pack.py remap-paint` from original source |
| CLI `--export-3mf` writes nothing or fails silently | Absolute path passed to `--export-3mf` | Run via `bambu_slice_gate.py slice` (enforces bare relative filename) |
| CLI exits 156 with `Flow::spacing() produced negative spacing` | `wall_generator: "arachne"` paired with `layer_height >= 0.20 mm` on curved thin inlays | Switch to `wall_generator: "classic"` at `>= 0.20 mm` or slice at `<= 0.16 mm` |
| Send dialog maps Blue/Orange onto White/Red (`A1`/`A2`) | Spool physically seated (`tray_exist_bits` set) but missed RFID (`needs_manual_assignment: true`) | Widen Bambu Studio (`1580x900`), assign `Bambu PLA Basic` + color in `Device` tab, re-verify Send dialog |
| Face/eyes smeared, ringed, pink-tinted, or scarred | Model < 70 mm, `0.24 mm` horizontal dome layers, thin white over red/yellow, or trapped neck supports | Use `0.08 mm` HueForge for flat art, `<= 0.12 mm` for sculpted faces, `>= 1.6 mm` solid white core, `<= 45 deg` zero-support backing |

## 4. Safe AMS 2 Pro spool-swap & hot-bed removal rules

### 30-second AMS 2 Pro spool swap (when printer is idle)
1. Unlatch and lift the AMS lid; gently push the slot's grey feeder tab backward while slowly rolling the outgoing spool backward to pull the filament tip out of the funnel (never yank against resistance).
2. Keep holding the loose filament end and tuck it through the spool rim's side anchor holes before storing so it never unwinds into a tangle later.
3. For two-piece Bambu refill spools, twist the reusable halves together until they **click-lock** (aligning the cardboard core notch on the pin) *before* cutting the retaining straps.
4. Snip the incoming filament tip cleanly at ~45 deg, straighten the first 5 cm, drop the spool in feeding over the top toward the front, and push the tip ~3-5 cm into the funnel until the AMS motor grabs it and spins to scan RFID.
5. Close and latch the AMS lid; verify all 4 slots in `bambu_preflight.py status` (assign manually in the Device tab if RFID didn't read).

### Never remove finished flat parts mid-print on a hot bed
- Even if a shorter flat plaque finishes hours before taller figurines on the same multi-object plate, **do not pry it off while the bed is hot (55 C)**. Large flat PLA prints adhere tightly to textured PEI until the bed cools below ~30 C; prying mid-print risks shifting the magnetic sheet or knocking taller active prints loose.

## 5. Duplicate Bambu Studio instances in macOS Dock

- Never launch Bambu Studio with `open -n -a BambuStudio`. Always reuse the single running window via `open -g -a BambuStudio <file.3mf>`.
- If multiple dock instances accumulated, list PIDs with `pgrep -fl BambuStudio`, verify which PID owns any active upload/device view, and close only idle extras after confirming with the user.
