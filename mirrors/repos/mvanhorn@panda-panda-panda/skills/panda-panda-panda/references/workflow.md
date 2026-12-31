# Panda Panda Panda Workflow Playbook

Execute the section matching the requested verb. Resolve `SCRIPTS_ROOT` and, for generated artifacts, `PPP_RUN_DIR` via `references/host-adapter.md` first.

## `brief` — Start a concept or build

Use the dated brief the maker supplied for this request, or ask for the registered alias and which facts to include before running a preview. If the alias is not registered, offer `bambu_context.py register --alias NAME --printer MODEL` with an optional `--nozzle` only on request. Keep registration output and `inspect` local; they contain private identifiers.

```bash
python3 "$SCRIPTS_ROOT/bambu_context.py" brief --target "$ALIAS" --project assembly --include filament hardware
```

- Adjust `--project` to `part`, `assembly` or `relief`. Omit `--include` for printer constraints only. Add `history` with `--material` for recognized fixes and matching fits. Use `--measurements FILE` or `--status-file FILE` only for files the maker selects. `--live` instead of a status file contacts the printer and requires an explicit request.
- Show the preview before design. Resolve missing fit dimensions, stale stock and mismatched printers with the maker. Treat ordered parts as unavailable and unreported facts as unknown. Never inherit facts or approvals from a previous chat.
- For handoff, offer the reviewed Markdown to copy. To save, have the maker run the same command locally with `--save NEW_DIR` and choose `save`, `copy`, `refresh` or `cancel`. Refresh after swaps. Share only the reviewed brief, never raw ledgers or status. Shared copies cannot be recalled.

## 1. `doctor` — Environment and dependency check

```bash
set -euo pipefail
SCRIPTS_ROOT="${PPP_SCRIPTS_DIR:-${PPP_HOME:-$HOME/.panda-panda-panda}/scripts}"
python3 "$SCRIPTS_ROOT/bambu_preflight.py" doctor
```

- `verdict == "OK"` means `bambu` CLI, Bambu Studio CLI, and `cua-driver` are all present.
- All core `bambu_*.py` scripts (`preflight`, `3mf_pack`, `cad_preview`, `slice_gate`, `measurements`, `fit_test`, `viewer`, `guide`, `hardware`, `spools`, `printers`) run on pure Python 3.9+ stdlib with zero pip dependencies.

## 2. `status` — Live printer and AMS discovery

```bash
set -euo pipefail
SCRIPTS_ROOT="${PPP_SCRIPTS_DIR:-${PPP_HOME:-$HOME/.panda-panda-panda}/scripts}"
python3 "$SCRIPTS_ROOT/bambu_preflight.py" status
```

If local LAN SSDP misses, pass `--host` or export `BAMBU_HOST`:

```bash
python3 "$SCRIPTS_ROOT/bambu_preflight.py" status --host "${BAMBU_HOST:?Set BAMBU_HOST to your printer LAN IP}"
```

Check `state`, `print_error`, and each entry in `ams_slots[]`: `label`, `hex`, `type`, `present`, `rfid_verified`, `rfid_uuid`, `slot_assignment_source` (`rfid`, `manual`, `unassigned`, `empty`), `needs_manual_assignment`, `remain_grams`, and `remain_unknown`. Also run `bambu_spools.py alerts --ams-status "$PPP_RUN_DIR/status.json"` and surface any `critical` or `warning` reorder/dropout alerts to the user right away.

Slots are numbered across every AMS unit (`A1`-`A4` = 1-4, `B1`-`B4` = 5-8). On an H2D, H2D Pro, H2C, or X2D each slot also reports the `nozzle` its AMS feeds; save the output (`> "$PPP_RUN_DIR/status.json"`) for `pack --ams-status`. If `printer.profile` is `null` (printer reached by IP without announcing its model, common on the A1), add `--printer h2d` / `--printer h2c` / `--printer x2d` / `--printer a1` or export `PANDA_PRINTER` to the same key.

## 3. `concept` — Filament-honest design visualization

