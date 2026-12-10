---
name: setup-chef
description: Choose the model and effort fstack starts each kind of subagent with, from the models you can reach, and save them to ~/.fstack/map.json.
disable-model-invocation: true
compatibility: Needs python3 to check the map file parses. Reads the models on offer from the harness's subagent tool and its cross-provider tool, such as T3 Code's orchestrator_capabilities.
---

# Setup chef

Fill `~/.fstack/map.json` with a model and effort for every role in chef's [roles.md](../chef/roles.md), picked from the models this harness can start. Every fstack skill reads this map before starting a subagent, and it is one file shared by every app the user runs.

## Steps

1. **Inventory** every model the harness can start as a subagent: its own subagent tool's model choices (Claude Code's Agent tool lists them in its `model` and `effort` options), plus each provider its cross-provider tool reaches (T3 Code's `orchestrator_capabilities`), skipping providers that aren't signed in or are turned off. When the harness lists none, ask the user which models they can use and from which provider. Done when you hold each reachable model with its provider and its effort levels.

2. **Read** `~/.fstack/map.json`, if it exists. A file that doesn't parse: show the parse error, and say that step 4 replaces it. A `version` missing or below roles.md's defaults version: say the defaults changed since this map was written. Check `CLAUDE_CODE_EFFORT_LEVEL` in the shell environment and in the `env` block of `~/.claude/settings.json`, and of the project's `.claude/settings.json` and `.claude/settings.local.json` when present: when set, it overrides every role's effort in Claude Code. Done when you hold each role's current model and effort, from the map or else roles.md's default, and every place `CLAUDE_CODE_EFFORT_LEVEL` is set.

3. **Propose** a model and effort for every role in roles.md, each effort at `xhigh` or below. Keep the default where it is reachable and fits; otherwise take the best reachable model for the role's tier at the default effort. Take `judge` from a different model family than `build`'s, as roles.md defines family, when one is reachable, since a judge favours its own family. Show one table, then ask the user to confirm or change rows in one round, through the question tool or in chat. Offer `inherit` beside the reachable models: that role runs on whichever model starts it.

   | Role | Proposed | Current | Why |
   | --- | --- | --- | --- |
   | `build` | `claude-sonnet-5-5` medium | default | Reachable, fits the mid-tier coding work |
   | `judge` | `northwind-coder-4` high (northwind) | `claude-sonnet-5-5` high, default | Another family than `build` |

   Done when the user agreed every row.

4. **Write** `~/.fstack/map.json`, creating `~/.fstack` if missing: `version` set to roles.md's defaults version, every role under `roles`, with `provider` set for a model outside the harness's own provider, and every other top-level key the file already had kept as it was. Run `python3 -m json.tool ~/.fstack/map.json`. Done when it parses, carries the current `version`, and lists all eight roles.

5. **Reply** with the map's path, the final table, and each role that falls back to the caller's own model here because its model isn't reachable from this harness. When `CLAUDE_CODE_EFFORT_LEVEL` is set, name where, say it overrides every role's effort, and say that removing it lets the map's efforts apply. Leave removing it to the user.
