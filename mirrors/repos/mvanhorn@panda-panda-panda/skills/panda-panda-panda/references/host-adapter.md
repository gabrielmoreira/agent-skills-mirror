# Panda Panda Panda Host Adapter

## Script resolution and run directory setup

In Claude Code and Codex resolve `SCRIPTS_ROOT` first. A workshop preview needs only the installed scripts and Python, not a run directory, Studio or a printer. If local access is unavailable or denied, ask for a reviewed brief or manually supplied facts instead of searching other locations.

```bash
set -euo pipefail
PPP_ROOT="${PPP_HOME:-$HOME/.panda-panda-panda}"
SCRIPTS_ROOT="${PPP_SCRIPTS_DIR:-$PPP_ROOT/scripts}"
if [ ! -f "$SCRIPTS_ROOT/bambu_preflight.py" ] && [ -f "./scripts/bambu_preflight.py" ]; then
  SCRIPTS_ROOT="$(pwd)/scripts"
fi
```

For generated meshes, previews, receipts and slice artifacts, check the required scripts and create a timestamped `$PPP_RUN_DIR`:

```bash
for req in bambu_preflight.py bambu_3mf_pack.py bambu_cad_preview.py bambu_slice_gate.py; do
  if [ ! -f "$SCRIPTS_ROOT/$req" ]; then
    echo "Missing $req under $SCRIPTS_ROOT. Run ./install.sh first." >&2
    exit 1
  fi
done

PPP_RUN_ID="run-$(date -u +%Y%m%dT%H%M%SZ)-$$"
PPP_RUN_DIR="${PPP_RUNS_ROOT:-$PPP_ROOT/runs}/$PPP_RUN_ID"
mkdir -p "$PPP_RUN_DIR"
printf 'SCRIPTS_ROOT=%s\nPPP_RUN_DIR=%s\n' "$SCRIPTS_ROOT" "$PPP_RUN_DIR"
```

## Single-instance stealth Bambu Studio protocol (macOS, default autonomous send)

When the user approves printing and `cua-driver` is installed on macOS, drive Bambu Studio end-to-end in the background without stealing the user's cursor, focus, or Spaces:

1. Ensure the embedded `cua-driver` daemon is running (inherits host TCC permissions with zero prompts and zero cursor overlay), reuse a short session label across calls, and close only your session with `cua-driver call end_session '{"session":"<label>"}'` when finished (never run `cua-driver stop`):
   ```bash
   cua-driver status >/dev/null 2>&1 || (CUA_DRIVER_ALLOW_CAPTURE_CONSENT_ALERT=1 nohup cua-driver serve --embedded --no-permissions-gate --no-overlay >/tmp/cua-driver.log 2>&1 & sleep 1.5)
   ```
2. Open the verified **packed** `.3mf` silently with `open -g -a BambuStudio "$PACKED_3MF"` rather than `.gcode.3mf`. Opening a `.gcode.3mf` in the Studio GUI can reset `Enable support` to unchecked on re-slice, whereas the packed `.3mf` preserves all project overrides (`enable_support`, `support_type`, `flush_multiplier`, filament presets). Never spawn duplicate instances with `open -n`, and never kill an active uploading/printing Bambu Studio process without user permission.
3. Check running instances (`pgrep -fl BambuStudio`) and locate the exact `(pid, window_id)` for your opened plate via `cua-driver call list_windows '{}'`.
4. Drive Bambu Studio strictly with `delivery_mode: "background"` — never steal foreground focus or use screen-hijacking computer-use tools. Because Bambu Studio's custom toolbar and dialog controls often omit standard macOS AX buttons, never hardcode monitor-specific coordinates:
   - Capture a fresh window screenshot via `cua-driver call get_window_state '{"session":"<label>","pid":<pid>,"window_id":<wid>,"include_screenshot":true,"include_accessibility_tree":false}'`.
   - Decode `screenshot_png_b64`, visually inspect the PNG, and measure button centers in that screenshot's exact pixel dimensions (`screenshot_width x screenshot_height`) before clicking `Device`, Play, `Preview`, `Slice plate`, `Print plate`, and `Send`.
5. **Pin the target printer first (`Device` tab), then verify live empty bed and missed-RFID AMS slots:**
   - Pin all `bambu_preflight.py status` and `runway` calls to the exact target printer (`--host "$BAMBU_HOST"` when multiple printers are on the LAN) and verify `printer.name` and `printer.profile`.
   - Open the `Device` tab in Bambu Studio and **select and verify the exact target printer name in the top-left device selector FIRST** before checking its camera or editing its AMS slots so checks can never inspect one printer and send to another.
   - Check the selected printer's camera autonomously in background mode before sending. If the stream panel shows a stale `Non-live image` placeholder, click the Play icon inside the camera frame via `cua-driver`, wait ~3-4 seconds, capture a fresh screenshot, and visually verify an empty build plate. Only pause and ask the user if the camera stream fails to connect or the bed still has parts/obstructions on it.