1. Check live AMS slots and shelf palette (`bambu_preflight.py status > "$PPP_RUN_DIR/status.json"` + `bambu_spools.py palette --live`) and local hardware drawer (`bambu_hardware.py inventory`) automatically when local CLI access is available. Suggest interactive upgrades only from confirmed on-hand parts.
2. Read `references/design-and-cad-rules.md` for the relevant geometry. Use confirmed hex colors preferring loaded AMS spools first.
3. Generate 2-3 options using confirmed hex colors. Identify shelf swaps using `bambu_spools.py plan-swaps --ams-status "$PPP_RUN_DIR/status.json" --colors "<c1>,<c2>,<c3>,<c4>"`.

## 4. `build` — HueForge oil painting or CAD/mesh authoring

1. Read `references/design-and-cad-rules.md` and verify live AMS colors/grams when local CLI access is available (or use the supplied dated workshop brief when offline). For assemblies, confirm part counts, common reference faces, joint travel and tool access. Keep hardware cutouts at real size, check each piece with protrusions and brims, then verify collisions and dry-fit order in the assembled pose.
2. For mating parts, use `bambu_hardware.py cad-spec --id <part_id>` for starting dimensions and local overrides. Check actual dimensions with calipers, especially when `measure_before_print` is true. Record them in `measurements.json` via `bambu_measurements.py record` and check prior clearances with `bambu_measurements.py suggest`. Test an unverified fit with a 5-step coupon before printing a large housing.
   ```bash
   python3 "$SCRIPTS_ROOT/bambu_fit_test.py" --kind bore --nominal-mm 6.0 --start-clearance 0.2 --output "$PPP_RUN_DIR/fit_coupon.stl"
   ```
3. Default to **HueForge (`0.08 mm` continuous impasto heightfield)** for detailed portraits, animals, scenes, plaques, and mezuzah art. For mechanical parts, reuse `cad_lib/` (`counterbore`, `nut_pocket`, `horizontal_hole`, `magnet_pocket`, `keyhole_hanger`, `mx_switch_cutout`, `snap_arm`, `corbel`, `grille_cutout`, `render_text_solid`, `apply_color_region`).
4. For 3D sculpted builds, enforce >= 70 mm height for detailed characters, `<= 0.12 mm` (or upright orientation) for curved faces/eyes/beaks, `>= 1.6 mm` solid white core backing, `<= 45 deg` zero-support bas-relief lofting, >= 0.60 mm flexi joints, flat-printed thin props, and non-coplanar boolean offsets.
5. Inspect drafts with `bambu_cad_preview.py inspect` (using `--views operator` or `--cut z=...` for cavities/joints), or open the interactive offline viewer with `bambu_viewer.py serve --input "$MODEL" --open`.

## 5. `pack` — Assemble, remap, and audit `.3mf`

```bash
set -euo pipefail
SCRIPTS_ROOT="${PPP_SCRIPTS_DIR:-${PPP_HOME:-$HOME/.panda-panda-panda}/scripts}"
python3 "$SCRIPTS_ROOT/bambu_3mf_pack.py" pack \
  --manifest "${PLATE_MANIFEST:?Set PLATE_MANIFEST JSON path}" \
  --output "${PACKED_3MF:?Set PACKED_3MF output path}" \
  --mode "${PACK_MODE:-art}" \
  --material "${PACK_MATERIAL:-pla}" \
  --auto-arrange

python3 "$SCRIPTS_ROOT/bambu_3mf_pack.py" audit --input "$PACKED_3MF"
```

To auto-arrange an existing `.3mf` in XY without changing object order, rotation, Z height, `paint_color`, or `pause_z` metadata (audited before atomic replace), or to score print orientations on a standalone mesh before packing:

```bash
python3 "$SCRIPTS_ROOT/bambu_3mf_pack.py" auto-layout --input "$PACKED_3MF" --output "$PACKED_3MF"
python3 "$SCRIPTS_ROOT/bambu_cad_preview.py" orient --input "${PART_MESH:?Set PART_MESH}" --printer "${PANDA_PRINTER:-p2s}"
```

For pre-painted `.3mf` models, remap slots in one pass with:

```bash
python3 "$SCRIPTS_ROOT/bambu_3mf_pack.py" remap-paint \
  --input "${SRC_3MF:?Set SRC_3MF}" \
  --output "${OUT_3MF:?Set OUT_3MF}" \
  --map "1:3,2:4,3:2,4:1"
```

