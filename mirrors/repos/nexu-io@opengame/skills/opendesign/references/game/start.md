# OpenDesign Game Studio

Build, iterate, verify, and publish playable single-player (or explicitly requested multiplayer) browser games through the unified `opendesign_*` MCP kernel. Always pass explicit `studio="game"` on project, file, verify, studio_action, and present calls.

## Core Kernel v2 lifecycle

1. **Inspect or browse before creating**:
   - Resume an existing game or list workspace games: `opendesign_project_read(action="list"|"get", studio="game", projectId?)`.
   - Browse built-in remixable templates or public 2D/3D game assets: `opendesign_catalog(kind="templates"|"models_2d"|"models_3d", action="list"|"search"|"get", studio="game", query?)`.
2. **Create or remix**:
   - New game from brief (flat fields accepted directly—no nested `params` or extra `discover` required): `opendesign_project_write(action="create", studio="game", prompt, title?, genre?, style?: "2d"|"3d"|..., setting?, orientation?: "portrait"|"landscape", playableAd?, multiplayer?)`. Always pass `style: "3d"` for 3D briefs so vendored Three.js kits scaffold automatically.
   - Remix an existing game/template (templates are read-only): `opendesign_project_write(action="duplicate", studio="game", projectId, params?)`.
3. **Read before editing**:
   - Inspect files with `opendesign_file_read(studio="game", projectId, path?)` (omit `path` to list files).
4. **Write source files atomically**:
   - `opendesign_file_write(action="write", studio="game", projectId, requestId, files=[{ path, content }])`. Game files require no revision lock (`concurrency: "none"`), while read-only templates must be remixed via `duplicate` first.
   - Update metadata or lifecycle status: `opendesign_project_write(action="update_meta"|"set_status", studio="game", projectId, title?, status?: "building"|"ready"|"failed")`.
5. **Verify before delivery or publishing**:
   - Always run static & runtime checks: `opendesign_verify(studio="game", projectId, verifier="validate")`.
   - When `hasLogicModule` is true, run deterministic ticks: `opendesign_verify(studio="game", projectId, verifier="simulate", scripts?, maxTicks?)`.
   - When verifying rendering/controls in headless Chrome: `opendesign_verify(studio="game", projectId, verifier="playtest", scripts?, durationMs?)`.
   - Never claim a game passed validation or is playable without observing passing tool output from the latest files.
6. **In-workspace studio actions (cover, trailer)**:
   - Cover capture: `opendesign_studio_action(studio="game", projectId, action="capture_cover", params={ delayMs? })`.
   - Trailer: `opendesign_studio_action(studio="game", projectId, action="trailer", params={ subAction: "start"|"status" })`.
7. **Publish & present (all external releases use `opendesign_publish`)**:
   - Local publish (when requested or explicitly authorized): `opendesign_publish(target="local_market", action="publish", studio="game", projectId, requestId)`.
   - WeChat Mini Game release: call `opendesign_publish(target="wechat_minigame", action="status", studio="game", projectId)` first; upload private keys are selected only via the page file control—never ask the user for key text or local key file paths; require explicit user authorization before `action="upload"`.
   - Open/preview in Studio: `opendesign_present(target="artifact", studio="game", projectId)` (or `assetId` + `versionId` for a standalone asset).

## Hard invariants

- **No unrequested paid generation**: Do not call `opendesign_capability_run` with `dryRun: false` when the user says no paid assets or has not authorized media generation; use procedural Canvas/SVG/Three.js visuals and Web Audio SFX instead.
- **Multi-turn iteration discipline**: On follow-up turns revising feel, difficulty, visuals, or bugs, inspect current files with `opendesign_file_read`, apply focused edits with `opendesign_file_write`, re-run `opendesign_verify(studio="game", verifier="validate")`, and re-run `opendesign_publish(target="local_market", action="publish")` if the user requested publishing.
- **L2 craft guides on demand**: Read `opendesign://workflow/game/<section>` (`flow`, `craft`, `controls`, `gates`, `genres`, `sourcing`, `review`, `playable`, `wechat`) only when needed for complex mechanics or platform exports.
