# OpenDesign Game Studio

Build, iterate, verify, and publish playable single-player browser games via the `opendesign_*` kernel, passing `studio="game"` explicitly on every project, file, verification, studio action, and presentation call.

## Core Kernel v2 lifecycle

1. **Inspect or browse before creating**:
   - Resume an existing game or list workspace games: `opendesign_project_read(action="list"|"get", studio="game", projectId?)`.
   - Browse built-in remixable templates or public 2D/3D game assets: `opendesign_catalog(kind="templates"|"models_2d"|"models_3d", action="list"|"search"|"get", studio="game", query?)`.
   - No fixed idea yet, or asking what earns, trends or passes review: `opendesign_catalog(kind="community", action="search", query?, filters?)` searches the Community tab's index of public posts small-game makers follow (read-only). Offer 2–3 directions with each post's `sourceUrl`; `selfReported` numbers are the author's claim, not expected earnings; borrow the idea only and keep art, names and levels original.
2. **Create or remix**:
   - New game from brief (flat fields accepted directly—no nested `params` or extra `discover` required): `opendesign_project_write(action="create", studio="game", prompt, title?, genre?, style?: "pixel"|"minimal"|"ascii"|"voxel"|"anime"|"3d", setting?, orientation?: "portrait"|"landscape", playableAd?)`. Always pass `style: "3d"` for 3D briefs so vendored Three.js kits scaffold automatically (for 2D games pick one of the 2D art styles above or omit `style`; Game Studio authoring is single-player only).
   - Remix an existing game/template (templates are read-only): `opendesign_project_write(action="duplicate", studio="game", projectId, params?)`.
3. **Read before editing**:
   - Inspect files with `opendesign_file_read(studio="game", projectId, path?)` (omit `path` to list files).
4. **Write source files atomically**:
   - `opendesign_file_write(action="write", studio="game", projectId, requestId, files=[{ path, content }])`. Game files require no revision lock (`concurrency: "none"`), while read-only templates must be remixed via `duplicate` first.
   - Update metadata or lifecycle status: `opendesign_project_write(action="update_meta"|"set_status", studio="game", projectId, title?, genre?, style?, setting?, orientation?, playableAd?, status?: "building"|"ready"|"failed")`.
5. **Verify before delivery or publishing**:
   - Always run static & runtime checks: `opendesign_verify(studio="game", projectId, verifier="validate")`.
   - When `hasLogicModule` is true, run deterministic ticks: `opendesign_verify(studio="game", projectId, verifier="simulate", scripts?, maxTicks?)`.
   - When verifying rendering/controls in headless Chrome: `opendesign_verify(studio="game", projectId, verifier="playtest", scripts?, durationMs?, params?: { query?, containerAudit?, audioAudit?, personaAudit? })`.
   - Never claim a game passed validation or is playable without observing passing tool output from the latest files.
6. **In-workspace studio actions (cover, trailer, channel export)**:
   - Cover capture: `opendesign_studio_action(studio="game", projectId, action="capture_cover", params={ delayMs? })`.
   - Trailer: `opendesign_studio_action(studio="game", projectId, action="trailer", params={ subAction: "start"|"status", mode?: "default"|"playable_fail_close" })`.
   - Channel/package export (only on explicit user request): `opendesign_studio_action(studio="game", projectId, action="export", params={ format: "playable"|"zip"|"douyin_minigame"|"taptap", network?: "douyin_playable"|"tencent_playable"|"applovin"|"meta"|"google"|"unity"|"tiktok"|"mintegral"|"moloco"|"liftoff"|"mraid", ios?, android?, lang?, difficulty?, ctaText? })`.
7. **Publish & present (all external releases use `opendesign_publish`)**:
   - Local market or HTTPS cloud share (only on explicit user request): `opendesign_publish(target="local_market"|"cloud_web", action="publish", studio="game", projectId, requestId)`.
   - WeChat Mini Game publishing (**only when the user asks to port, preview QR, or upload to WeChat Console** — for authoring a WeChat-style portrait mini-game, use `opendesign://workflow/game/minigame` instead and do not call `opendesign_publish`): read `opendesign://workflow/game/wechat` and call `opendesign_publish(target="wechat_minigame", action="status", studio="game", projectId)` first, then follow `status.guidance`. Upload keys stay inside Studio's Publish panel (never request key content or file paths), and `upload` requires explicit user approval.
   - TapTap H5: read `opendesign://workflow/game/taptap` before running CLI publish steps or store art prep.
   - Open/preview in Studio: `opendesign_present(target="artifact", studio="game", projectId)` (or `assetId` + `versionId` for a standalone asset).

## Hard invariants

- **Explicit intent over UI defaults**: Treat composer tabs, preset categories, viewport hints, or `playableAd` flags as soft context rather than rigid commands. Commercial or casual portrait mini-games (full gameplay loops with saved progress and optional in-game rewarded-video ad placements) are NOT 30–60s buy-side playable ads: clear `playableAd=false` via `opendesign_project_write(action="update_meta", studio="game", ...)` and read `opendesign://workflow/game/minigame`. Load `opendesign://workflow/game/playable` solely when the user actually wants a short interactive ad creative (no storage, store CTA end card). For long-session standalone games, clear mismatched `playableAd` or `orientation` flags before writing code. For pure game Q&A, feasibility checks, or read-only local source inspection—or when the user asks to align goals before starting—respond without creating or editing game files.
- **No unrequested paid generation**: Do not call `opendesign_capability_run` with `dryRun: false` when the user says no paid assets or has not authorized media generation; use procedural Canvas/SVG/Three.js visuals and Web Audio SFX instead.
- **Never-ask defaults & multi-turn revision freeze**: Infer unspecified visual/audio/difficulty defaults and ship a complete first playable immediately instead of blocking on preference questionnaires. On follow-up turns revising feel, difficulty, visuals, or bugs, inspect current files with `opendesign_file_read`, preserve working controls and baseline `config` knobs (plus optional `design/contract.json`), apply surgical edits with `opendesign_file_write`, re-run `opendesign_verify(studio="game", verifier="validate")`, and re-run `opendesign_publish(target="local_market", action="publish")` if the user requested publishing.
- **L2 craft guides on demand**: Read `opendesign://workflow/game/<section>` (`minigame` for any 9:16 portrait casual/one-hand/IAA standalone mini-game regardless of entry tab or whether WeChat/Douyin is named, `playable` for 30–60s buy-side playable ads, plus `flow`, `craft`, `controls`, `gates`, `genres`, `sourcing`, `review`, `wechat`, `taptap`, `remake`) only when needed for specialized modes, complex mechanics, commercial clean-room original remakes, or platform exports. New 2D drafts include thin pure-JS helpers under `./kits/` (`OneHandInput.js`, `SafeAudioKit.js`, `PlayableShell.js`).