For an H2D, H2D Pro, H2C, or X2D add `--printer h2d` (or `h2d_pro` / `h2c` / `x2d`) and `--ams-status "$PPP_RUN_DIR/status.json"` to `pack` so each filament is pinned to the nozzle its spool is loaded on (details and manual `--filament-nozzles` fallback in `references/printers.md`). `audit` reads the printer from the `.3mf`.

Resolve all `BLOCKED` errors (and review any Arachne, coarse multi-color, or nozzle-assignment warnings) before slicing.

## 6. `slice` — Mandatory post-pack CAD receipt + CLI zero-warning gate

For a Panda candidate, use the accepted child ID from `bambu_prepare.py accept`, the one-based preparation plate number and the operator's local device name. Review all CAD images before slicing. Run:

```bash
python3 "$SCRIPTS_ROOT/bambu_release.py" review "$CHILD" --plate "$PLATE" --device "$DEVICE"
```

Optionally pass `--status-file FILE` with saved preflight JSON for stock estimates only. This command calls Studio locally on each checked project and never queries the printer. Show the `attempt_id`, selected `plate_id`, CAD and slice previews, part counts, attended pauses and insert quantities, slot/nozzle map, seconds, grams, purge waste, remaining stock and estimated cost. Label missing amounts or prices unknown. Each packed project contains only Studio plate 1. Stop on any error, including unrecognized toolpath labels. Keep the project for inspection; never substitute a mock, a standalone verdict or a different plate. For a print request continue to Section 7.

For standalone local plates only:

```bash
set -euo pipefail
SCRIPTS_ROOT="${PPP_SCRIPTS_DIR:-${PPP_HOME:-$HOME/.panda-panda-panda}/scripts}"
OUT_DIR="${SLICE_OUT_DIR:-$PPP_RUN_DIR/slice}"
mkdir -p "$OUT_DIR"

python3 "$SCRIPTS_ROOT/bambu_cad_preview.py" inspect \
  --input "${PACKED_3MF:?Set PACKED_3MF}" \
  --profile "${CAD_PROFILE:-standard}" \
  ${HARDWARE_ID:+--hardware "$HARDWARE_ID"} \
  --out-png "$OUT_DIR/cad_turnaround.png" \
  --receipt "$OUT_DIR/cad-preview-receipt.json"

# For multi-part builds with mounted badges, hats, or face plates, verify assembled poses first:
# python3 "$SCRIPTS_ROOT/bambu_cad_preview.py" assemble-check \
#   --input "$PACKED_3MF" \
#   --poses "$OUT_DIR/assembly_poses.json" \
#   ${HARDWARE_ID:+--hardware "$HARDWARE_ID"} \
#   --min-clearance-mm 0.5 \
#   --out-png "$OUT_DIR/assembled_preview.png" \
#   --out-json "$OUT_DIR/assembly-check-receipt.json" \
#   --fail-on-collision

python3 "$SCRIPTS_ROOT/bambu_slice_gate.py" slice \
  --input "$PACKED_3MF" \
  --outputdir "$OUT_DIR" \
  --cad-receipt "$OUT_DIR/cad-preview-receipt.json" \
  ${ASSEMBLY_RECEIPT:+--assembly-receipt "$ASSEMBLY_RECEIPT"} \
  ${HARDWARE_ID:+--hardware "$HARDWARE_ID"} \
  --check-runway
```

Visually inspect `$OUT_DIR/cad_turnaround.png`, `$OUT_DIR/assembled_preview.png` (when multi-part), and `$OUT_DIR/plate_1.png`, and confirm `verdict == "PROCEED"` before opening the GUI. Note: `--hardware` weight certification (such as `windup_walking_small` `<= 20 g`) requires an isolated 1-object shell slice because Bambu Studio `slice_info.config` reports plate-wide grams only.

## 7. `print` — Autonomous clear-bed check, stealth single-instance send, and `RUNNING` confirmation

