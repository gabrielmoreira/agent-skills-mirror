---
name: setup-chef
description: Choose the model and effort each fstack subagent role runs on, save them to ~/.fstack/models.toml for this app, and offer to create the project's verification skill.
disable-model-invocation: true
compatibility: Works best with a question tool (AskUserQuestion or the harness's equivalent). Reads the models on offer from the harness's subagent tool and its cross-provider tool, such as T3 Code's orchestrator_capabilities.
---

# Setup chef

**Goal:** each chef role mapped to the best model this app can start, at an effort the user's budget sets, saved in `~/.fstack/models.toml`.

`<app>` is `t3-code` when the tools include `orchestrator_capabilities`, else the app named in the system prompt, lowercase with hyphens (`claude-code`, `codex`, `opencode`). The roles are in the table of [chef](../chef/SKILL.md). A model's family is its vendor, even through a router.

1. List the models this app can start as subagents, with their effort levels, family, and what they are best at: the subagent tool's options, Codex's `spawn_agent`, OpenCode's `models` tool or `opencode api model.list` (`provider/model#variant`), and each signed-in provider of the cross-provider tool. When there is no list, ask the user.
2. Read the `[<app>]` table when the file exists.
3. Ask for the budget, naming the one the current table comes closest to:

   | Budget | MECHANICAL | BUILD, PROSE | REVIEW, DEEP, PANEL |
   | --- | --- | --- | --- |
   | Low | `low` | `low` | `medium` |
   | Balanced | `low` | `medium` | `high` |
   | High | `medium` | `high` | `xhigh` |

4. Propose a table of Role, Model, Effort, and Why, with the file and table it goes to. Take the model best at the role's work and the nearest effort it offers.
   - REVIEW: the best reviewer from a family other than BUILD's, when one is reachable.
   - PANEL: three seats good at DEEP's work, one per family first. With one family, say the judging won't be cross-family.
   - A role can stay unmapped, on the session's model.

   Change it until the user confirms.
5. Write it, one key per role, replacing only the `[<app>]` table:

   ```toml
   [claude-code]
   BUILD = "claude-sonnet-5-5:medium"
   REVIEW = "northwind/coder-4:high"
   PANEL = ["claude-opus-5-5:high", "northwind/coder-4:high"]
   ```

   When the file doesn't parse, stop and ask before rewriting it. Read it back: it parses, with one `[<app>]` table and only chef's roles.
6. Inside a project with no verification skill (`.agents/skills/verify-*/`, or one with launch and drive sections and a feature map), offer to create one with [**verification-skill**](../verification-skill/SKILL.md).

**Reply:** the file path and the table; the unmapped roles; that chef reads it in new sessions, and skills called without chef use the session's model; and what happened with the verification skill.