6. **Automated background `Device`-tab AMS assignment for missed-RFID / non-Bambu spools:**
   - If `bambu_preflight.py status` reports `present: true` with `needs_manual_assignment: true` (or the Send dialog hides a required slot and remaps a color onto the wrong spool), widen the Bambu Studio window (e.g., `1580 x 900`) so all 4 AMS slots (`A1`-`A4`) render without horizontal scrolling.
   - On the verified target printer's `Device` tab, click the `?` / pencil Edit icon on the unassigned slot, select `System presets -> Bambu Lab -> <matching material>`, pick the matching color swatch, and click `Confirm`.
   - Re-fetch fresh live `bambu_preflight.py status` (pinned to that same printer) and verify `bambu_preflight.py runway` returns `PROCEED` before proceeding to `Send`.
7. **Zero-warning GUI slice and insert-pause verification (`Preview` tab):**
   - Click `Slice plate` and inspect the post-slice `Preview` screenshot before clicking `Print plate`.
   - Confirm `Slice ok.` with zero orange warning popups and verify that time and per-slot filament grams match the CLI slice gate.
   - Whenever the plate requires supports, verify on the `Support` tab that `Enable support` is checked (matching `tree(auto)` / `On build plate only` as packed) and that the `Support` column in Slicing Result is `> 0 g`.
   - Whenever the plate has `--pause-z` hardware inserts or belongs to an imported Panda candidate (`$ATTEMPT`), export the GUI-sliced plate separately (`File -> Export -> Export plate sliced file...` -> `$PPP_RUN_DIR/final.gcode.3mf`, never overwriting the original review archive) and verify executable insert pause heights before clicking `Send`: run `bambu_guide.py attempt "$ATTEMPT" --final-plate "$PPP_RUN_DIR/final.gcode.3mf" --out-html "$PPP_RUN_DIR/final.html"` first for imported candidates (which runs `bambu_release.check_final_plate` against accepted pause heights and settings and writes the stamped guide; run the same command with `--check` afterward only when re-verifying that saved guide), or `bambu_guide.py inspect-steps --input "$PPP_RUN_DIR/final.gcode.3mf"` for standalone pause plates. Use that checked final archive for the post-print guide and tracking instead of `$PACKED_3MF`.
8. **Send dialog verification and live `RUNNING` confirmation:**
   - Click `Print plate`, locate the `Send print job` dialog window via `list_windows`, capture its screenshot, and visually confirm: the exact same target printer name verified in Step 5, installed nozzle diameter, plate type, and exact 1-to-1 AMS slot mapping (plus left/right nozzle assignment on H2D/H2D Pro/H2C/X2D).
   - Click `Send` in background mode, then poll `bambu_preflight.py status` (pinned to that same printer) until `state` transitions to `PREPARE` or `RUNNING` with the expected job name and `print_error == 0`. Never report a print as started before live status confirms it, and never blindly click `Send` a second time if the outcome is uncertain (check live status first).

## Manual Bambu Studio handoff fallback

Fall back to manual Studio handoff only when `cua-driver` is unavailable (non-macOS or headless hosts), the build plate appears occupied, an active hardware alert or spool/nozzle mismatch blocks the job, or the user explicitly requests manual handoff:

1. Give the user the selected `packed` and `sliced` local paths and flag any small loose parts (`small_parts_keep`) or attended `--pause-z` hardware inserts.
2. Have the user verify the Studio preview (including visible support toolpaths when requested), exact device/nozzle/AMS slot mapping, remaining grams (`buffered_g` with 15% margin), `IDLE`/`FINISH` with zero alerts, and a clear build plate before clicking `Send`.
3. Remind the user that a manual GUI re-slice changes the final `.gcode.3mf` and should be re-checked for warnings, supports, and pauses before printing.

## Inline T3 HTML guide display contract

When presenting post-print assembly or disconnect guides generated by `bambu_guide.py`:

1. Always call `html_preview({ path: "<abs-path>/guide.html", width: 728 })` first to verify zero console errors, clean light/dark theme readability, and exact `contentHeight`.
2. Then call `html_render({ path: "<abs-path>/guide.html", title: "<concise guide title>", height: min(2000, max(80, contentHeight + 10)) })` so the looping stop-motion MP4, studio GIF(s), or 60fps WebGL2 stage appear live inline above your reply.
3. For `<video>` MP4/WebM guides (standard for multi-part assembly), pass `--embed-base64` to `render-html` so T3 plays the 24fps H.264 `<video>` inline without needing an external file server. `render-html` defaults to `--max-embed-bytes 480000` (auto-transcoding unique embedded videos into a temporary copy to keep the complete UTF-8 HTML inside the 512 KB inline render limit while leaving the HD `.mp4` untouched on disk). If an embedded HTML file still exceeds host payload limits (`exceeds_max_embed_bytes == true`), open or link the standalone `.mp4` (and optional companion `.gif`) directly.
4. Keep all `<img src="/abs/path/guide.gif">` tags as static HTML attributes toggled via CSS classes (never dynamic JS path strings) so T3 inlines every GIF reliably.
5. On hosts without `html_render` (terminal CLI, GitHub, plain chat), embed the standalone looping GIF directly with Markdown image syntax (`![Assembly guide](/abs/path/assembly_guide.gif)`) or pass `--embed-base64` to `render-html` for a single portable HTML file.
