> See [source and execution notes](../PROVENANCE.md).

# Playable Ads — Cohesive OpenMotion Recipe

**Scope:** Apply **only** when the user explicitly requests a **30–60 s buy-side playable ad creative** (instant-play interactive ad slice with no save storage and an App Store CTA) — **never** triggered solely by neutral UI composer metadata (`Format: playable ad. UI composer metadata (non-binding)`) or for full commercial/ad-monetized mini-games with persistent saves or in-game rewarded-ad slots. Self-contained: do **not** bulk-read other reference sections unless explicitly needed. **Format overrides:** when active, this recipe's *no title screen / first-frame play* and *deterministic `logic.js` + `simulate`* rules override the general `#start` and real-time `logic.js` defaults in `start`.

A playable ad is a 30–60 s portrait interactive slice built around three goals: **first touch already plays**, **early win → near-fail tension → twist finale**, and **clear CTA end card**.

## 1. Non-Negotiable Playable-Ad Rules

1. **Single-player portrait (`390×844` / `720×1280`) & responsive cover framing:** Scale to any container via `u = min(containerW / 390, containerH / 844)` (letterbox with scene color, never black bars; `overflow: hidden`, zero horizontal overflow at `390×844`). Keep both top `56×56 px` corners empty for ad-network close buttons (`#mute` sits inset ≥ 64 px or in the bottom dock). `openmotion_game_capture_cover` and `openmotion_game_playtest` capture portrait games natively at **`720×1280` (9:16)** matching `orientation: "portrait"`; still let `#game` / `<canvas>` fill any wider desktop preview viewport with a themed full-bleed backdrop behind the centered 9:16 playfield (never put `aspect-ratio` or narrow `max-width` on `<canvas>`, and never point `update_meta.cover` to `assets/playtests/...`).
2. **Standard local OpenMotion runtime (zero third-party CDNs):** Keep modular `index.html`, `logic.js`, `client.js`, `style.css` so `validate`, `simulate`, `playtest`, `web_publish`, and `exportZip` work cleanly. Embed generated media via whole literal `/motion-api/assets/<assetId>/versions/<versionId>/media` URLs (pass straight to loaders — never guard with `startsWith('/')`, and load canvas sprites with offscreen `new Image()` rather than hidden DOM `<img>` nodes inside `[hidden]` overlays). Only collapse into a single inlined HTML file without fetches when the user explicitly requests external ad-network packaging (Section 6).
3. **No storage, dialogs, or redirects:** No `localStorage`, `sessionStorage`, cookies, `alert`/`confirm`/`prompt`, `location.href`, or `location.reload()`. Replay is a clean in-memory reset.
4. **No title screen — first frame plays:** Draw the live playfield, player object, goal, and animated tutorial hand (`#hand`) pointing at the exact first-move target with one 2–5 word cue. First touch anywhere starts play (never punishes), hides the hand, and unlocks Web Audio. Re-show the hand after `config.hintDelay` s idle (default 3 s).
5. **Single-master top-slot `config` & localization (`logic.js`):** Keep all channel- and marketer-switchable knobs (`difficulty`, `lang`, `startLevel`, `hintDelay`, `maxSeconds`, `lives`, `levels`, `palette`, `cta`, `store`, `strings` for `en`, `zh-CN`, `es`) in one top-level `export const config` block hydrated via `./kits/PlayableShell.js` (`window.__OM_PLAYABLE_CONFIG__` + URL overrides `?diff=`, `?lang=`, `?cta=`, `?ios=`, `?android=`, `?level=`). Never build a competing custom floating tuning panel — Studio's native tuning drawer binds to top-level `config` directly.
6. **Deterministic `logic.js` (`pilot`, `referenceRoute`, `summarize`):** Expose 6 exports + `pilot`/`referenceRoute`/`summarize` (including per-level `maxDanger` 0–1). In `openmotion_game_simulate`, `reference` wins all levels (L1 `maxDanger <= 0.35`, mid near-fail `0.6–0.9`, twist `0.5–0.9`) and `idle` loses terminally (`over: true`) before `config.maxSeconds`.
7. **Audio & looping BGM (first-touch unlocked, anti-clipping):** Silent before first touch; on first input start both responsive SFX and a looping background music bed (generated track via literal `/motion-api/assets/...` following `start` multimodal onboarding, falling back to `./kits/SafeAudioKit.js` synthesized 8–16 bar Web Audio loop on a dedicated compressor-guarded `musicBus` only when the user explicitly declined generation or requested pure-code output). `#mute` toggles both SFX and BGM; Replay never stacks duplicate BGM loops; pause **both audio AND the game loop / level countdown timer** on container hide, page hide, or blur.
8. **Never-ask defaults & revision freeze:** Never ask upfront for ad network, language, default difficulty, or trailer ending — ship one clean single-master playable immediately and switch channels deterministically at export time. On follow-up edits, preserve working core feel, user art, and CTA wiring while triaging changes as Must-Fix P0, Safe Surgical Polish, or Suggest-Only.
9. **Thin runtime kits:** Reuse `./kits/PlayableShell.js` (top-slot config hydration, MRAID dual-gate, visibility/blur pause, multi-network CTA dispatch), `./kits/SafeAudioKit.js` (anti-clip compressor bus + health probe), and `./kits/OneHandInput.js` (floating thumb joystick / swipe / tap) instead of duplicating boilerplate.

