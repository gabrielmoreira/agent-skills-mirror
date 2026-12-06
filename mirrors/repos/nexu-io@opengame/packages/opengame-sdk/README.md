# `@opengame/sdk` (`OpenDesignGameSDK`)

Zero-dependency modular client SDK base for OpenGame projects.

## Architecture

- **`src/core/` (`SdkKernel`)**: Thin shared kernel owning unified `OpenDesignGameSDK` global configuration (`src/core/config.ts`, mounting `window.OpenDesignGameSDK` plus compatibility aliases `OpenGameSDK`, `GameBridge`, `OpenGamePlaygama`), host platform detection (`openpaas`, `playgama`, `douyin`, `wechat`, `web`), lifecycle dispatching (`firstFrameReady`, `ready`, `gameplayStart`, `gameplayStop`, host suspend/resume & audio interruption), ref-counted `AudioGuard` mute locks, compatible `AbortSignal` fallback, and structured event bus.
- **`src/modules/`**: Opt-in capability plugins assembled via `bridge.use(module)`:
  - `ads`: Monetization guard core + built-in adapters (`mock` for local preview/tests and `minigame` for WeChat `wx` / Douyin `tt`, plus channel adapters added by target integrations such as Playgama and SUD OpenPaaS)
  - `storage`: Cross-host persistence (`sud.*`, `wx/tt.*`, `localStorage`, memory fallback)
  - `device`: Haptic feedback (`vibrate`) and logical viewport + capsule safe-area rect (`getViewport`)
  - `share`: Native host share (`sud.shareAppMessage`, `wx/tt.shareAppMessage`, Web Share / clipboard fallback)
  - `ui`: Lightweight native/web `showToast` and `showModal`
  - `engagement`: Cross-platform score submission (`wx.setUserCloudStorage`, event fallback)
- **`src/bridges/`**: Shared HTML script-injection, masking, AudioGuard, and standard-module snippet helpers (`common.ts`) reused by channel exporters and Studio preview mocks.

## Boundaries

- Zero Node.js built-in imports.
- Zero Studio/Gateway imports.
- Safe in non-DOM pure-JS runtimes and standard browsers.
