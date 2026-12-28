---
name: panda-panda-panda
description: "Designs and checks Bambu Lab multi-color 3D prints. Use for workshop briefs, concepts using owned spools and hardware, HueForge reliefs, CAD builds, .3mf packing, Bambu Studio slicing and manual handoff, live AMS checks, assembly guides and printer recovery."
argument-hint: "<brief|status|concept|build|pack|slice|print|guide|hardware|spools|log|troubleshoot|doctor> [target] [--profile standard|detailed-character|simple-block] [--printer p2s|x1c|x1e|p1s|p1p|a1|a1_mini|h2s|h2d|h2d_pro|h2c|x2d] [--nozzle 0.2|0.4|0.6|0.8] [--hotends 1-6] [--preset <preset>] [--host <lan-ip>] [--skip-cad-receipt]"
allowed-tools: "Bash(python3 *), Bash(open *), Read, Write, Edit"
---

# Panda Panda Panda — Bambu Lab 3D Printing Workflow

Only the local operator approves and clicks Send for each job. For Panda candidates, route both `slice` and `print` through `bambu_release.py review` in `references/workflow.md`. Neither a successful slice nor a chat message authorizes an agent to send.

## Cardinal rules

1. Start `brief`, `concept` and `build` with the workshop brief in `references/workflow.md`. Stay offline unless the user requests a live read, including when design references suggest querying the printer. For live status and before printing, run `bambu_preflight.py status` to verify the actual printer, AMS assignments and grams. A brief never authorizes a print. Keep LAN addresses, serials, access codes and orders out of tracked files.
2. Use confirmed filament colors, preferring loaded spools and identifying shelf swaps. Render realistic layer lines (or Beer-Lambert `0.08 mm` HueForge optical simulations for flat relief plaques), and before printing any new sculptural model, inspect a real-layer-height preview (raking-light HueForge simulation, raw CAD preview, or zoomed Bambu Studio Preview toolpath screenshot) rather than relying on idealized AI concept art. When proposing a flat HueForge or low-relief alternative alongside a chunky 3D concept, always state the exact Z thickness in mm and show a 4-angle assembled CAD turnaround (`bambu_cad_preview.py inspect`) before asking the user to pick.
3. Default to HueForge ("Oil Painting" filament painting at `0.08 mm`) for detailed portraits, animals, scenes, plaques, and mezuzah art, and enforce hard 3D geometry quality gates for sculptural builds: detailed multi-color characters >= 70 mm tall on a 0.4 mm nozzle; never print upward-facing curved eyes/faces/beaks at coarse `0.24 mm` layers; back pure white surfaces with `>= 1.6 mm` solid white core + `flush_multiplier >= 0.90` next to red/blue/yellow; eliminate narrow `2-5 mm` overhang crevices behind reliefs so zero supports scar visible seams; keep print-in-place joints >= 0.60 mm with 45-degree teardrop ceilings and recessed bottom spines; separate thin spears/sticks into flat CAD snap-in parts; and use strictly non-coplanar boolean offsets on multi-body CAD inlays.
4. Pack `.3mf` assemblies deterministically. Use `bambu_3mf_pack.py` so the target printer's official presets (P2S by default; supports `x1c`, `x1e`, `p1s`, `p1p`, `a1`, `a1_mini`, `h2s`, `h2d`, `h2d_pro`, `h2c`, and `x2d`, see `references/printers.md`), real multi-material filament presets (`--material pla|petg-hf|petg|abs|asa|tpu|tpu-ams|pla-cf|petg-cf|pc|pp|pa-cf|paht-cf|ppa-cf|pps-cf|support-pla`), deterministic 2D `--auto-arrange` / `auto-layout` (reserving grown prime tower and cutter keepouts, reporting multi-plate splits on overflow), parent `<object>` extruder metadata, single-pass `paint_color` remapping, `flush_multiplier >= 0.75` (`>= 0.90` when pure white borders red/blue/yellow), `alignedrectilinear` 100% infill for HueForge slabs, `classic` walls at `>= 0.20 mm`, 0.2 mm abrasive blocks and open-frame enclosure warnings, filament-cutter exclusion zones (`X 0-18, Y 0-28` on X1/P1), and bed/Prime Tower clearances are validated in code. On dual-nozzle printers (`h2d`, `h2d_pro`, `h2c`, `x2d`) always pack with `--ams-status` (or `--filament-nozzles`) so every filament is pinned to the nozzle its AMS feeds. With more AMS units than the template has filaments (a third AMS, an AMS HT), `pack` adds the extra filament rows itself. On the H2C pass `--hotends N` for the installed Vortek hotends and `--nozzle` when they are not 0.4 mm.
5. Visually inspect every packed `.3mf` and bind a SHA-256 receipt before slicing. Use `bambu_cad_preview.py orient` when choosing the lowest-overhang, highest-contact print orientation for a new part, and run `bambu_cad_preview.py inspect` on the packed `.3mf` to run all FDM physics checks (`solids`, `mesh`, `build_volume`, `floating`, `overhang`, `min_wall`, `hole_ceiling`, `warp_risk`, `stability`, `pin`, height floor, and optional `--hardware` height/profile caps), render multi-angle / cross-section (`--views operator|assembly`, `--cut AXIS=MM`) PNGs, and write `cad-preview-receipt.json`. For multi-part builds with mounted badges, hats, or face plates, also run `bambu_cad_preview.py assemble-check --fail-on-collision` to catch assembled collisions, face occlusion, and assembled height violations before slicing. Use `bambu_measurements.py` + `bambu_fit_test.py` for real caliper provenance and stepped tolerance calibration, and `bambu_viewer.py serve` for offline interactive WebGL inspection.
6. Require a zero-warning Studio CLI slice, matching CAD and assembly evidence, a reviewed plate preview, time, weight and sufficient filament. Use `bambu_slice_gate.py slice` directly only for standalone plates. Check payload budgets with `--hardware` / `--max-weight-g` for motorized or wind-up shells.
7. Hand the reviewed files and pre-send checks to the operator. A GUI re-slice invalidates prior approval and slice-dependent guides. Never add unrequested objects. For a long print window, show requested builds and per-spool grams and get approval before packing or opening Studio.
8. After the operator identifies the actual job and final plate, run `bambu_guide.py inspect-steps` for assembly or disconnect instructions (pass an assembly-level `--manifest` for a multi-plate build). When `needs_guide == true` or the user asks how to assemble or disconnect parts, follow `stopmotion_plan.recommended_mode` (or fall back per `references/host-adapter.md` when media encoders or inline rendering are unavailable):
   - For multi-part assemblies (`recommended_mode == "real_life_stopmotion_mp4"`), default to the real-life stop-motion MP4 workflow: pure image generation (CAD angle refs -> pixel-locked studio photo waves chained via image-to-image edits, 4-6 parallel edits per batch, 4-6 sequential locked frames per action shot so real motion plays instead of a 1-frame-per-step slideshow, gravity-clamped tabletop orientations, spaced 2 mm centered glue dots vs flood lines, 3 pinhead micro-dots on visible seams, zero glue on moving/snap parts) -> `bambu_guide.py build-stopmotion` (which blocks multi-shot 1-frame slideshows by default) -> `bambu_guide.py render-html --embed-base64` -> `html_preview` -> `html_render` (zero paid video APIs, zero Blender).
   - For disconnect-only or single-step pause prints, use `bambu_guide.py animate-studio` + `bambu_guide.py render-html`.
   - When image generation or `ffmpeg` is unavailable, fall back cleanly to offline 60fps WebGL2 via `bambu_guide.py render-webgl`.
