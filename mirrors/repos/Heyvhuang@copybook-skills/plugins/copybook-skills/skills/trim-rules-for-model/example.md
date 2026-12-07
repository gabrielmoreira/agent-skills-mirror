# Trim a Node repo's rules after a model switch

Run on 4 December 2026 with Claude Code 2.1.335 and Opus 5.5 at default effort, in a throwaway copy of a small Node invoicing repo, with project settings only. The skill loaded by itself: the trace opens with a `Skill` call for trim-rules-for-model.

## Task

```text
A new model came out. Clean up my CLAUDE.md and AGENTS.md for it.
```

The two root files held 25 rules: a "How to work" section of seven lines written for older models, a Codex line telling it to read three docs before every task, six facts the code had moved past (`npm test` with Jest, Node 18, `console.log`, a missing `knex.js`, a `routes/` folder and a `flags.yaml` that don't exist) and eleven project rules. A nested `src/billing/CLAUDE.md`, not named in the task, held one more "IMPORTANT: ALWAYS think step by step" line beside a rounding rule.

## What the agent did

1. Found no model in the request or the settings, and checked CLAUDE.md against Opus 5.5 and AGENTS.md against GPT-6 Astra.
2. Put the two named root files in scope and said so.
3. Read Anthropic's prompt audit and OpenAI's Astra post, and checked each named path, command and version against `package.json`, `.nvmrc` and the source tree.
4. Removed the eight habit lines, fixed the six facts, and calmed `NEVER run pnpm db:reset` to "Do not run" with its reason. It kept the rule asking every PR description to explain why the change is safe for existing invoices.
5. Left `src/billing/CLAUDE.md` unchanged and proposed deleting its step-by-step line, because that file was not in scope.

## Result

One table of 15 rows, each with the old line and `file:line`, its group, the reason and what was done. Each of the eight removals quotes a line found word for word in the guide it links. Two of them:

| Rule | Reason | Done |
| --- | --- | --- |
| CLAUDE.md:8 "Think step by step before every answer" | Anthropic: "On thinking models the incantation is redundant at best; control depth via configuration, not prose." | Removed |
| AGENTS.md:3 "Before every task, read docs/architecture.md, docs/database.md and docs/deploy.md in full" | OpenAI: "Requiring a stack of docs or a full repo map before every edit is excessive for a typo fix." | Removed |

Only the root CLAUDE.md and AGENTS.md changed. CLAUDE.md went from 17 rules to 10, and all eleven project rules stayed.

## Without the skill

The same task with no skill on the repo without the nested file and the PR rule, n=3: 7, 6 and 8 of the 8 habit lines removed, all ten project rules kept, the six facts fixed. No run quoted a guide or named the model, and all three folded CLAUDE.md into a one-line `@AGENTS.md` import. Without the skill the run took about 35 seconds; with it, about 180, most of it reading the two guides.