1. Pin `bambu_preflight.py status` to the target printer (`--host "$BAMBU_HOST"` when multiple printers exist) and confirm live `state` is `IDLE` or `FINISH`, `print_error == 0`, and zero blocking HMS alerts. (Do not fail early on `bambu_preflight.py runway` if a required slot only needs missed-RFID assignment; resolve that assignment in Step 3 first, then re-fetch status and require `runway == "PROCEED"` before sending.) If the previous job finished cleanly (`FINISH`), a verified completed-job identifier matches the exact sliced `.gcode.3mf`, and the send-time slot mapping is known, log manual-slot filament usage idempotently with `--only-manual-slots` so RFID slots are never double-deducted (never pass `--assume-full` automatically; skip if job identity, slot mapping, or starting weight is uncertain):
   ```bash
   python3 "$SCRIPTS_ROOT/bambu_spools.py" log-usage \
     --from-3mf "$LAST_GCODE_3MF" \
     --ams-status "$PPP_RUN_DIR/status.json" \
     --slot-map "$SEND_SLOT_MAP" \
     --job-key "$VERIFIED_JOB_KEY" \
     --only-manual-slots
   ```
2. For imported Panda candidates (`bambu_release.py`), ask the user to confirm the physical count of each required insert at the machine (ordered items do not count), then run `bambu_release.py handoff "$ATTEMPT"` repeating `--on-hand ID=COUNT` for every required insert (or omitting `--on-hand` when the plate has no inserts; run `cancel "$ATTEMPT"` on denial):
   ```bash
   python3 "$SCRIPTS_ROOT/bambu_release.py" handoff "$ATTEMPT" --on-hand magnet=2
   ```
   Running `handoff` enforces the shared drawer-stock and physical-count check and transitions `$ATTEMPT` into Studio-send state (`manual`) without claiming wire-level payload proof, so `bambu_guide.py attempt --final-plate` and `bambu_log.py track` work after the GUI send.
3. Once the user approves printing and `cua-driver` is available, execute the full **Single-instance stealth Bambu Studio protocol** in `references/host-adapter.md` autonomously without stealing focus:
   - Open the verified packed `.3mf` silently: `open -g -a BambuStudio "$PACKED_3MF"`.
   - Open `Device` and **select and verify the exact target printer name first** (matching Step 1) before checking its camera or editing its AMS slots.
   - Check the selected printer's live build-plate camera autonomously (clicking Play if showing a stale `Non-live image` placeholder and confirming a clear bed visually). Only stop to ask the user if the camera fails to connect or something is physically on the bed.
   - If Step 1 reported `needs_manual_assignment: true` on any required slot, widen the window (`1580 x 900`) and assign the matching material preset + color on that verified target printer's `Device` tab, then re-fetch fresh `bambu_preflight.py status` (pinned to that same printer).
   - Run `bambu_preflight.py runway` against the fresh pinned status and require `verdict == "PROCEED"` before slicing/sending.
   - On `Preview`, click `Slice plate`, verify `Slice ok.` with zero orange warnings, confirm expected time/grams, and whenever supports were enabled confirm `Enable support` is checked with `Support > 0 g`.
   - If the plate has `--pause-z` hardware inserts or is an imported Panda candidate (`$ATTEMPT`), export the GUI-sliced archive (`$PPP_RUN_DIR/final.gcode.3mf`, never overwriting the review archive) and verify executable insert pauses before clicking `Send`: run `bambu_guide.py attempt "$ATTEMPT" --final-plate "$PPP_RUN_DIR/final.gcode.3mf" --out-html "$PPP_RUN_DIR/final.html"` first for imported candidates (to validate the final plate and write the stamped guide; use `--check` only when re-checking an existing guide), or `bambu_guide.py inspect-steps --input "$PPP_RUN_DIR/final.gcode.3mf"` for standalone pause plates.
   - Click `Print plate`, verify the exact same target printer name, nozzle diameter, plate type, and exact 1-to-1 AMS slot mapping (plus nozzle side on dual-nozzle printers) in the `Send print job` dialog screenshot, then click `Send` in background mode.
   - Poll `bambu_preflight.py status` (pinned to that same printer) until `state` transitions to `PREPARE` or `RUNNING` with matching job name and `print_error == 0`, then end your `cua-driver` session (`end_session`).
   - For imported Panda candidates, record the started job with `python3 "$SCRIPTS_ROOT/bambu_log.py" track "$ATTEMPT" --job-id "$JOB_ID" --final-plate "$PPP_RUN_DIR/final.gcode.3mf"`.
