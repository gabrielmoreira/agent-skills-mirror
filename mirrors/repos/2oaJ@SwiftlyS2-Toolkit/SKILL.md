---
name: swiftlys2-toolkit
description: 'Plan, implement, audit, and review SwiftlyS2 C#/.NET plugins and C/C++ native extensions. Use when working with Commands, Core Events, Game Events, GameHooks Pre/Post, raw native hooks, Modules, Workers, Services, high-frequency runtime loops, NetMessages, Schema access, entity handling, thread safety, performance, IPlayer lifecycle, Core.Extension, swiftlys2-extension-sdk, sw_extension.h, or C#/C++ shared-pointer bridges.'
---

# swiftlys2-toolkit

Reusable domain guidance and on-demand reference index for **SwiftlyS2 C# / .NET** plugins and **C / C++ native extensions**. Keep workspace-specific rules, private repositories, and custom conventions in the downstream project's `AGENTS.md` rather than writing them into this public skill.

## SwiftlyS2 Domain Invariants

These are non-obvious engine and SDK boundaries that apply across planning, implementation, and code review:

1. **Hook surface selection**
   - Framework lifecycle / tick / general notifications → `Core.Event`
   - Generated Source 2 game events → `Core.GameEvent`
   - Typed controller / entity / item / movement / pawn / weapon hooks → `Core.GameHooks` (`Pre` / `Post`; do not rely on `Handled` / `Stop` in `Post`)
   - Typed API gaps only → `Core.GameData` + `Core.Memory` with an exact delegate
   - Extreme hot paths / native SDK access → C/C++ native extension (`swiftlys2-extension-sdk`)
   - Never introduce deprecated `DynamicHook`, `[HookCallback]`, or legacy `Core.Event.On*Hook` paths in new code.
   - Pair every dynamic subscription (`+=`, dynamic hook `Guid`, raw `RemoveHook`) with explicit owner cleanup on unload / map unload / deactivate.

2. **Main-thread & async boundaries**
   - Treat these as main-thread-sensitive by default: most `IPlayer` message/entity calls, `ICommandContext.Reply`, `IGameEventService.Fire*`, `IEngineService.ExecuteCommand*`, `CEntityInstance.AcceptInput / DispatchSpawn / Despawn`, `CBaseModelEntity.SetModel / SetBodygroupByName`, `CCSPlayerController.Respawn`, `CPlayer_ItemServices.*`, `CPlayer_WeaponServices.*`, and `Core.Extension.*` / `sw_shared` pointer registry operations.
   - Inside async contexts, prefer `*Async` SDK APIs rather than blindly wrapping calls in `NextTick` / `NextWorldUpdate`.
   - Treat menu `Click`, `ValueChanged`, and `Submenu` callbacks as async contexts; prefer `BindingText` for dynamic menu text.

3. **`IPlayer`, bot identity, and entity handles**
   - Close `OnMapLoad` / `OnMapUnload` and `OnClientPutInServer` / `OnClientDisconnected` lifecycles cleanly so no stale per-player or map state survives.
   - `IPlayer` instances can become invalid after disconnect; revalidate or reacquire after any `await`, timer delay, menu callback, or background worker writeback.
   - Bot `SteamID` values are effectively `0`. Never use `SteamID` as a stable lookup key when bots/fakeclients may exist; use `SessionId` + `GetPlayerFromSessionId` for runtime lookup, and reserve `GetPlayerFromSteamId` for confirmed real-player identity flows.
   - Store cross-frame / cross-map entity references as `CHandle<T>` (or 32-bit `sw::EntityHandle` in C++) and validate before dereferencing.

4. **Schema, NetMessages & callback-scoped wrappers**
   - In C#, call the schema field's `.Updated()` method after modifying it (never CSS `SetStateChanged()`); in C++ extensions, cache `Schema().GetOffset(...)` once at load and call `Schema().SetStateChanged(...)` on the game thread.
   - Never let `ref struct` contexts, temporary game event wrappers, or protobuf `msg` / `Accessor` objects escape the synchronous callback, cross `await`, or be captured by closures/schedulers; snapshot plain values inside the callback when needed asynchronously.

5. **64-tick hot-path & performance discipline**
   - Decide whether a high-frequency hook is needed at all before optimizing it (prefer lower-frequency schedulers, state diffs, or coarser movement stages when sufficient).
   - Keep blocking IO, `.Wait()` / `.Result`, JSON serialization/deserialization, unbounded locks, and noisy logging off hooks, runtime loops, and menu hot paths.
   - Only introduce `Span<T>`, `stackalloc`, `ref`, object pools, `AggressiveInlining`, or native C++ offloading when backed by a concrete hotspot, and never let stack-only constructs cross `await` or threads.

