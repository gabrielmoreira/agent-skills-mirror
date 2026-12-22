---
name: setup-chef
description: Choose the model and effort each fstack subagent role runs on, save them to ~/.fstack/models.toml for this app, and offer to create the project's verification skill.
disable-model-invocation: true
compatibility: Works best with a question tool (AskUserQuestion or the harness's equivalent). Reads the models on offer from the harness's subagent tool and its cross-provider tool, such as T3 Code's orchestrator_capabilities.
---

# Setup chef

Map each role to the model this harness can start that is best at its work, at an effort from a budget the user picks, and save the mapping in `~/.fstack/models.toml` in the table for the app it runs in, whose name is lowercased with hyphens (`claude-code`, `codex`, `opencode`, `t3-code`): use `t3-code` when the tools include `orchestrator_capabilities`, otherwise the app named in the system prompt. The roles and their work are in the Roles table of `../chef/SKILL.md` from this file. A model's family is its vendor, read from the model name (Haiku, Sonnet, Opus, and Fable are all Claude, even through a router), or from the provider when the name leaves the maker out.

## Steps

1. **Inventory** the models this harness can start as subagents:
   - its own subagent tool's model and effort options, as Claude Code's Agent tool lists them;
   - each provider its cross-provider tool reaches, such as T3 Code's `orchestrator_capabilities`, leaving out providers that aren't signed in or are turned off;
   - Codex's `spawn_agent` model options;
   - OpenCode's `models` tool, or `opencode api model.list` once its server has loaded providers, with each model's `variants[].id` as its effort levels (`opencode models` prints only model IDs); OpenCode's subagent tool takes a model reference as `provider/model#variant`.

   When the harness lists none, ask the user which models they can use and from which provider. For each model, note its family and what it is best at, such as fast scripted work, code, review and triage, prose, or deep reasoning, from what you know about it, asking the user about any you can't place. Done when you hold every reachable model with its provider, effort levels, strengths, and family.

2. **Read the current state:** the `[<app>]` table in `~/.fstack/models.toml` when that file exists. Done when the file is checked.

3. **Ask the budget** in one question, through the question tool, else in chat. The budget sets each role's effort; each role's model stays the one best at its work.
   - **Low budget:** `low` for MECHANICAL, BUILD, and PROSE; `medium` for REVIEW, DEEP, and PANEL.
   - **Balanced:** `low` for MECHANICAL; `medium` for BUILD and PROSE; `high` for REVIEW, DEEP, and PANEL.
   - **High budget:** `medium` for MECHANICAL; `high` for BUILD and PROSE; `xhigh` for REVIEW, DEEP, and PANEL.

   When a table exists, name the budget its efforts come closest to. Done when the user picks one.

4. **Propose** a model and effort for each role:
   - Model: the reachable model best at the role's work in chef's Roles table.
   - Effort: the budget's level, or the nearest level the model offers; none when the model takes no effort.
   - REVIEW: when the best reviewer shares BUILD's family, take the best reviewer from another family when one is reachable. Skills don't ask for cross-family review, so this mapping is where it comes from.
   - PANEL: three seats from the models best at DEEP's work, leaving room for one dropout. Take one per reachable family first and the rest from the family with the strongest such model. With one family reachable, say the round table's judging won't be cross-family.
   - A role can stay unmapped to run on the session's own model; say which and why.

   Show a table of Role, Model, Effort, and Why, where Why names what the model is best at, and name `~/.fstack/models.toml` and its `[<app>]` table as where the mapping is saved.

   Ask whether to change a role's model or effort, or the budget, and show the table again after each change. Done when the user confirms the table.

5. **Write** the table once the user confirms. Each key is a role from chef's Roles table; each value is a model reference in this app's syntax with its effort when the model takes one, and PANEL is an array of strings:

   ```toml
   [claude-code]
   BUILD = "claude-sonnet-5-5:medium"
   REVIEW = "northwind/coder-4:high"
   PANEL = ["claude-opus-5-5:high", "northwind/coder-4:high"]
   ```

   When `~/.fstack/models.toml` exists but does not parse as TOML, stop and report the parse error, asking the user before rewriting the file. Otherwise replace the `[<app>]` table in `~/.fstack/models.toml` in place, preserving every other table and line, or append it, creating `~/.fstack` and the file when missing. Read the file back and check it parses as TOML and holds exactly one `[<app>]` table, with only roles from chef's Roles table, model references in this app's syntax, and PANEL an array of strings. Done when the checks pass.

6. **Offer the verification skill** when setup-chef runs inside a project. Look for the project's verification skill: `.agents/skills/verify-*/`, or a project skill with launch and drive sections and a feature map. When there is none, ask in one question, through the question tool, else in chat, whether to create one now, since verify drives the app through it to check changes on the real surface. On yes, load [`../verification-skill/SKILL.md`](../verification-skill/SKILL.md) and follow it. Done when the project's verification skill is found, created, declined, or stopped with verification-skill's report, or there is no project.

7. **Reply** with:
   - the file path and the final table;
   - the unmapped roles, which run on the session's model;
   - that chef reads the table for its app in new sessions, and skills called without chef run their subagents on the session's model;
   - inside a project, whether its verification skill was found, created, declined, or stopped; when stopped, that report's failing command and its error; when declined, that the user can run verification-skill later.