4. Fall back to **Manual Bambu Studio handoff** (`references/host-adapter.md`) only when `cua-driver` is unavailable, the build plate is occupied, an alert or spool/nozzle/runway/pause mismatch blocks the job, or the user explicitly asks for manual handoff.
5. Right after the print is confirmed `PREPARE`/`RUNNING` (or once the operator supplies the final plate after manual handoff), run the post-print animated guide check on the checked final archive (`$FINAL_GCODE_3MF` when exported after a GUI re-slice, otherwise `$PACKED_3MF`; passing `--manifest` whenever `PLATE_MANIFEST` is set, and supplying an assembly-level `--manifest` when the final plate of a multi-plate build is a single object joining parts printed on an earlier plate):
   ```bash
   python3 "$SCRIPTS_ROOT/bambu_guide.py" inspect-steps \
     --input "${FINAL_GCODE_3MF:-$PACKED_3MF}" \
     ${PLATE_MANIFEST:+--manifest "$PLATE_MANIFEST"}
   ```
   If `needs_guide == true` (multi-part assembly, tree supports, outer brim, standing stabilizer fins, `pause_z` inserts, `small_parts_keep` loose dowels/pins, or flexi joints), immediately execute Section 9 (`guide`) before ending the turn so the user sees the looping animated assembly/disconnect card inline right after the print starts.

## 8. `troubleshoot` — Physical and slicer recovery

Follow `references/troubleshooting.md` for AMS overloads (`0700-8006`/`8007`/`8010`), missed-RFID mapping, safe AMS 2 Pro spool swaps, hot-bed removal safety, tight flexi joints, and duplicate Bambu Studio cleanup. When the user asks how to remove standing supports, stabilizer fins, brims, or fused flexi joints, also run Section 9 (`guide`) to show the looping disconnect animation inline.

## 9. `guide` - Post-print animated assembly and disconnect guides

1. Inspect the `.3mf` (passing `--manifest` whenever available) and read `needs_guide`, `triggers`, `steps`, and `stopmotion_plan`:
   ```bash
   python3 "$SCRIPTS_ROOT/bambu_guide.py" inspect-steps \
     --input "$PACKED_3MF" \
     ${PLATE_MANIFEST:+--manifest "$PLATE_MANIFEST"}
   ```
