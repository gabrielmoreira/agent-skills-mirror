# OpenGame Repository Performance Profile

This profile maps `web-perf-review` to the OpenGame repository layout and validation boundaries. Always follow the root [AGENTS.md](../../../../AGENTS.md) alongside this profile.

## 1. Build and Local Measurement Entry Points

- **Production Studio build:** `npm run build:studio` (outputs to `studio/build/`).
- **Local static measurement (fast, deterministic):** Serve `studio/build` directly via `measure-runtime.mjs --serve-dir studio/build --spa-fallback --stub-api`.
  - Use `--stub-api` for reproducible client-only Before/After comparisons (Studio shell, Explore hero, campaign modals, layout/motion/rAF). Clearly label the result `L2 (local production build, stubbed API)`.
- **Full local server measurement (when API/game-feed/template routes are in scope):** Build first, then launch the isolated local server (`node --experimental-strip-types server.ts` with an isolated data dir and port) and pass `--url http://127.0.0.1:<port>/` to `measure-runtime.mjs`.

## 2. High-Value Surfaces to Check When Touched

| Surface | Key trigger / route | What to inspect |
|---|---|---|
| **Studio entry shell** | `/` (`studio/src/main.tsx`, `ExploreStudios.tsx`) | Initial `index.html` script/modulepreload gzip, static decoupling from heavy catalogs (`modelHubs.ts`, `curatedCases.ts`, `gemini4Videos.ts`, `@hyperframes/parsers`, `SettingsCenter`) |
| **Explore Hero & Featured Spotlight** | `/` or `/explore` | Hero artwork count/format/priority, `RecalcStyle`/`Layout` time during animated/3D surfaces, zero idle `rAF/s` when paused, offscreen, tab hidden, or covered by a modal |
| **Feature / Promotional Modals** | Click trigger or preview query (`--trigger-url-query <param>=1`) | Zero Portal mount and zero media fetch when suppressed; `open -> ready` latency with local WebP poster before MP4; compositor-only CTA animation; video/rAF release on close |
| **Game Feed / Hosted Game Previews** | Game Studio / Surprise Me feed | Bounded warm iframe pool, foreground load priority over prewarming, cover-first poster transitions, zero background playback when offscreen |
| **Static Assets & Packaging** | `studio/src/**`, `templates/**`, `scripts/distribution.ts` | No multi-MB promo videos or unreferenced assets leaking into offline/npm packages (`npm run storage:check`) |

## 3. Existing Repository Gates and Guards

Reuse these instead of inventing duplicate checks:

- **Static import boundary guard:** `studio/src/shellBoundary.test.ts` — extend this when decoupling heavy modules from `main.tsx` or `ExploreStudios.tsx`.
- **Storage & asset guard:** `npm run storage:check` — prevents oversized/disallowed repository media regressions.
- **Design system & UI guard:** `npm run design:check` — enforces opaque surfaces (no `backdrop-filter`), shared controls, and tokens.
- **Core validation gates for Studio/runtime edits:**
  - `npm run check`
  - `npm run typecheck:studio`
  - `npm run build:studio`
  - `npx vitest run --config studio/vitest.config.ts <affected tests>`
- **Language rule:** All code comments, test descriptions, commit messages, PR titles/bodies, and `.agents/skills/` files in OpenGame must be in English.
