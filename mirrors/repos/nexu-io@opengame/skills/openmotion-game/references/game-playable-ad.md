> See [source and execution notes](../PROVENANCE.md).

# Playable Ads — Cohesive OpenMotion Recipe

**Scope:** Apply **only** when the user explicitly requests a **30–60 s buy-side playable ad creative** (instant-play interactive slice, zero save storage, App Store CTA) — **never** from `non-binding` UI composer metadata alone or for commercial/ad-monetized mini-games with saves/rewarded-ad slots. Self-contained: do **not** bulk-read other reference sections. **Format overrides:** when active, *no title screen / first-frame play* and *deterministic `logic.js` + `simulate`* override `start` defaults.

Three goals: **first touch already plays**, **early win → near-fail tension → twist finale**, and **clear CTA end card**.

## 1. Non-Negotiable Rules

1. **Portrait (`390×844` / `720×1280`) & responsive framing:** Scale via `u = min(containerW / 390, containerH / 844)` (scene-colored letterbox, zero black bars, `overflow: hidden`, zero horizontal overflow at `390×844`). Keep both top `56×56 px` corners clear for network close buttons (`#mute` inset ≥ 64 px or bottom dock). Native cover/playtest capture at `720×1280` (9:16); let `<canvas>` fill wider desktop viewports with a themed full-bleed backdrop behind the centered 9:16 playfield (never put `aspect-ratio`/narrow `max-width` on `<canvas>`; never point `update_meta.cover` to `assets/playtests/...`).
2. **Modular local runtime (zero CDNs):** Keep `index.html`, `logic.js`, `client.js`, `style.css` so `validate`/`simulate`/`playtest`/`web_publish`/`export` work cleanly. Embed generated media via whole literal `/motion-api/assets/<assetId>/versions/<versionId>/media` URLs (never guard with `startsWith('/')`; load canvas sprites via offscreen `new Image()`, never hidden DOM `<img>`). Inline into single HTML only via Section 6 backend export when requested.
3. **No storage, dialogs, or redirects:** Zero `localStorage`, `sessionStorage`, cookies, `alert`/`confirm`/`prompt`, `location.href`, or `location.reload()`. Replay is a clean in-memory reset.
4. **No title screen — first frame plays:** Draw live playfield, player, goal, and animated tutorial hand (`#hand`) pointing at the exact first move with a 2–5 word cue. First touch anywhere starts play (never punishes), hides `#hand`, and unlocks audio; re-show `#hand` after `config.hintDelay` s idle (default 3 s).
5. **Single-master top-slot `config` & i18n (`logic.js`):** Put all switchable knobs (`difficulty`, `lang`, `startLevel`, `hintDelay`, `maxSeconds`, `lives`, `levels`, `palette`, `cta`, `store`, `strings` for `en`, `zh-CN`, `es`) in `export const config` hydrated via `./kits/PlayableShell.js` (`window.__OM_PLAYABLE_CONFIG__` + `?diff=`, `?lang=`, `?cta=`, `?ios=`, `?android=`, `?level=`). Never build a custom floating tuning panel.
6. **Deterministic `logic.js`:** Expose 6 exports + `pilot`, `referenceRoute`, `summarize` (with per-level `maxDanger` 0–1). In `openmotion_game_simulate`, `reference` wins all levels (L1 `maxDanger <= 0.35`, mid `0.6–0.9`, twist `0.5–0.9`) and `idle` loses terminally (`over: true`) before `config.maxSeconds`.
7. **Audio & looping BGM (first-touch unlocked, anti-clipping):** Silent before first touch; first input starts responsive SFX and a looping background music bed (generated via literal `/motion-api/assets/...` per `start` onboarding; fall back to `./kits/SafeAudioKit.js` synthesized 8–16 bar Web Audio loop on compressor-guarded `musicBus` only if `paidGenerationPolicy="forbid"`, user declined generation, or pure-code requested). `#mute` toggles both; Replay never stacks loops; pause **both audio AND game loop / countdown timer** on container hide, page hide, or blur.
8. **Dual-track defaults & thin kits:** Never ask upfront for ad network, language, difficulty, or trailer ending — build immediately in `direct` track; only in `creative-align` + `supportsChoiceCard: true` on under-specified 0→1 briefs emit 1 `opendesign-choice-card` per `start` dual-track rules. Reuse `./kits/PlayableShell.js`, `./kits/SafeAudioKit.js`, and `./kits/OneHandInput.js` instead of re-coding boilerplate.