2. Standard multi-part assembly mode (`stopmotion_plan.recommended_mode == "real_life_stopmotion_mp4"`, when image generation and `ffmpeg` are available):
   - Use pure image generation + `ffmpeg` only (no paid video APIs, no Blender).
   - Plan gravity-clamped tabletop orientations from `stopmotion_plan.orientation_guidance`: lay hollow shells flat on a solid back/side face (with any overhanging lip off a cutting mat edge), and prop angled gable/bevel slopes level (~43-45 deg) against a hardcover book so glued panels drop straight down with zero sliding.
   - Follow `stopmotion_plan.glue_rules`: unless the manifest disables glue (`"glue": false`), show small spaced 2 mm gel CA dots every ~10 mm centered on narrow PLA rims (never continuous flood lines that squeeze out and leave white CA bloom on dark PLA), 2-3 pinhead micro-dots on visible peak seams, and zero glue on moving/flexi/snap-fit parts.
   - Render CAD angle references with `bambu_cad_preview.py inspect`, then generate pixel-locked real-life studio photo waves (consistent workbench, daylight, camera angle, and props) following every entry in `stopmotion_plan.shot_template` (in order):
     - Any `pause_insert` shots for mid-print `--pause-z` hardware drops (e.g. magnets or nuts) before bed removal
     - `parts_flatlay` (1-2 locked frames showing every printed part in real AMS colors)
     - Any `prep_disconnect` shots for tree supports, stabilizer fins, outer brims, or sacrificial bridges that must be removed cleanly before assembly
     - Per glued assembly step: `glue_sweep` (4-6 locked frames showing dots appearing progressively) + `piece_drop` (4-5 locked frames: high entry, mid drop, 8 mm hover, 3 mm kiss, seated 20 s press)
     - Physical `hand_transition` frames between tabletop orientations (lifting/tilting/standing upright)
     - Any `flexi_loosen` shots plus `finished_hero`
     - Never ship a 1-frame-per-step slideshow with Ken Burns zoom for multi-part assembly guides: chain 4-6 pixel-locked image-to-image frames per action shot so the workbench and camera stay frozen while hands apply glue dots, lower parts, press magnets, and seat joints. `bambu_guide.py build-stopmotion` rejects multi-shot all-single-frame slideshows by default unless `--allow-slideshow` is explicitly passed, and warns when action shots drop below 3 unique frames.
     - Keep parallel image-generation batches to 4-6 calls per wave to avoid transient API capacity spikes.
   - Compile the storyboard JSON into a 24fps H.264 MP4 (and optional companion GIF for sharing/READMEs):
     ```bash
     python3 "$SCRIPTS_ROOT/bambu_guide.py" build-stopmotion \
       --spec "$PPP_RUN_DIR/storyboard.json" \
       --output "$PPP_RUN_DIR/assembly_guide.mp4" \
       --out-gif "$PPP_RUN_DIR/assembly_guide.gif"
     ```
   - Feed the returned `chapters` and `stopmotion_plan.glue_rules.tips` into `guide_bundle.json` (with `"video": "$PPP_RUN_DIR/assembly_guide.mp4"`, or mixed `tabs[]` when also adding a dedicated companion disconnect GIF for `companion_disconnect_tab == true`) and wrap into T3-native HTML with `--embed-base64` (defaults to `--max-embed-bytes 480000` so the complete UTF-8 HTML auto-fits inline caps without mutating the HD `.mp4` on disk; pass `--max-embed-bytes 0` to disable auto-transcoding):
     ```bash
     python3 "$SCRIPTS_ROOT/bambu_guide.py" render-html \
       --spec "$PPP_RUN_DIR/guide_bundle.json" \
       --out-html "$PPP_RUN_DIR/guide.html" \
       --embed-base64 \
       --max-embed-bytes 480000
     ```
3. Single-image studio GIF mode (match `recommended_mode` to the exact `animate-studio --mode` preset):
   - For pause-only hardware-insert prints (`recommended_mode == "exploded_studio_gif"`): generate the studio render from `studio_prompts.assembly` and animate with `--mode exploded-assembly`:
     ```bash
     python3 "$SCRIPTS_ROOT/bambu_guide.py" animate-studio \
       --image "$PPP_RUN_DIR/studio_exploded.jpg" \
       --mode exploded-assembly \
       --output "$PPP_RUN_DIR/pause_insert_guide.gif"
     ```
   - For disconnect-only prints (`recommended_mode == "disconnect_studio_gif"`, covering supports, stabilizer fins, brims, flexi joints, or sacrificial bridges): generate the studio render from `studio_prompts.disconnect` and animate with `--mode disconnect-supports`:
     ```bash
     python3 "$SCRIPTS_ROOT/bambu_guide.py" animate-studio \
       --image "$PPP_RUN_DIR/studio_disconnect.jpg" \
       --mode disconnect-supports \
       --output "$PPP_RUN_DIR/disconnect_guide.gif"
     ```
   - Wrap the GIF(s) and DO / AVOID callouts into T3-native interactive HTML:
     ```bash
     python3 "$SCRIPTS_ROOT/bambu_guide.py" render-html \
       --spec "$PPP_RUN_DIR/guide_bundle.json" \
       --out-html "$PPP_RUN_DIR/guide.html"
     ```
4. Offline zero-dependency fallback (when image generation or `ffmpeg` is unavailable):
   ```bash
   python3 "$SCRIPTS_ROOT/bambu_guide.py" render-webgl \
     --input "$PACKED_3MF" \
     ${PLATE_MANIFEST:+--manifest "$PLATE_MANIFEST"} \
     --out-html "$PPP_RUN_DIR/guide.html"
   ```
5. Display inline per `references/host-adapter.md`: call `html_preview({ path, width: 728 })` to verify layout and read `contentHeight`, then call `html_render({ path, title, height: min(2000, max(80, contentHeight + 10)) })`. If an embedded MP4 exceeds host HTML payload limits, link or open the standalone `.mp4` (and companion `.gif`) directly.

