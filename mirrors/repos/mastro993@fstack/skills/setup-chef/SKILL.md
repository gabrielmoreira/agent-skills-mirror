---
name: setup-chef
description: Choose which models fstack's subagent roles run on, within a budget, and save them to AGENTS.md or CLAUDE.md.
disable-model-invocation: true
compatibility: Works best with a question tool (AskUserQuestion or the harness's equivalent). Reads the models on offer from the harness's subagent tool and its cross-provider tool, such as T3 Code's orchestrator_capabilities.
---

# Setup chef

Map each [role](../chef/roles.md) to a model this harness can start, in a budget the user picks, and save the mapping as the fstack roles block in the user's AGENTS.md or CLAUDE.md. roles.md defines the roles, the block, and model families.

## Steps

1. **Inventory** the models this harness can start as subagents:
   - its own subagent tool's model and effort options, as Claude Code's Agent tool lists them;
   - each provider its cross-provider tool reaches, such as T3 Code's `orchestrator_capabilities`, leaving out providers that aren't signed in or are turned off;
   - Codex's `spawn_agent` model options.

   When the harness lists none, ask the user which models they can use and from which provider. Put each model in a **tier**, small and fast, mid, or top, from what you know about it, asking the user about any you can't place, and note its family. Done when you hold every reachable model with its provider, effort levels, tier, and family.

2. **Read the current state:**
   - the fstack roles block in the user-level file this harness loads for every project (`~/.claude/CLAUDE.md` in Claude Code, `~/.codex/AGENTS.md` in Codex), and in the project's AGENTS.md and CLAUDE.md;
   - where `CLAUDE_CODE_EFFORT_LEVEL` is set: the shell environment, the `env` block of `~/.claude/settings.json`, and the project's `.claude/settings.json` and `.claude/settings.local.json`.

   Done when every file and setting above is checked.

3. **Ask the budget** in one question, through the question tool, else in chat:
   - **Low budget:** cheap, small models for every role.
   - **Balanced:** small, fast models for MECHANICAL, mid-tier for BUILD and PROSE, top models for REVIEW and DEEP.
   - **High budget:** mid-tier or better for MECHANICAL, top models for every other role, and higher effort for REVIEW and DEEP.

   When a block exists, name the budget it comes closest to. Done when the user picks one.

4. **Propose** a model and effort for each role from the budget and the inventory:
   - Effort at `xhigh` or below.
   - REVIEW from another family than BUILD's when one is reachable: skills don't ask for that, so this mapping is where cross-family review comes from.
   - PANEL: three seats on the tier the budget gives DEEP, leaving room for one dropout. Take one per reachable family first and the rest from the family with the strongest model at that tier. With one family reachable, say the round table's judging won't be cross-family.
   - A role can stay unmapped to run on the session's own model; say which and why.

   Show a table of Role, Model, Effort, and Why, and name the file: the user-level file from step 2, or the project's file when the user picks it, saying that everyone who clones the repo shares it. The project's file is its AGENTS.md, or its CLAUDE.md when there is no AGENTS.md or this harness skips it: Claude Code skips an AGENTS.md beside a CLAUDE.md that doesn't import it.

   Ask whether to change a role's model or effort, the budget, or the file, and show the table again after each change. Done when the user confirms the table and the file.

5. **Write** the block once the user confirms, in the [format roles.md gives](../chef/roles.md#roles-block), with its `## fstack roles` heading inside the markers. Replace the block between `<!-- fstack roles -->` and `<!-- /fstack roles -->` in place, or else append it at the end of the file after a blank line, creating the file when missing; every other line stays as it was. Read the file back. Done when it holds exactly one block, and every line between the heading and the closing marker is `- ROLE: [provider/]model[:effort]` with a role name from roles.md, or for PANEL a comma-separated list of them.

6. **Reply** with:
   - the file path and the final table;
   - the unmapped roles, which run on the session's model;
   - that the block applies to new sessions;
   - that each harness reads its own user-level file, as Claude Code and Codex do, so running setup-chef there writes that harness's block;
   - when `CLAUDE_CODE_EFFORT_LEVEL` is set, where, and that it overrides every role's effort in Claude Code until the user removes it.
