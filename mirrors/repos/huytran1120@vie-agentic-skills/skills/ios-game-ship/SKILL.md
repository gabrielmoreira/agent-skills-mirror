---
name: ios-game-ship
description: >-
  Ship games on Apple platforms: iOS/iPadOS Capacitor or native, Unity/Godot
  iOS export, Game Center, safe areas, App Store requirements. Use when
  targeting iPhone, iPad, or Apple Arcade-style constraints.
category: game-development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# iOS game ship

## When to use

- Web game → iOS (Capacitor) or native Swift UI shell
- Unity/Godot/Unreal iOS/tvOS builds
- Notch, Dynamic Island, home indicator, App Store review

## Checklist

1. **Safe area** — pad HUD for notch / island / home indicator; test landscape.
2. **Lifecycle** — pause on resign active; save on background; resume audio carefully.
3. **Touch + pencil** — no hover-only; large hit targets; optional controller (GCController).
4. **Performance** — Metal path; 60/120 ProMotion aware; memory warnings handled.
5. **Audio** — AVAudioSession category; silence switch / mix with others policy.
6. **Store** — privacy nutrition labels, export compliance, IAP if used, screenshots per device class.
7. **ATS** — HTTPS only unless justified exceptions.

## Web → iOS

- Capacitor + WKWebView; test swipe-back vs in-game gestures.
- Cold start under App Store expectations; splash until first interactive frame.
- Prefer packed local assets for offline play.

## Native engines

- Unity: ARM64, bitcode N/A on modern Xcode; strip unused; test TestFlight.
- Godot: matching export templates; minimal Info.plist permissions.
- Sign with correct team + capabilities (Game Center, Push only if needed).

## Do not

- Trap the user with no pause on incoming calls / Control Center.
- Ignore low-memory warnings.
- Submit with placeholder privacy text.