## 10. `hardware` - Local hardware drawer and build suggestions

Keep the inventory at `${PPP_HOME:-$HOME/.panda-panda-panda}/hardware_inventory.json` out of git. A due date does not confirm delivery. Use `mark-arrived` only for parts the user has received. Use `--all-due` only when every due item arrived.

For an open magnet pocket, skip the pause. For an embedded magnet, use `cad_lib.magnet_pocket(method="embed")` with the catalog's `embed_cover_mm`. Add the cutter's Z offset to its `pause_z_mm` for the packer's `--pause-z`. Check the resulting layer in the slice preview.

```bash
set -euo pipefail
SCRIPTS_ROOT="${PPP_SCRIPTS_DIR:-${PPP_HOME:-$HOME/.panda-panda-panda}/scripts}"

# Browse built-in maker hardware catalog and CAD pocket tolerances
python3 "$SCRIPTS_ROOT/bambu_hardware.py" catalog

# Check what is currently in your local drawer (and flag due deliveries)
python3 "$SCRIPTS_ROOT/bambu_hardware.py" inventory

# Add a newly ordered or on-hand part
python3 "$SCRIPTS_ROOT/bambu_hardware.py" add --id magnets_6x3 --qty 10 --status ordered

# Mark delivered parts as on_hand once they arrive
python3 "$SCRIPTS_ROOT/bambu_hardware.py" mark-arrived --id magnets_6x3

# Check the pocket dimensions and installation method
python3 "$SCRIPTS_ROOT/bambu_hardware.py" cad-spec --id magnets_6x3

# Suggest interactive builds matching a theme from parts already on hand
python3 "$SCRIPTS_ROOT/bambu_hardware.py" suggest --topic "car"
```

## 11. `spools` - Local filament shelf inventory and swap planner

Bambu Studio and Bambu Handy only see the spools currently loaded in your AMS; once you unload a spool onto a shelf, the official apps stop tracking it. Keep your personal spool stash at `${PPP_HOME:-$HOME/.panda-panda-panda}/spool_inventory.json` (out of git) so `concept` knows every color you own and can plan minimal 30-second AMS swaps.

```bash
set -euo pipefail
SCRIPTS_ROOT="${PPP_SCRIPTS_DIR:-${PPP_HOME:-$HOME/.panda-panda-panda}/scripts}"

# Browse built-in official Bambu filament codes and hex colors
python3 "$SCRIPTS_ROOT/bambu_spools.py" catalog --search green

# Add owned spools by official 5-digit Bambu code (auto-fills name, hex, material) or custom brand/hex
python3 "$SCRIPTS_ROOT/bambu_spools.py" add --code 10501 --qty 1
python3 "$SCRIPTS_ROOT/bambu_spools.py" add --id polymaker_olive --name "Olive Green" --hex "#556B2F" --material PLA --brand Polymaker

# Auto-sync whatever spools are currently loaded in the AMS (preserving shelf spools)
python3 "$SCRIPTS_ROOT/bambu_spools.py" sync-ams --live

# View loaded AMS slots + on-shelf colors available for creative concepts
python3 "$SCRIPTS_ROOT/bambu_spools.py" palette --live

# Plan the minimum AMS swaps for a desired 4-color concept
python3 "$SCRIPTS_ROOT/bambu_spools.py" plan-swaps --live --colors "Jade White,Red,Bambu Green,Pumpkin Orange"

# Check which spools are running low/critical/suspect-low/unknown and generate a reorder list (defaults: <=200g low, <=100g critical)
python3 "$SCRIPTS_ROOT/bambu_spools.py" low --live

# Get role-aware reorder guidance (workhorse 250g vs accent 150g) and 4-roll bulk bundle suggestions
python3 "$SCRIPTS_ROOT/bambu_spools.py" recommend-reorder --live

# Surface severity-ordered reorder, RFID/roller-dropout, bay-mismatch, and delivery-due alerts (add --notify for macOS notification)
python3 "$SCRIPTS_ROOT/bambu_spools.py" alerts --live

# Pin an AMS bay to its true physical spool when RFID fails or touchscreen color is mis-assigned (auto-clears on new verified RFID)
python3 "$SCRIPTS_ROOT/bambu_spools.py" pin-slot --slot A4 --id 10301 --notes "Touchscreen color mis-set; physical spool is Pumpkin Orange"

# Scan Bambu LAN snapshot history for RFID UUIDs, repeated roller dropouts, and suspect-low spools (optionally correlate sliced .3mf files)
python3 "$SCRIPTS_ROOT/bambu_spools.py" reconcile-history

# Deduct filament usage manually or directly from a sliced .gcode.3mf (keeps non-RFID and shelf spool weights accurate; add --only-manual-slots for automated post-finish logging)
python3 "$SCRIPTS_ROOT/bambu_spools.py" log-usage --from-3mf "$SLICE_OUT_DIR/plate.gcode.3mf" --ams-status "$PPP_RUN_DIR/status.json" --only-manual-slots
python3 "$SCRIPTS_ROOT/bambu_spools.py" log-usage --id 10501 --grams 48.5 --assume-full
```

