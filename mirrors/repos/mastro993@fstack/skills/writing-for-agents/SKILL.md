---
name: writing-for-agents
description: Use when writing, editing, or reviewing a SKILL.md, a skill's reference files, AGENTS.md, or CLAUDE.md.
metadata:
  credits: "Adapted from Matt Pocock's writing-for-agents skill: https://github.com/mattpocock/skills/blob/main/skills/productivity/writing-for-agents/SKILL.md"
---

# Writing for agents

The reader is another capable agent. It knows the craft, it doesn't know this project, and it takes every line you write as something the project decided. The author supplies what the reader can't know; the reader supplies the rest.

When the text is a skill or its reference files, first read [references/skills.md](references/skills.md) for the description, the frontmatter, and when to split. When it is AGENTS.md or CLAUDE.md, first read [references/agents-md.md](references/agents-md.md) for what earns a line there and which of the two files gets loaded.

## What goes in

Two tests decide what stays:

- **Source test**: every rule comes from the user, the repo, or a failure someone observed. A rule you would add from general knowledge is either one the reader already knows, so drop it, or a decision that belongs to the user, so put it in your reply as a suggestion. A reason, threshold, or stopping point nobody gave you is a missing fact: name it in the reply instead of making one up.
  - What you confirm in the repo is sourced even when nobody mentioned it. A trap that would lead the reader to break one of the rules goes in the text, beside that rule: the reader never sees your reply.
  - Given: "Imports over 10,000 rows time out, so split them." Sourced: "Split imports over 10,000 rows, because larger ones time out." Invented: "Prefer splitting by date over splitting by ID, and get approval above 100,000 rows."
- **Strategy test**: if deleting a sentence changes neither what is allowed nor how success is measured, delete it.
  - Fails: "Rejected rows usually come from bad dates or missing IDs, so check those first." Passes: "An import is done when `import --check` reports 0 rejected rows."

The strategy test is for advice; context is never padding. Who the result is for, facts about the environment, constraints, the quality bar, and the reasons behind them stay, however long they run. A cut made for length alone takes the words the reader had no other way to get.

## Where it belongs

- A fact every session needs: AGENTS.md or CLAUDE.md.
- A procedure, or something only some tasks need: a skill.
- Detail only some runs of a skill need: a reference file.
- What a tool could enforce: the tool. Offer the setup in your reply, and keep the rule in the text until it exists.
- What a linter, hook, or CI already enforces, or the repo already shows: nowhere.

## Goal, proof, bound

State the outcome, the check that proves it (a command, a score, an observation), and when to stop: how many times to run an expensive check, and what to do when the goal can't be reached. Leave the route open, since the reader plans it better with the work in front of it.

- Route: "Profile the import, look for slow queries, add indexes, then batch the writes."
- Goal, proof, bound: "Get the import of `sample.csv` under 60 seconds with `import --check` still clean. The full import takes 40 minutes, so run it once, at the end. If 60 seconds is out of reach, report the best time and what limits it."

When the user names a cost but no limit, the cost is your source: "it takes 40 minutes" is enough to write "run it once, at the end".

Number the steps only where their order matters or a step is fragile or irreversible, and give the exact command there.

## Rules

- **A rule carries its reason and its reach**: where it applies and why, so the reader can tell where it doesn't. "Always use the auth helper" → "Use the auth helper in API routes, because it refreshes expired tokens." Say it once, at normal volume. When two rules can meet, say which wins, or the reader settles on the more cautious one.
- **Gates name actions.** List the specific actions that wait for a person, each with its reason. "Ask if unsure" stops the reader on trifles → "Wait for the user before `import --replace`, because it deletes the existing rows." Add "everything else goes ahead" only when the user said so: it grants a permission, so it needs a source like any other rule.
- **A rule that must never break needs more than text**: a deny rule, a hook, a guard in the script, or CI. This is the one enforced rule that also keeps a plain sentence in the text.
- **One home per meaning.** Before adding a rule, find what the text already says on the topic and change that. An edit to one rule leaves the others alone. The environment (`package.json`, config, `--help`) is a home too, and a copy of it is a cache that goes stale, so copy only what is expensive to look up, or what the reader must check before something irreversible: "`import --replace` runs only against `catalog-dev`" beats "only against the host in `.env.example`".
- **Standing rules only.** State the rule as it holds now. Incidents, ticket numbers, one-time permissions, one session's stumbles, and dates that only tell the rule's history or background stay out; the reason behind them stays in. "After the March outage (OPS-212) we agreed to keep retries off, since they had flooded the queue" → "Keep retries off, because they flood the queue." An end date that decides when the rule stops applying is part of its reach and stays until it has passed: "Until 30 June, import prices from both feeds." When the text doesn't show whether the rule outlives a date, keep the date and ask the user in your reply. Compare any end date with today's and cut what has expired. When you distill a session, keep a line only if it would have helped most runs, not just that one.

## Wording that steers

- A **context pointer** is a line that names material outside the text, such as a link to a reference file. Its wording decides whether the reader opens the target, so say when to open it and what for, and leave the answer there. "See references/errors.md" → "When an import is rejected, read references/errors.md for what each code means."
- A **leading word** is a word the model already knows that does the work of a sentence: "a *tight* loop" for "a loop that is fast, repeatable, and cheap to run". Repeat the same word wherever the idea returns; a synonym reads as a second idea, and a coined word costs you a definition.

## What the reader already does

This table describes how current frontier models behave. It is the only part of the skill tuned to a model generation, so when a new one arrives, retest and edit this section alone.

| The reader, by default | Leave out | Write, when it matters |
| --- | --- | --- |
| Checks its own work, often more than needed | "Double-check", "verify again", a reviewer for the reviewer | Which check, and how many times: "Run the tests for what you changed; run the full suite once at the end." |
| Sets its thinking depth from the effort setting | "Think hard", "be thorough", "step by step" | Nothing: raise the effort |
| Applies emphasis everywhere, even where it doesn't fit | Capitals, "if in doubt, use X" | The plain rule with its reach |
| Treats notes and other agents' warnings as rules, and pauses over minor side effects | "Do everything the reviewer says", "ask when unsure" | That findings are claims to check, and the named actions that need a person |
| Writes concisely, sometimes too tersely | Telegraphic style rules: "sacrifice grammar", "five words per bullet" | Who reads the result and what they need from it; ask for full detail when it is the only record |
| Can read more than a research task needs | "Read everything about X" | The sources, and what is enough |
| May start using tools before saying its plan | Nothing | For long work, a one-line plan first and an update at each major part |
| Can decline a request to reproduce its reasoning in the reply | "Write out your thinking" | The evidence, or a short explanation of the result |

Effort levels and these defaults don't carry across models, and text for a smaller or different one may need more spelled out, so test it on the model that will run it.

## Before handing over

Make one cut pass with the source and strategy tests over what you wrote or changed. Then reply with what you cut, each rule whose meaning changed or loosened, the suggestions you kept out of the file, and the facts you found missing.

When the text will run often, the useful test is one real task with it and one without, reading what the agent did in each.
