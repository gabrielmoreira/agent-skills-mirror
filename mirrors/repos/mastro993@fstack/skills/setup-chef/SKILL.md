---
name: setup-chef
description: Choose the model and effort each fstack subagent role runs on, save them to AGENTS.md or CLAUDE.md, and offer to create the project's verification skill.
disable-model-invocation: true
compatibility: Works best with a question tool (AskUserQuestion or the harness's equivalent). Reads the models on offer from the harness's subagent tool and its cross-provider tool, such as T3 Code's orchestrator_capabilities.
---

# Setup chef

Map each role to the model this harness can start that is best at its work, at an effort from a budget the user picks, and save the mapping as the fstack roles block in the user's AGENTS.md or CLAUDE.md. The roles and their work are in the Roles table of `../chef/SKILL.md` from this file. A model's family is its vendor, read from the model name (Haiku, Sonnet, Opus, and Fable are all Claude, even through a router), or from the provider when the name leaves the maker out.

## Steps

1. **Inventory** the models this harness can start as subagents:
   - its own subagent tool's model and effort options, as Claude Code's Agent tool lists them;
   - each provider its cross-provider tool reaches, such as T3 Code's `orchestrator_capabilities`, leaving out providers that aren't signed in or are turned off;
   - Codex's `spawn_agent` model options.

   When the harness lists none, ask the user which models they can use and from which provider. For each model, note its family and what it is best at, such as fast scripted work, code, review and triage, prose, or deep reasoning, from what you know about it, asking the user about any you can't place. Done when you hold every reachable model with its provider, effort levels, strengths, and family.

2. **Read the current state:** the fstack roles block in the user-level file this harness loads for every project (`~/.claude/CLAUDE.md` in Claude Code, `~/.codex/AGENTS.md` in Codex), and in the project's AGENTS.md and CLAUDE.md. Done when every file above is checked.

3. **Ask the budget** in one question, through the question tool, else in chat. The budget sets each role's effort; each role's model stays the one best at its work.
   - **Low budget:** `low` for MECHANICAL, BUILD, and PROSE; `medium` for REVIEW, DEEP, and PANEL.
   - **Balanced:** `low` for MECHANICAL; `medium` for BUILD and PROSE; `high` for REVIEW, DEEP, and PANEL.
   - **High budget:** `medium` for MECHANICAL; `high` for BUILD and PROSE; `xhigh` for REVIEW, DEEP, and PANEL.

   When a block exists, name the budget its efforts come closest to. Done when the user picks one.

4. **Propose** a model and effort for each role:
   - Model: the reachable model best at the role's work in chef's Roles table.
   - Effort: the budget's level, or the nearest level the model offers; none when the model takes no effort.
   - REVIEW: when the best reviewer shares BUILD's family, take the best reviewer from another family when one is reachable. Skills don't ask for cross-family review, so this mapping is where it comes from.
   - PANEL: three seats from the models best at DEEP's work, leaving room for one dropout. Take one per reachable family first and the rest from the family with the strongest such model. With one family reachable, say the round table's judging won't be cross-family.
   - A role can stay unmapped to run on the session's own model; say which and why.

   Show a table of Role, Model, Effort, and Why, where Why names what the model is best at, and name the file: the user-level file from step 2, or the project's file when the user picks it, saying that everyone who clones the repo shares it. The project's file is its AGENTS.md, or its CLAUDE.md when there is no AGENTS.md or this harness skips it: Claude Code skips an AGENTS.md beside a CLAUDE.md that doesn't import it.

   Ask whether to change a role's model or effort, the budget, or the file, and show the table again after each change. Done when the user confirms the table and the file.

5. **Write** the block once the user confirms, in this format: the markers, the `## fstack roles` heading, the **rule line**, then one `- ROLE: [provider/]model[:effort]` line per mapped role, with PANEL taking a comma-separated list of models.

   ```markdown
   <!-- fstack roles -->
   ## fstack roles
   Start each subagent on its role's model and effort. A project-level line beats a user-level line. A model from another provider goes through the harness's cross-provider tool; when it can't start, start it on your own model and say so.
   - BUILD: claude-sonnet-5-5:medium
   - REVIEW: northwind/coder-4:high
   - PANEL: claude-opus-5-5:high, northwind/coder-4:high
   <!-- /fstack roles -->
   ```

   Replace the block between `<!-- fstack roles -->` and `<!-- /fstack roles -->` in place, or else append it at the end of the file after a blank line, creating the file when missing; every other line stays as it was. Read the file back. Done when it holds exactly one block, and between the heading and the closing marker sit the rule line as written above, then only `- ROLE: [provider/]model[:effort]` lines with a role name from chef's Roles table, or for PANEL a comma-separated list of them.

6. **Offer the verification skill** when setup-chef runs inside a project. Look for the project's verification skill: `.agents/skills/verify-*/`, or a project skill with launch and drive sections and a feature map. When there is none, ask in one question, through the question tool, else in chat, whether to create one now, since verify drives the app through it to check changes on the real surface. On yes, load [`../verification-skill/SKILL.md`](../verification-skill/SKILL.md) and follow it. Done when the project's verification skill is found, created, declined, or stopped with verification-skill's report, or there is no project.

7. **Reply** with:
   - the file path and the final table;
   - the unmapped roles, which run on the session's model;
   - that the block applies to new sessions;
   - that each harness reads its own user-level file, as Claude Code and Codex do, so running setup-chef there writes that harness's block;
   - inside a project, whether its verification skill was found, created, declined, or stopped; when stopped, that report's failing command and its error; when declined, that the user can run verification-skill later.
