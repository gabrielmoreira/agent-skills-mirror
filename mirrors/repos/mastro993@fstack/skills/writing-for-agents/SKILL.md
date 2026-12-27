---
name: writing-for-agents
description: Use when writing, editing, or reviewing a SKILL.md, a skill's reference files, AGENTS.md, or CLAUDE.md.
metadata:
  credits: "Adapted from Matt Pocock's writing-for-agents skill: https://github.com/mattpocock/skills/blob/main/skills/productivity/writing-for-agents/SKILL.md"
---

# Writing for agents

**Goal:** text that gives a capable agent what it can't know about this project, and nothing else.

The project's own rules for this kind of file win over these.

1. Before a skill or its references, read [references/skills.md](references/skills.md). Before AGENTS.md or CLAUDE.md, read [references/agents-md.md](references/agents-md.md).
2. Put it where it belongs. Every session needs it: AGENTS.md or CLAUDE.md. Some tasks need it: a skill. Some runs of a skill: a reference file. A tool could enforce it: offer the tool in the reply, and keep the rule until it exists. A linter or CI enforces it, or the repo shows it: nowhere.
3. Write the outcome, the check that proves it, and when to stop: how often to run a costly check, and what to do when the goal can't be reached. Leave the route open. Number steps only where order matters.
4. Cut each line that fails a test:
   - **Source**: it comes from the user, the repo, or a failure someone saw. Anything else goes in the reply as a suggestion, and a missing fact as a question. A trap in the repo that would break a rule goes beside that rule.
   - **Strategy**: deleting it would change what is allowed or how success is measured.

## Rules

- Give a rule its reach, and its reason when the reader needs it to apply the rule: "Use the auth helper in API routes, because it refreshes expired tokens." When two rules can meet, say which wins.
- Name the exact actions that wait for a person, and why. Never "ask if unsure". Say everything else goes ahead only when the user said so.
- What must never break also needs a deny rule, hook, or guard.
- One home per meaning: change the text that already covers it, and leave unrelated rules alone. Don't copy config or `--help`, except what must be checked before something irreversible.
- Standing rules in the present tense: no incidents, tickets, dates, or one session's stumbles. Keep an end date that still applies, and ask what happens after it. Cut an expired one.
- Say when to open a linked file and what for.
- The same word for the same idea.

## Leave out

The reader already checks its work, plans, and writes concisely. So no "double-check", "be thorough", or "think hard"; no reviewer of the reviewer; no capitals for emphasis; no persona; no word caps; no request to write out its thinking. Say which check to run and how many times, that findings are claims to check, and who reads the result.

**Reply:** what you cut, each rule whose meaning changed, the suggestions kept out, and the facts missing.