## 2. Level Arc & Visual Polish

- **3–8 short progressive levels (typically 3–5 levels, 30–60 s total):**
  - **L1 (obvious win, 6–12 s):** Teaches core verb immediately; first input scores.
  - **L2/L3 (near-fail pressure):** Same verb, faster/denser; lose resource (≥ 3 units so mistakes are recoverable) visibly dips low.
  - **Final Twist:** Adds one unmistakable new rule/obstacle (not just bigger numbers).
  - Between levels: brief 0.8–1.2 s auto-clear burst (`phase: 'clear'`), no menu buttons.
- **Rich mobile-ad art & visual polish (never look rough or flat):**
  - Default pack (unless brief asks for minimalist/text-only/pure-code styling): generate **1 illustrated multi-layer scene/world backdrop + 1–2 expressive full-body hero/character & focal prop sprites** (transparent/cutout, sharing one vibrant casual mobile-ad art style) + **1 upbeat looping BGM + 1 crisp action/reward SFX** in one parallel burst — **never substitute flat unstyled primitives or disembodied placeholder icons for the hero character**.
  - Render tactile interactive props with unmistakable affordances (layered highlights, drop shadows, animated collectibles/hazards, expressive hero idle/react/celebration poses, celebratory bursts), distinct hues (≥ 60° apart) for player, reward, and hazard, touch targets ≥ 48 px with 1.3× hit padding, tabular-num HUD in top band (`y: 0–96`), playfield (`96–760`), persistent CTA dock (`760–844`).
  - Fix all functional/load defects first; once playable with 0 errors, inspect `contactSheetPath` critically (`intro`, `play`, `win_end`, `fail_end`) and run **at most 1 focused visual polish pass** if art integration, contrast, or framing looks rough before capturing cover.
- **End cards (both win & fail reachable):** Open automatically 0.8–2 s after outcome over dimmed final frame; encouraging fail copy (≤ 16 chars title, 1 concrete tip — never "Game over"); largest primary CTA button (`id="cta-end" data-cta`, 0.6 s tap guard) + secondary **Play again** button (never calls `openStore()`). CTA must fire **only** on explicit player tap (never auto-redirect).

## 3. Store CTA Hook & Container Lifecycle (Copy-Paste Ready)

Never define or stub `window.mraid`, `FbPlayableAd`, `ExitApi`, `openAppStore`, or `install` — detect at tap time:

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

Track `first_input`, `level_start`, `level_clear`, `win`, `loss`, `end_card`, `replay`, `cta_click`, `mute`; call `window.gameEnd?.()` when the end card opens. Skip loop simulation, level timer, and player input (`if (pauseReasons.size > 0) return;`) whenever paused. Expose `{ selfId: 'player-1', players: { 'player-1': { connected: true, x, y, z: 0 } }, phase, result, paused: pauseReasons.size > 0, ad: { events: adEvents.slice(-40), endCard: endShown }, audio }` in `window.__omGame.getState()`.

