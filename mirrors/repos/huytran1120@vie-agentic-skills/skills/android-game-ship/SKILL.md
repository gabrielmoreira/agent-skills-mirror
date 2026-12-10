---
name: android-game-ship
description: >-
  Ship games on Android: Capacitor/Cordova wrappers, native Kotlin/Java
  activity, Unity/Godot Android export, touch input, lifecycle, Play Store
  packaging. Use when targeting Android phones/tablets or Google Play.
category: game-development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Android game ship

## When to use

- Web game → Android wrapper (Capacitor/TWA)
- Unity/Godot/Unreal Android build
- Touch controls, back button, pause on background

## Checklist

1. **Lifecycle** — pause sim + audio on `onPause` / visibility hidden; resume safely.
2. **Back** — map Android back to UI stack pop, then quit confirm (never silent exit mid-run).
3. **Insets** — respect display cutout and gesture nav; pad HUD.
4. **Performance** — target 30/60 stably; thermal throttling; avoid GC spikes on webviews.
5. **Audio** — duck on phone call / focus loss; resume policy explicit.
6. **Store** — package name, versionCode, 16 KB page size / target SDK current, privacy labels, content rating.
7. **Input** — multi-touch; no hover-only UX; virtual sticks with deadzones.

## Web → Android

- Prefer Capacitor with fullscreen immersive WebView.
- Test hardware back, app switcher kill, and cold start deep links.
- Bundle assets offline; do not assume desktop bandwidth.

## Native engines

- Unity: IL2CPP ARM64; remove unused modules; test on mid-tier devices.
- Godot: export templates match engine version; permissions minimal.
- Unreal: shipping config, remove unused plugins, validate OBB/PAD if needed.

## Do not

- Request unrelated permissions.
- Block the main thread with large asset decode on first frame.
- Use hover tooltips as the only affordance.
