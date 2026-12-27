---
name: retrospective
description: Use when the user wants a retrospective of their recent agent work, and the guardrails that would stop its mistakes from coming back.
disable-model-invocation: true
compatibility: Needs git and python3. Works best with the gh CLI or the tracker's CLI, where pull requests and reviews live. Uses reader subagents when the harness has them, else reads the batches one at a time.
---

# Retrospective

**Goal:** a few guardrails, ready to apply, that stop the mistakes, chores, and long waits of recent work from coming back.

A pattern counts when it shows up in two or more sessions or pull requests, each quoted; a shipped bug counts alone. The kinds: **wins**, **repeats** (the same request typed again), **corrections** (the user stepping in), **misfires** (a skill loaded wrongly, or not at all), **catches** (review comments that found a real bug), **relapses** (the same class of bug fixed again), and **waits** (a slow command, or one that ran out of time or memory).

1. **Scope**: this repository with its worktrees and clones, the last 14 days, unless the user says otherwise. Note its remote.
2. **Collect** into a scratch folder outside the repository, counting what you read and naming what you couldn't:
   - Sessions: `python3 <skill-dir>/scripts/sessions.py --out <scratch>/digests --days <N> --match <repo-folder>` (no `--match` for every project; `--root <dir>` for another history folder). Save the index. Set aside automated ones: many with the same opening message and 1 or 2 turns.
   - Waits: `python3 <skill-dir>/scripts/waits.py --days <N> --match <repo-folder>`, slowest in total first. The times include any wait for the user's approval, so check a command's longest runs in its session before you count it.
   - Pull requests: `python3 <skill-dir>/scripts/prs.py --since <date> --out <scratch>/prs [--author <login>]`.
   - Commits on every branch, fixes and reverts first, with the earlier history of the files they touched.
   - Guardrails in place: AGENTS.md and CLAUDE.md (repo and user), REVIEW.md, memory, lint, hooks, settings, CI, and the source of every skill in the index.
3. **Read** in batches of about 60 KB, one per pull request file. Start one MECHANICAL agent per batch, in one message, with exactly this brief, or follow [references/reading.md](references/reading.md) yourself:

   ```text
   You are a reader for a retrospective. Read and follow <skill-dir>/references/reading.md.
   Your batch: <digest paths, or the pull request and commit files>. Repository remote: <remote>. Window: <start>..<end>. Skill sources: <SKILL.md paths>.
   Reply with your findings in the shape reading.md gives, and nothing else.
   ```

4. **Merge** the findings that describe one pattern, and drop those that don't count. Confirm each catch against a later fix, and each relapse against the history. Name the guardrail that already covers each, and those no session touched.
5. **Propose** the exact change for each: file, line, config, or JSON. When the fact belongs in code or docs, fix it there. Otherwise take the strongest that can catch it: lint rule or type check, test, hook or CI check, settings, REVIEW.md line, skill edit or new skill, instruction line or memory.
   - Edit an existing guardrail rather than adding one, and move it up that list when the pattern came back despite it.
   - A command typed by hand across sessions is an allowlist entry. A pattern in several repos goes in the user-level file. A new skill copies runs that drew no pushback.
   - A wait gets the change that removes or shortens it, with today's time: running only the affected tests, a cache, a faster tool, fewer agents at once.
   - A misfire, or a correction caused by a skill, a tool, or an instruction file, also gets an eval case beside its fix: the prompt and starting files that reproduce it, and what a good run does, in the format of the project's evals when it has them.
   - Rank by how often times how costly, and keep about ten.
6. **Report**, with secrets and emails redacted. Apply only what the user picks, afterwards. Run a picked eval case before its fix, to see it fail as it did in the session, and after.

**Reply:**

- **Retrospective**: window, scope, what was read, what couldn't be.
- **What went well**, with evidence.
- **Findings** by kind: the pattern, its count, and each occurrence with its source and a short quote.
- **Proposals**, ranked: the change, where it goes, why there, and the findings it covers. Then "Also seen", one line each.
- Which of these should I apply?