6. **Native C/C++ extensions & C#↔C++ bridges**
   - Offload only proven high-frequency / zero-GC / native-SDK hot paths to C/C++ extensions; keep menus, chat, translations, permissions, config, DB/HTTP, and business orchestration in C#.
   - **Never hardcode engine signatures in C++ source.** For plugin-style features with editable `signatures.jsonc` / ConVars, prefer a **thin C# shell + bundled `native/<id>.{dll,so}`** inside one `plugins/<Dir>/` folder (C# resolves `Core.GameData`, owns ConVars, manages `Core.Extension.LoadFromPath`/`UnloadFromPath`, and passes addresses over a versioned C ABI; zero managed calls on hot paths). Reserve standalone `extensions/<id>/` for host-wide infrastructure with gamedata under `gamedata/cs2/<id>/signatures.jsonc`.
   - **Minimalism & `alliedmodders/s2sdk` (`USE_AM_S2SDK=1`)**: Reuse official `alliedmodders/s2sdk` headers and `tier0` exports directly instead of hand-rolling engine layouts, string/parsing helpers, or unnecessary helper files.
   - In `sw::Extension`, copy `sw::Core` by value into `std::optional<sw::Core> core_` declared **before** all RAII hook/listener members (`sw::AddressHook`, `sw::VTableHook`, `sw::EventListener`). `OnUnload()` runs even after a failed `OnLoad()` and must remove shared pointers first, stop worker threads, explicitly unhook `HookAddress`/`HookVTable` (the host auto-purges `SwEvent` listeners only, not memory hooks or allocations), and free owned allocations.
   - Bridge C++ ↔ C# via a versioned `extern "C"` POD function table published through `Shared().SetSharedPointer` / `Core.Extension.GetSharedPointer` (check `HasSharedPointer` first; the registry is non-owning and main-thread-only) and invoke via `delegate* unmanaged[Cdecl]<...>`. Unregister any C# `[UnmanagedCallersOnly]` callbacks before plugin unload.
   - Mark native hooks and C ABI callbacks `noexcept` (never throw across ABI boundaries). Include `s2sdk` via `sysinclude`/`SYSTEM`, keep compiled binaries (`.dll`/`.so`/`.pdb`) out of Git, strip the Linux `lib` prefix, export only `sw_extension_init`, statically link `libstdc++` (`-static-libstdc++ -Wl,--exclude-libs,ALL`), and verify Linux outputs in SteamRT3 CI with `readelf`.

7. **Architecture & verification discipline**
   - Match architecture to complexity: lightweight partial class for small utilities, modular gameplay layout (`Commands + Events + Hooks + Modules + Workers + Models`) for rich per-player runtime systems, DI / service lifecycle (`ServiceCollection` + `Install`/`Uninstall`) for infrastructure/fix plugins, or C++ extension + C# plugin hybrid for extreme hot paths.
   - Do not add backward-compatibility branches, aliases, adapters, or fallback paths unless explicitly requested.
   - Do not treat static reading or a passing build as proof of in-game behavior; state clearly what was verified (build, unit test, live runtime) and what remains unverified.

## On-Demand Reference Navigation

Load only the specific reference or template needed for the current task:

| Need | Reference |
| --- | --- |
| Topic-based API lookup & search keywords | `./references/swiftlys2-kb-index.md` |
| Official docs structure & API surface map | `./references/swiftlys2-official-docs-map.md` |
| Current SDK capability coverage & diffs | `./references/swiftlys2-current-capability-map.md` |
| Native C/C++ extensions & C#↔C++ bridge | `./references/swiftlys2-cpp-extensions.md` |
| Server-side Custom HUD API & patterns | `./references/swiftlys2-custom-hud.md` |
| Hot-path, GC, worker & native interop optimization | `./references/swiftlys2-performance-optimization-playbook.md` |
| Deeper plugin architecture & design guide | `./references/swiftlys2-plugin-playbook.md` |
| Subsystem code templates & checklists | `./assets/README.md` |

## Public Reference Hierarchy

1. Indexed toolkit references above (`references/*`, `assets/*`)
2. Local `sw2-mdwiki` checkout (when present in workspace) or `https://github.com/himenekocn/sw2-mdwiki`
3. Official docs (`https://swiftlys2.net/docs/`), official repo (`https://github.com/swiftly-solution/swiftlys2`), and Extension SDK (`https://github.com/swiftly-solution/swiftlys2-extension-sdk`)
4. **Fallback**: `https://swiftlys2.net/llms-full.txt` (or workspace local snapshot) — when indexed sources are insufficient, use keyword-guided or narrow line-range reads only; never scan the entire file into context.