## 4. Common Genre Archetypes & Acceptance Guards

Pick the closest preset for the brief's verb (use `movementThreshold: 0` in `playtest` for stationary tap/draw puzzles; every preset must satisfy `reference` wins + `idle` loses terminally):

| Genre | Input | Must-Have Mechanics & Acceptance Guard |
|---|---|---|
| **Racing** | Hold to drive, drag to steer | 2–3 rubber-banding rivals, `3rd -> 1st` rank readout, 1 s hazard telegraph, boost pad; releasing hold slows car |
| **Runner (math gates)** | Drag sideways | Every pair has 1 good (`+5`/`×2`) & 1 bad (`-3`/`÷2`) gate, popup on every number change, boss beatable only on good route |
| **Party / Gear race** | Drag into 1 of 3 gates | Preview next zone (`UP NEXT: ice`) before gate row, wrong gear costs visible places, 3–5 zones |
| **Swim / Tube race** | Relative drag steering | Always-passable winding course, boost orbs on ideal line, stun < 1 s, late neck-and-neck duel |
| **Swirl / Tower stack** | Drag cone/base | Fast sway increases lean (slow recovers), height goal line, wobble warning before topple, miss limit ends idle |
| **Crowd battle** | Hold to fire, drag launcher | Separate logical counts from capped drawn units, `×2`/`×3` clone gates, boss HP bar, nothing moves before first touch |
| **Hero defense** | Floating joystick | Auto-fire only in range, pickups visible 2 s ahead, weapon pickup changes fire pattern immediately, idle loses base |
| **Idle tycoon** | Floating joystick | Flying items on every transfer (never silent counter bumps), first upgrade affordable from starting pile, helper doubles rate |
| **Draw / Rescue** | Drag stroke to shield/bridge | Clear physics cause-and-effect, ink budget, guaranteed solvable layout, wrong/idle draw lets hazard reach target |
| **Drop / Match / Merge** | Swipe or tap-tap swap | Payloads drop only when tiles below clear, reactive receiver meter, move budget, solver-verified solvable layouts |
| **Tower climb** | Tap floor target | Readable power numbers on hero & enemies, stronger target tinted + warns, 1 wrong fight costs 1 life (not whole run) |
| **Pull the pin** | Tap pin (`>= 1.3×` hit area) | Capped custom particle physics, 1 clear correct pin order per level, wrong first pin visibly ruins/fails that level, filling goal meter |
| **Jam sort** | Tap vehicle/boat | Solver-verified solvable board, blocked move bonks back, dock shows free slots, dock choke in L2/L3, wrong order fills dock |
| **Eat & grow** | Drag / floating joystick | Clear size tiers/labels, camera pulls back as player grows, off-screen prey respawns, bigger predators telegraph lunge |
| **Card battle** | Drag card onto battlefield | 4 playable cards + next preview, recharging energy bar, glowing deploy zone while dragging, leader HP bars |
| **Shooter / Adventure** | Drag aim + tap/hold, or joystick | Shooter: line HP + hit flash/knockback/boss weak points; Adventure: keys unlock doors, telegraphed traps, slower guardian |

## 5. Single-Pass Verification (Fast & Thorough)