## 2. Level Arc, Art & End Cards

- **3–5 progressive levels (30–60 s total):** L1 (6–12 s obvious win, first input scores) → L2/L3 (near-fail pressure; ≥ 3 recoverable resource units visibly dip low) → Final Twist (one unmistakable new rule/obstacle). Auto-clear burst `0.8–1.2 s` (`phase: 'clear'`) between levels.
- **Mobile-ad art pack** (unless minimalist/pure-code/`paidGenerationPolicy="forbid"`): 1 illustrated multi-layer backdrop + 1–2 full-body hero/prop cutout sprites (vibrant unified style — never flat primitives for the hero) + 1 upbeat looping BGM + 1 action/reward SFX in one parallel burst (`wait_all`). Distinct hues (≥ 60° apart), touch targets ≥ 48 px with 1.3× hit padding, layout bands: HUD (`0–96`), playfield (`96–760`), CTA dock (`760–844`). Cap visual polish at ≤ 1 pass after 0-error playtest.
- **End cards (both win & fail reachable):** Open `0.8–2 s` after outcome over dimmed final frame; encouraging fail title (≤ 16 chars + 1 tip, never "Game over"); primary CTA (`id="cta-end" data-cta`, 0.6 s tap guard, fires ONLY on explicit tap) + secondary **Play again** (never calls `openStore()`).

## 3. Store CTA Hook & Container Lifecycle (Copy-Paste Ready)

Never stub `window.mraid`, `FbPlayableAd`, `ExitApi`, `openAppStore`, or `install` — detect at tap time:

```js
let lastCta = -1e9;
const adEvents = (window.__adEvents = []);
function track(name, data = {}) { adEvents.push({ name, t: +(performance.now() / 1000).toFixed(2), ...data }); }
function storeUrl() {
  const s = L.config.store, android = /android/i.test(navigator.userAgent || '');
  return (android ? s.android : s.ios) || s.ios || s.android || '';
}
function openStore(source) {
  const now = performance.now(); if (now - lastCta < 300) return; lastCta = now;
  track('cta_click', { source }); sfx('cta');
  const url = storeUrl();
  try {
    if (window.mraid?.open) return window.mraid.open(url);
    if (window.FbPlayableAd?.onCTAClick) return window.FbPlayableAd.onCTAClick();
    if (window.ExitApi?.exit) return window.ExitApi.exit();
    if (typeof window.openAppStore === 'function') return window.openAppStore();
    if (typeof window.install === 'function') return window.install();
  } catch (e) { console.warn('cta', e); }
  try { if (window.parent !== window) window.parent.postMessage({ type: 'openmotion:cta', url }, '*'); } catch {}
  if (url) window.open(url, '_blank', 'noopener'); // strip window.open only when packaging for external ad networks
}
const pauseReasons = new Set();
function setPaused(reason, on) {
  on ? pauseReasons.add(reason) : pauseReasons.delete(reason);
  const paused = pauseReasons.size > 0;
  setAudioPaused(paused); // suspend Web Audio / BGM
  if (!paused) lastFrameTs = performance.now(); // freeze loop & level timer while hidden — never advance wall clock!
}
function whenAdVisible(start) {
  const m = window.mraid;
  if (!m) return start();
  let started = false;
  let mraidReady = m.getState() !== 'loading';
  let mraidViewable = Boolean(m.isViewable?.());
  let viewableChanged = false;
  const syncContainer = () => {
    const active = mraidReady && mraidViewable;
    setPaused('container', !active); // dual-gate: viewableChange(true) before ready must stay paused!
    if (active && !started) { started = true; start(); }
  };
  m.addEventListener('ready', () => {
    mraidReady = true;
    if (!viewableChanged && typeof m.isViewable === 'function') mraidViewable = Boolean(m.isViewable());
    syncContainer();
  });
  m.addEventListener('viewableChange', on => {
    viewableChanged = true;
    mraidViewable = Boolean(on);
    syncContainer();
  });
  syncContainer();
}
if (document.hidden) setPaused('page', true);
document.addEventListener('visibilitychange', () => setPaused('page', document.hidden));
window.addEventListener('blur', () => setPaused('blur', true));
window.addEventListener('focus', () => setPaused('blur', false));
```