9. Never yank loaded filament out of a clamped AMS feeder funnel on overload errors (`0700-8006`, `0700-8007`, `0700-8010`). Relieve tension by rotating the spool backward, free any pinched strand from the spool-flange crack, check the two-piece refill spool lock, close the lid, and Resume.

## Start here

Load `references/host-adapter.md` first to resolve `SCRIPTS_ROOT`. Create a fresh `$PPP_RUN_DIR` only for generated artifacts.

## Route table

Match the user's request to a canonical verb and execute the corresponding section in `references/workflow.md`:

| Verb | Purpose | Mutates printer / GUI |
|---|---|---|
| `brief` | Preview selected workshop constraints and open measurement questions for any chat | No |
| `status` | Query live printer state, temperatures, active job, decoded HMS/error alerts, AMS humidity advisories, and loaded AMS slot colors/grams/RFID status | No |
| `concept` | Generate filament-honest FDM concept renders or HueForge optical previews | No |
| `build` | Author HueForge oil-painting tiles or CAD/mesh geometry enforcing physical quality tolerances | Local files only |
| `pack` | Assemble, remap `paint_color`, and audit a `.3mf` plate with bed/Prime Tower collision and nozzle-reach checks | Local files only |
| `slice` | Run post-pack CAD preview receipt + Bambu Studio CLI zero-warning slice + AMS runway gate | Local files only |
| `print` | Review the selected plate and hand off to the operator in Studio | Manual only |
| `guide` | Build real-life stop-motion assembly MP4s (standard for multi-part assemblies), looping disconnect GIFs, or offline 60fps WebGL2 3D fallback and render inline in T3 HTML | Local files only |
| `hardware` | Track parts in `~/.panda-panda-panda/hardware_inventory.json`, look up CAD dimensions and suggest builds from parts on hand | Local files only |
| `spools` | Track owned filament spools (loaded + off-printer shelf) in `~/.panda-panda-panda/spool_inventory.json`, pin mis-colored/unverified bays, reconcile AMS dropout history, plan minimum-swap palettes, and emit reorder/bay alerts | Local files only |
| `log` | Record verified prints, log outcomes/failure modes/HMS codes/fixes, and query local print history and stats in `~/.panda-panda-panda/print_log.json` | Local files only |
| `troubleshoot` | Decode live HMS or `print_error` codes (`bambu_hms.py`), plan AMS/bed filament drying, and run guided recovery for AMS tangles/overloads, missed-RFID mapping, spool swaps, standing supports, or tight flexi joints | Guided physical / resume |
| `doctor` | Check `bambu` CLI, Bambu Studio CLI, `cua-driver`, and optional 3D Python libs | No |

## References

- `references/host-adapter.md` — Script/run-dir resolution and manual Studio pre-send checks.
- `references/workflow.md` — Workshop brief and step-by-step commands for each verb.
- `references/design-and-cad-rules.md` — HueForge ("oil painting") default recipe, Z-staggered selective HueForge, sculptural quality gates, non-coplanar boolean hygiene, hardware cavities, and preview honesty.
- `references/printers.md` — Printer profiles for all 12 supported Bambu Lab models (`p2s`, `x1c`, `x1e`, `p1s`, `p1p`, `a1`, `a1_mini`, `h2s`, `h2d`, `h2d_pro`, `h2c`, `x2d`), X1/P1 cutter keepout zones, H2D/H2D Pro/H2C/X2D dual-nozzle reach, global AMS slot numbers, and pinning filaments to nozzles with `--ams-status`.
- `references/slicing-and-ams.md` — Official P2S presets, parent extruder XML metadata, single-pass `paint_color` remapping, flush floors, Arachne guard, multi-set swap-sharing math, and missed-RFID decoding.
- `references/troubleshooting.md` — Recovery runbooks for AMS feeder overloads, 30-second AMS 2 Pro spool swaps, hot-bed removal safety, tight flexi joints, and duplicate Bambu Studio cleanup.