1. `openmotion_game_validate`: enforces zero external URLs, valid ESM, zero cloud-publish portability warnings, and playable-ad static compliance (zero `localStorage`, `sessionStorage`, `document.cookie`, `alert`/`confirm`/`prompt`, `location.href`/`location.reload()`, plus byte-budget estimate against 2 MB / 3 MB / 5 MB caps).
2. `openmotion_game_simulate`: `scripts:"reference"` reaches terminal win across all levels; `scripts:"idle"` reaches terminal loss (`over: true`) before `config.maxSeconds`.
3. **1 consolidated `openmotion_game_playtest`** (pass `movementThreshold: 0` for non-avatar puzzles, plus `containerAudit: true`, `audioAudit: true`, `personaAudit: true`, and optional `query: { diff: "hard", lang: "zh-CN" }` to verify URL overrides) verifying in ONE run: first-frame hand tutorial visible (`label:"intro"`), **real mouse/touch click or drag within 1 s starts play and advances Level 1 cleanly via real input** (`label:"play"`), real-input or logic-backed progression reaches win end card + `#cta-end` click logging `cta_click` (`label:"win_end"`), fail end card + Play again reset without `cta_click` (`label:"fail_end"`), `mobileHorizontalOverflow` passes at `390×844`, MRAID dual-gate & background freeze hold, audio stays silent before gesture and clip-free during play, 4 synthetic personas pass cleanly, and `runSelfTests()` verifies localization (`en`/`zh-CN`/`es` keys complete) and zero console errors.
4. `openmotion_game_capture_cover` (captures a native `720×1280` 9:16 `assets/cover.png` for `orientation: "portrait"` — never point `update_meta.cover` to `assets/playtests/...`), `openmotion_game_update_meta`, `set_status("ready")`, `present_artifact`.
5. **9:16 audio fail-close trailer & store posters (only when requested):** Call `opendesign_studio_action(studio="game", action="trailer", params={ subAction: "start", mode: "playable_fail_close" })` to capture a 9:16 scripted fail-close gameplay clip with in-page Web Audio muxed cleanly; route static store posters/banners to OpenAds instead of hand-coding image sheets inside the game.

## 6. Zero-Rebuild Multi-Channel Packaging (Only If Explicitly Requested)

| Network (`network`) | Format | Cap | CTA | Key Rule |
|---|---|---|---|---|
| `douyin_playable` (巨量引擎 / 穿山甲 CN) | Zip + `config.json` | **3 MB** | `playableSDK.openAppStore()` | Classic script; no `mraid.js` or external CDN |
| `tencent_playable` (腾讯广告 / 优量汇 CN) | Zip (`index.html`) | **3 MB** | `TencentGDT.NATIVE.doClick()` | Pure-ASCII filenames; zero cross-origin `<script>`/`<link>`; no `mraid.js` |
| `applovin` / `unity` / `liftoff` / `mraid` | Single HTML | 5 MB | `mraid.open(url)` | Wait for MRAID ready+viewable; no `window.open` |
| `meta` | Single HTML (≤2 MB) / auto-split Zip (2–5 MB) | 2 / 5 MB | `FbPlayableAd.onCTAClick()` | No `mraid.js`, XHR, or JS redirects |
| `moloco` | Single HTML (data URIs) | 5 MB | `FbPlayableAd.onCTAClick()` | No `mraid.js` or `XMLHttpRequest` |
| `google` | Zip (`index.html`) | 5 MB | `ExitApi.exit()` | `exitapi.js` + `<meta name="ad.orientation" content="portrait">` |
| `tiktok` (TikTok / Pangle Global) | Zip + `config.json` | 5 MB | `openAppStore()` | Orientation in `config.json`; no `mraid.js` |
| `mintegral` | Single HTML | 5 MB | `install()` | Call `gameReady`/`gameEnd`/`gameRetry` |

When the user explicitly requests ad-network packaging (do **not** hand-write bundler scripts or inline bundles during standard Studio authoring):
1. **Use the deterministic backend exporter:** Call `opendesign_studio_action(studio="game", action="export", projectId, params={ format: "playable", network, ios, android, lang, difficulty, ctaText })` (or `GET /api/games/:id/export?format=playable&network=...`). It bundles modular ESM into one classic IIFE `<script>`, inlines local/library assets (or auto-splits Meta 2–5 MB into zip), injects top-slot config overrides and the exact network CTA shim, strips `window.open`, and verifies all target compliance checks automatically.
2. **Report measured package checks:** Share the saved workspace artifact path, exact final byte size against the network cap, and any remaining network-console notices (e.g., Meta lead-in video or TikTok console SDK upload step).
