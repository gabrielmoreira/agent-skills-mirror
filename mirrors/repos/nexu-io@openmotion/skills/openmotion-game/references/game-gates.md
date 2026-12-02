> Written for OpenMotion; see [source and execution notes](../PROVENANCE.md).

# Adaptive Pipeline, Gates, and Stop-Loss

Quality comes from a tight loop: explicit genre & invariant contract → parallel asset + chassis build → honest single-pass verification → disciplined stop-loss. Gates block on broken rules, Hard Fail violations, or off-brief drift — never on minor polish.

## Track Selection

| Track | When to Use | Workflow |
|---|---|---|
| **Full Track** | `realtime-3d`, `puzzle-pressure`, `strategy-combo`, `sandbox-explore`, multi-level / playable ads, or generated multimodal assets | Plan & concurrent asset launch → build chassis + integrate real assets in one pass → consolidated verification & fresh-eyes visual review → deliver |
| **Fast Track** | Solo single-screen 2D `skill-flow` or simple `progression-rng` with zero generated assets | Compact brief + 3–5 Hard Fails → build core + `config` + feel → single combined verification (`validate`, `simulate`, `playtest` + screenshot review) → cover & deliver |

## Full Track — Elastic Parallel Pipeline (Whitebox Preview First)

Dogfooding showed that leaving players waiting 5–10 minutes on a blank screen causes high drop-off. Keep the real scene/entity chassis once (never write two throwaway codebases), while surfacing a playable preview early:

1. **Plan & Launch Assets Concurrently.** Write `design/plan.md`, `design/style.md`, and `design/assets.csv` (run [game-lookup.md](game-lookup.md) when triggered). For official template remixes, extract/open the template copy for ~10s instant play before running heavy edits. For new games with paid media, obtain one upfront spend confirmation and **submit the independent asset batch concurrently** right away.
2. **Playable Whitebox Core First → Single Art & Audio Layering Pass.** While cloud media jobs run, author the core rules/physics, 3C input layer, clean readable whitebox visuals + Web Audio placeholders, `window.__omGame` (`getState`, `getStats`, `sendAction`, `runSelfTests`), and `config` block, and let the player preview the working gameplay loop immediately (localhost HTTP server in Stage 1, workspace preview in Stage 2). Once media jobs finish, inspect via batch contact-sheet `read` (and `scripts/game-glb-inspect.mjs` for 3D GLBs), download each file individually into `./assets/` (Stage 1) or bind Shelf URLs (Stage 2), and swap real art, sprites, PBR textures, BGM, and SFX onto the same chassis in one clean pass.
3. **Consolidated Verification & Independent Visual Review.** Run the verification stack matched to your mode and architecture (local ESM/Node sweeps + `runSelfTests()` + browser checks in Stage 1; `openmotion_game_validate`/`simulate`/`playtest` in Stage 2), capture multi-point gameplay screenshots, and perform a fresh-eyes review against `design/plan.md` and `design/style.md` (if sub-agents are unavailable, re-read only plan/style/screenshots — never grade from memory). On heavy 3D or Remix builds, reserve one focused **Visual Clarity & Budget Pass** after full integration to trim blurry assets, excessive bloom/overexposure, or runaway multi-pass draw cost.
4. **Deliver.** In Stage 1, verify the local HTTP preview URL/command and `design/verification.md`. In Stage 2, finish `capture_cover` → `design/verification.md` → `validate` → `update_meta` → `set_status("ready")` → authorized `publish` cleanly inside the turn.

## Verification Boundaries (Match Harness to Architecture)

Keep authoritative state honest — **never build a fake parallel `logic.js` stub just to satisfy `simulate`**.

- **Deterministic logic simulation (`openmotion_game_simulate`) — for games with `logic.js`:** Primary balance/solvability harness for `puzzle-pressure`, `strategy-combo`, `progression-rng`, and rule-driven `skill-flow`. Runs on one fixed seed (`'game-simulation'`), max 100,000 scripted inputs, 32 KiB summary:
  1. **Skilled (`scripts: "reference"`):** Reaches terminal win (`{ over: true, winners: [...] }`). On endless score-chasers with `logic.js`, define a real player-facing win milestone in `config` (with optional post-win endless continue).
  2. **Weak (explicit degraded `GameSimulationStep[]` array):** Progresses partway and struggles or loses (never pass `"degraded"` as a string).
  3. **Idle (`scripts: "idle"`):** Reaches terminal loss (`over: true, winners: []`) within `< 2500` ticks (for untimed turn/puzzle games, use silent `config.idleLossTicks` / `config.idleAutoPassTicks` in `1200–2200` ticks).
  - Run fast 20–50 seed Node sweeps locally when shell access exists instead of looping dozens of MCP `simulate` calls.
- **Browser playtest + Self-Tests (`openmotion_game_playtest`) — for ALL games, primary for `realtime-3d` & `sandbox-explore`:**
  - Put your 3–5 highest-risk project invariants (collision self-consistency, finite coordinates/velocities, space/camera clearances, progression/state transitions, loading-overlay unmount & input handoff) into **`window.__omGame.runSelfTests()`** returning `{ [checkName]: { pass: boolean, detail?: string } }`. `openmotion_game_playtest` automatically runs it and reports each check as an assertion.
  - Consolidate checks into **1–2 focused playtest runs** using explicit per-client `scripts`, `waitForReadyMs` when loading async media/GLBs, `{ type: "action", action }` (dispatching `window.__omGame.sendAction` to reach key visual states directly — e.g. front/back hero grounding, phase 2, peak VFX, max-density HUD), and `{ type: "screenshot", label }` (automatically composited into `contactSheetPath` when ≥2 captures exist) without wasting extra browser launches.
- **Anti-reward-hacking:** Never weaken thresholds to force a green run or let `pilot`/`referenceRoute` cheat hidden state. If headless Chrome/loopback is unavailable, run `validate` (and `simulate` if applicable) and report skipped browser checks honestly.

## Stop-Loss Rules

- **Severity tiers:** **P0 blocking** (errors, freezes, Hard Fail violation, broken self-tests, collapsed FPS); **P1 experience** (core feel/difficulty/readability/HUD clipping); **P2 polish** (minor details and rare edge cases). Fix P0 and in-scope P1; log P2 under `## Known gaps (P2)` in `design/verification.md`.
- **Round cap:** At most 3 P1 fix rounds, then hand remaining P1/P2 to the user. If a core loop P0 recurs across 2 rounds, pivot the mechanic instead of endlessly tweaking numbers.

## Reporting P2 to the User

Automated checks raise the floor; final feel belongs to human hands:
- Surface 3–5 highest-leverage `config` parameters in plain language for fast follow-up tuning.
- List at most **five numbered P2 items** (highest impact first, one sentence each; if more exist, note `"N more details are recorded."`) and close with one question asking which to fix or leave.