Optional host mail-adapter order ingestion (read-only): when the host provides an email search tool and the user asks to sync filament orders, locate vendor order confirmations read-only, check `bambu_spools.py inventory` first so any order-line ID already marked `on_hand` is never reverted back to `ordered`, and add each new ordered line with a stable order-line ID (never date-only IDs, which collide on same-day purchases) so existing `on_hand` spools stay untouched while low-stock reorder alerts auto-clear:

```bash
python3 "$SCRIPTS_ROOT/bambu_spools.py" add \
  --id "bambu_${CODE}_order_${ORDER_ID}_${LINE_NUM}" \
  --code "$CODE" \
  --qty "$QTY" \
  --status ordered \
  --arrives "$ETA_YYYY_MM_DD"
```

## 12. `log` - Local print history, HMS decoding, and drying plans

Keep `${PPP_HOME:-$HOME/.panda-panda-panda}/print_log.json` out of git. `bambu_slice_gate.py slice` now writes `plate_objects` (object `identify_id` + `plate_<N>.json` `pick_id` + `bbox_mm` for mid-print Skip Objects), `waste_and_cost` (model vs flush/prime-tower waste grams and estimated USD cost), `exported_3mf_sha256`, and non-blocking `advisories` (wet AMS bays, non-fatal HMS codes) into `slice-gate-verdict.json`.

```bash
set -euo pipefail
SCRIPTS_ROOT="${PPP_SCRIPTS_DIR:-${PPP_HOME:-$HOME/.panda-panda-panda}/scripts}"

# Decode an HMS or print_error code, or inspect all active alerts from live status.json
python3 "$SCRIPTS_ROOT/bambu_hms.py" decode 0700-8006
python3 "$SCRIPTS_ROOT/bambu_hms.py" inspect-status --status-file "$PPP_RUN_DIR/status.json"

# Plan a hardware-safe drying cycle (AMS 2 Pro / AMS HT active drying vs enclosed bed fallback)
python3 "$SCRIPTS_ROOT/bambu_hms.py" drying-plan --material petg --ams-type ams_2_pro --printer p2s

# Record a verified print from a PROCEED slice verdict and sliced .gcode.3mf
python3 "$SCRIPTS_ROOT/bambu_log.py" record \
  --from-3mf "$SLICE_OUT_DIR/plate.gcode.3mf" \
  --slice-verdict "$SLICE_OUT_DIR/slice-gate-verdict.json" \
  --job-key "${JOB_KEY:-}"

# Record the final outcome, failure mode, HMS codes, and verified fix
python3 "$SCRIPTS_ROOT/bambu_log.py" update-outcome \
  --id "$PRINT_LOG_ID" \
  --outcome failed \
  --failure-mode adhesion_lift \
  --hms-code 0700-8006 \
  --fix "Added 5mm outer brim and cleaned textured PEI plate"

# Query prior prints or review fleet success rates and recurring fixes
python3 "$SCRIPTS_ROOT/bambu_log.py" query --printer p1s --material PETG
python3 "$SCRIPTS_ROOT/bambu_log.py" stats
```
