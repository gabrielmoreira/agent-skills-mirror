---
name: roblox-luau-lint
description: Use on any Roblox project kept on disk (Rojo, *.project.json) when a script does nothing, errors only on the server or only on clients, after writing, pasting or AI-generating Luau, before publishing, or as a CI check. Lints without opening Studio - scripts that never run because of their folder or file suffix, client-only APIs on the server and server-only APIs on clients (LocalPlayer, RenderStepped, UserInputService, DataStoreService, ServerStorage, FireServer/OnServerEvent mix-ups), while-true loops that never yield, deprecated APIs (wait/spawn/delay, FindPartOnRay, Region3 queries, body movers, Humanoid:LoadAnimation), remotes fired with the player as an argument, InvokeClient from the server, data store calls outside pcall, require(assetId) backdoors and getfenv/loadstring.
license: MIT
compatibility: Python 3.10+, standard library only. Roblox Studio is not required; the code must be on disk (Rojo, or exported from Studio).
metadata:
  author: gamedev-toolkit
  version: "0.1.0"
category: game-development
author: SDF-01
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Roblox Luau lint

Roblox decides where code runs from two things: the script's class and where it sits in the
game tree. Most "my script does nothing" and "works in Studio, breaks in game" bugs are one of
those two being wrong, or client and server code mixed up. [scripts/luau_lint.py](scripts/luau_lint.py)
checks both without opening Studio.

## Run

`${CLAUDE_SKILL_DIR}` is this skill's folder, where its scripts are. Run the commands from the
project folder as shown, without searching for the script. If the variable was not filled
in, use the base directory shown when the skill loaded.

```bash
python "${CLAUDE_SKILL_DIR}/scripts/luau_lint.py" path/to/rojo-project            # human-readable
python "${CLAUDE_SKILL_DIR}/scripts/luau_lint.py" . --json                        # for parsing
python "${CLAUDE_SKILL_DIR}/scripts/luau_lint.py" . --include-packages            # also lint Wally Packages/
```

Exit code `0` = no errors, `1` = errors, `2` = no `.luau`/`.lua` files. The linter reads
`default.project.json` (or another `*.project.json`) to learn where each file ends up, and
Rojo's file names to learn what it becomes: `*.server.luau` is a `Script`, `*.client.luau`
a `LocalScript`, anything else a `ModuleScript` (`init.*` names the folder). A `RunContext`
set in a `.meta.json`, or `"emitLegacyScripts": false`, is respected. Without a project
file it can't check placement, and only checks client/server rules for `.server`/`.client` files.

| Code | Severity | Meaning |
| --- | --- | --- |
| `script-wont-run` | error | A `Script` in ReplicatedStorage, ReplicatedFirst, ServerStorage, StarterGui or StarterPlayerScripts, or a `LocalScript` in ServerScriptService, ServerStorage, ReplicatedStorage or Workspace. It never runs |
| `client-api-on-server` | error | `LocalPlayer` (nil on the server), `RenderStepped`, `BindToRenderStep`, `GetMouse`, `UserInputService`, `ContextActionService`, `FireServer`, `OnClientEvent` in server code |
| `server-api-on-client` | error | `DataStoreService`, `MessagingService`, `MemoryStoreService`, `ServerStorage`, `ServerScriptService`, `OnServerEvent`, `FireClient` in client code |
| `loop-without-yield` | error | `while true do` / `repeat ... until false` with nothing that yields: the script hangs until "Script timeout" |
| `deprecated-api` | warning | Each message names the replacement (`task.wait`, `workspace:Raycast`, `LinearVelocity`, `Animator:LoadAnimation`, `:Connect`, `:Destroy`, ...) |
| `remote-passes-player` | warning | `remote:FireServer(player, ...)`: the server already gets the player first, so every argument shifts |
| `invoke-client` | warning | `InvokeClient` from the server waits on a client that can error, leave or never answer |
| `async-without-pcall` | warning | `GetAsync`/`SetAsync`/`UpdateAsync`/... outside `pcall`: one failed request throws |
| `instance-new-parent` | warning | `Instance.new(class, parent)`: set the properties first and `Parent` last |
| `require-asset-id` | warning | `require(123456)` downloads and runs a published module, a common free-model backdoor |
| `deoptimizes` | warning | `getfenv`/`setfenv`/`loadstring` turn off Luau optimizations; `loadstring` also needs `LoadStringEnabled` |

Comments, strings (including long `[[...]]` and interpolated `` `...` `` strings) are ignored.
Shared ModuleScripts (ReplicatedStorage, Workspace) get no client/server checks, because both
sides may require them.

## Fixing findings

1. **`script-wont-run`**: move the file in the project tree, or change its class. Server logic
   goes in ServerScriptService (`*.server.luau`). Client logic goes in StarterPlayerScripts
   (`*.client.luau`). Shared code goes in ReplicatedStorage as a ModuleScript (`*.luau`) and is
   `require`d from both sides.
2. **Client/server mix-ups**: split the code. The client sends a request with
   `remote:FireServer(args)`, and the server handles it in `remote.OnServerEvent:Connect(function(player, args)`,
   **checking the arguments first**: type, range, cooldown, and whether that player may do it.
   Never trust values a client sends.
3. **Loops**: add `task.wait()` or wait on an event (`RunService.Heartbeat:Wait()`). Prefer
   events over polling loops.
4. **Data stores**: wrap every call and handle failure. Retry with backoff, and don't
   overwrite saved data after a failed load:

   ```lua
   local ok, result = pcall(function()
       return store:GetAsync(key)
   end)
   if not ok then
       warn("load failed:", result) -- keep the player's session from saving over their data
   end
   ```
5. **`InvokeClient`**: replace it with a RemoteEvent the client answers with `FireServer`.
6. **`require(assetId)`**: ask the user where it came from before touching it. Removing it
   can break the game if it's a real dependency. If it's unknown, it's probably a backdoor.

## Code that lives only in Studio

If there's no project on disk but a Roblox Studio MCP server is connected, read the scripts
through it (read-only). Write them to a temporary folder that mirrors the game tree
(`ServerScriptService/...`, with `.server.luau` / `.client.luau` / `.luau` names). Add a
`default.project.json` that maps the services, then run the linter on that folder. Don't edit
scripts in the user's place without asking.

## Limits

- It checks text patterns, not types. A remote or data store reached through a variable with
  an unusual name, or code built at runtime, can slip through.
- The client/server rules describe how the engine behaves (for example, `Players.LocalPlayer`
  is nil on the server). The deprecated list follows Roblox's deprecated-API reference.
  `instance-new-parent` follows Roblox engineering guidance, not the reference pages.
- `RunContext` set only in Studio isn't visible on disk; set it in a `.meta.json`.
