---
name: retrospective
description: Use when the user wants a retrospective of their recent agent work, and the guardrails that would stop its mistakes from coming back.
disable-model-invocation: true
compatibility: Needs git and python3. Works best with the gh CLI or the tracker's CLI, where pull requests and reviews live. Uses reader subagents when the harness has them, else reads the batches one at a time.
---

# Retrospective

A retrospective turns the past weeks of sessions, pull requests, and commits into a few **guardrails**: changes that stop a mistake or a chore from coming back. A **pattern** counts once it shows up in two or more different sessions or pull requests, each occurrence cited with a short quote; a shipped bug counts on its own.

Findings come in six **kinds**: **wins** (what went well, worth keeping or codifying), **repeats** (the same request typed again across sessions), **corrections** (the user stepping in), **misfires** (a skill that loaded wrongly, failed to load, or led to a correction), **catches** (review comments that found a real bug), and **relapses** (the same root-cause class of bug fixed more than once).

## Steps

1. **Scope.** The default is the current repository, every worktree and clone of it, over the last 14 days; the user's words can widen it to every project or change the window. Note the repository's real remote (`git remote get-url origin`) and its folder name. Done when the window, the scope, and the remote are fixed.

2. **Collect** every source into files in a scratch folder outside the repository, and record how many of each source you read and which ones you couldn't.
   - **Sessions**: `python3 <skill-dir>/scripts/sessions.py --out <scratch>/digests --days <N> --match <repo-folder>` (no `--match` for every project) writes one digest per session and prints an index; save the index. For an agent whose history lives elsewhere, pass `--root <dir>` or read that history directly. Set aside **automated** sessions, the many that share one opening message and have 1–2 turns: they are eval or benchmark runs, not the user's words.
   - **Pull requests** the user opened in the window: from inside the repository, `python3 <skill-dir>/scripts/prs.py --since <date> --out <scratch>/prs` writes each PR's commits, reviews, comments, and inline review comments into files of about 60 KB and prints the counts. It takes the account `gh` is signed in as; pass `--author <login>` when the user works under another one. The index's `prs` column needs no separate pass: its links are either in these files or stubs from eval runs.
   - **Commits** in the window on every branch, above all fix and revert commits, and the history of the files they touched from before the window. A repository that squash-merges keeps its fix commits inside each PR, where the PR files list them; read the default branch for the rest.
   - **Guardrails** already in place: `AGENTS.md` and `CLAUDE.md` at repo and user level, `REVIEW.md`, the agent's memory files, lint config, hooks and settings, CI workflows, and the source `SKILL.md` of every skill in the index (the repo it is developed in, not an installed copy).

   Done when every source is read or listed as unreadable with its reason.

3. **Read** in batches: whole digests up to about 60 KB per batch, plus one batch per pull request file, the commits going with the first. With subagents, spawn one reader per batch in one message, as the `scout` role in [roles.md](../chef/roles.md), briefed with exactly this:

   ```text
   You are a reader for a retrospective. Read and follow <skill-dir>/references/reading.md.
   Your batch: <digest paths, or the pull request and commit files>. Repository remote: <remote>. Window: <start>..<end>. Skill sources: <SKILL.md paths>.
   Reply with your findings in the shape reading.md gives, and nothing else.
   ```

   Without subagents, read `references/reading.md` and work the batches one at a time, appending each batch's findings to `<scratch>/findings.md`. Done when every batch has its findings.

4. **Merge** findings of one kind that describe one pattern, across batches. Keep each pattern with two or more occurrences in different sessions or PRs, and each shipped bug; drop the rest. Confirm each catch against a later fix commit, and each relapse against the history before the window. For every kept finding, find the guardrail that already covers it, if any. Note the guardrails no session ever touched. Done when each kept finding cites every occurrence and names its covering guardrail or "none".

5. **Propose.** Route each finding: when the fact belongs in code, docs, or a config outside the agent, fix it there; otherwise pick the strongest **rung** that can catch it mechanically. The **ladder**, strongest first: lint rule or type check, test, hook or CI check, settings or permissions, REVIEW.md line, skill edit or new skill, instruction-file line or memory. A pattern that recurs despite a written guardrail moves that guardrail up the ladder; a guardrail no session touched is a pruning candidate. Make each proposal ready to apply:
   - **Lint rule**: the project's linter's built-in rule first, with its exact config; else a custom rule draft.
   - **Hook, CI check, settings**: the exact JSON or workflow step. A shell command the user typed by hand across sessions becomes a permission allowlist entry.
   - **REVIEW.md line**, for a relapse or a catch whose check needs a reviewer's judgment rather than a tool, since every review fstack's code-review skill runs reads REVIEW.md from the base commit: the exact line, phrased as what to check when a named part of the code changes ("When `src/billing/` changes, check that every new charge writes an audit row"), and the occurrences behind it.
   - **Instruction line or memory**: the exact line and its file; a pattern seen in two or more repos goes to the user-level file.
   - **Skill edit**: the source file, the line that caused the misfire, and the before and after text. A correction right after a skill loaded belongs to that skill.
   - **New skill**: a name, a trigger description, and its steps, copied from the runs that went well. A repeat only becomes a skill when its runs drew no pushback; a repeated multi-step sequence can be a script instead.

   An existing guardrail that covers a proposal turns it into an edit of that guardrail. Rank by occurrences times the cost of the failure, keep about ten, and group the rest as "also seen". Done when each proposal names its rung and why, the exact change, where it goes, and the findings it would have prevented.

6. **Report** in the shape below, with secrets, tokens, emails, and keys redacted from every quote. When the report runs long, also save it as a Markdown file in the scratch folder and give its path. End by asking which proposals to apply, and apply only the ones the user picks, as ordinary edits in later turns. Done when the report and the question are the reply.

## Report

**Retrospective**: <window> · <scope> · read <n> sessions (<n> automated set aside), <n> PRs, <n> reviews, <n> commits · couldn't read: <sources and why>

**What went well**: each win, with its evidence.

**Findings**: one section per kind with findings; each finding is a one-line pattern, its occurrence count, and every occurrence as a source (session date and digest file, PR number, or short SHA) with a short quote.

**Proposals**: ranked; each with its rung and why, the exact change, where it goes, and the findings it covers. Then "Also seen", one line each.

Which of these should I apply?