Track `first_input`, `level_start`, `level_clear`, `win`, `loss`, `end_card`, `replay`, `cta_click`, `mute`; call `window.gameEnd?.()` when end card opens. Skip loop simulation, level timer, and player input (`if (pauseReasons.size > 0) return;`) whenever paused. Expose `{ selfId: 'player-1', players: { 'player-1': { connected: true, x, y, z: 0 } }, phase, result, paused: pauseReasons.size > 0, ad: { events: adEvents.slice(-40), endCard: endShown }, audio }` in `window.__omGame.getState()`.

## 4. Genre Archetypes (`reference` wins, `idle` loses)

Pass `movementThreshold: 0` in `playtest` for stationary tap/draw puzzles.

| Genre | Input | Key Mechanics & Guard |
|---|---|---|
| **Racing / Party / Swim** | Hold/drag steer | Rubber-band rivals, rank readout or next-zone preview, hazard telegraph, releasing/wrong gear slows |
| **Runner / Crowd battle** | Drag / hold-fire | Good (`+5`/`×2`) vs bad (`-3`/`÷2`) gates, popups, capped drawn units, boss HP bar, frozen pre-touch |
| **Tower stack / Pull pin** | Drag / tap pin (`≥1.3×`) | Sway lean + miss limit OR clear pin order + wrong first pin fails level + goal meter |
| **Hero defense / Eat & grow / Shooter** | Floating joystick / drag | Auto-fire in range or size tiers + camera pullback, telegraphed pickups/bosses, idle loses |
| **Idle tycoon / Card battle** | Joystick / drag card | Flying transfer items + early upgrade OR 4 cards + recharging energy + deploy glow |
| **Draw rescue / Match / Jam sort / Tower climb** | Stroke / swipe / tap | Solver-verified solvable layout, clear cause-effect, ink/move/dock/life limit fails idle |

## 5. Single-Pass Verification

1. `openmotion_game_validate`: zero external URLs, valid ESM, zero storage/dialog/redirect violations, byte-budget check.
2. `openmotion_game_simulate`: `scripts:"reference"` wins all levels; `scripts:"idle"` loses (`over: true`) before `config.maxSeconds`.
3. **1 consolidated `openmotion_game_playtest`** (`containerAudit: true`, `audioAudit: true`, `personaAudit: true`, optional `query: { diff: "hard", lang: "zh-CN" }`): verify `intro` (hand visible), `play` (real input advances L1), `win_end` (`#cta-end` logs `cta_click`), `fail_end` (Play again resets without `cta_click`), zero overflow at `390×844`, MRAID dual-gate, clip-free audio, 4 personas, and `runSelfTests()` i18n check.
4. `openmotion_game_capture_cover` (`720×1280` `assets/cover.png`), `openmotion_game_update_meta`, `set_status("ready")`, `present_artifact`.
5. *Optional trailer (only if asked):* `opendesign_studio_action(studio="game", action="trailer", params={ subAction: "start", mode: "playable_fail_close" })`.

## 6. Multi-Channel Export (Only If Explicitly Requested)

| Network (`network`) | Format / Cap | CTA & Rule |
|---|---|---|
| `douyin_playable` / `tiktok` | Zip + `config.json` (3 / 5 MB) | `playableSDK.openAppStore()` / `openAppStore()`; no `mraid.js` |
| `tencent_playable` | Zip (`index.html`, 3 MB) | `TencentGDT.NATIVE.doClick()`; ASCII filenames, no cross-origin/MRAID |
| `applovin` / `unity` / `liftoff` / `mraid` | Single HTML (5 MB) | `mraid.open(url)`; wait MRAID ready+viewable; no `window.open` |
| `meta` / `moloco` | Single HTML ≤2 MB / Zip 2–5 MB | `FbPlayableAd.onCTAClick()`; no `mraid.js`, XHR, or redirects |
| `google` | Zip (`index.html`, 5 MB) | `ExitApi.exit()` + `exitapi.js` + portrait meta |
| `mintegral` | Single HTML (5 MB) | `install()` + `gameReady`/`gameEnd`/`gameRetry` |

Use deterministic backend export: `opendesign_studio_action(studio="game", action="export", projectId, params={ format: "playable", network, ios, android, lang, difficulty, ctaText })`. Report saved path, exact byte size vs cap, and any network console steps.
