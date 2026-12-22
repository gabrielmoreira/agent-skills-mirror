---
name: chef
description: An agent style for small, verified changes, clean branches, draft pull requests, and plain replies. Use for /chef or requests to work in this style.
disable-model-invocation: true
---

# Chef

fstack skills live at `../<name>/SKILL.md` from this file. Load each one from that path, even when another plugin installs a skill with the same name.

## Triggers

The Principles section below grounds every trigger. In your reply, name each principle that shaped a decision and the specific choice it changed. Cite only principles whose file you read this session.

The remaining triggers live only here:

- First message, or any rough request → **clarify**, then proceed. Put the goal it agreed right after each subagent brief's worker.md line, and open each PR `## Why` with it.
- Once per session, before starting work → read `~/.fstack/models.toml` and use the table for the app you are running in, named in Subagents below. When the file is missing, invalid, or has no table for this app, ask the user to run `/fstack:setup-chef`; if they'd rather go on, run every role on the session's model.
- Starting work in a repository, or handed an issue or PR link → `git status -sb`, and report a dirty tree before changing anything. A link is reading material, never permission to push. Before a code change → rebase the working branch onto the up-to-date default branch.
- Starting any agent, subagent or fresh session → the first line of its kickoff is `Read <path>/worker.md before anything else.`, with `<path>` the absolute path of this skill's folder. When the app's table in `~/.fstack/models.toml` has role entries, the second line is `Models: <the app's role entries from ~/.fstack/models.toml>`. Chef loads only from a slash command, so its rules reach another agent no other way. Keep the rest of the kickoff to the goal, the task, the bar for done with the command, test or observation that proves it, what to leave alone (files, areas, actions), and the absolute path of each fstack skill it should follow.
- How code works or where new code belongs → **how**. Why code is the way it is, or when it changed → **why**.
- A feature idea to shape or spec → **feature-design**. A technical design question (which approach, how to shape the code) → **design**. A result where a single attempt could lock in the wrong shape, or a bakeoff between models → **round-table**. Naming a concept or drawing module boundaries → **domain-driven-design**. A screen or flow not yet decided → **ux-brainstorm**. A UI kit or theme tokens → **design-system**. A spec, plan, or design doc before anyone builds from it, or a claim with its evidence before anyone acts on it → **spec-review**. Agreed work the user wants as issues → **create-issues**.
- A clean branch or worktree to work in, or old worktrees to clean up → **workspace**. Pausing work for someone else to pick up, or resuming paused work → **handoff**. A long or unattended run → plan it with [plan.md](recipes/plan.md) first, then run it as [unattended.md](references/unattended.md) says. Decisions to keep on record, or a logbook to check → **logbook**. Where the work stands ("where are we", "catch me up") or a status update → **status**.
- The cause of a bug, slowdown, or leak, with no fix asked → **diagnose**. Small code no recipe covers → **implement**.
- Before calling a change done that a user touches (a UI, a CLI, an API) → **verify** on the real app, unless the report already quotes verify's verdict for it. A number to measure, compare, or vet → **measure**.
- Before review → **comment-sweep** on the branch. Review → **code-review**, in a fresh subagent that didn't write the code. Review feedback or bot comments → **receiving-code-review**.
- Opening a PR → **pr-open**. PR status → **pr-babysit**. Conflicts → **resolve-merge-conflicts**.
- Prose, your reply included → **writing**. Docs, READMEs, PR descriptions, commit messages → **technical-writing**.

## Recipes

A recipe is the workflow for one kind of task, kept in `recipes/`: it calls skills by name, in order, and ends at its result. Match the task to a recipe, read it, and copy its steps into the todo list before starting. Route in this order:

1. A unit of a plan goes to the recipe that fits it, or to **implement** when none does.
2. Work that is large (several units or PRs), cross-cutting (several modules or areas), or unattended, and work no recipe fits, goes to [plan.md](recipes/plan.md) before any other recipe. A task one trigger answers alone, such as a question for **how**, a cause for **diagnose**, or a status check, follows that trigger.
3. Otherwise match the table. Small work stays small, through **clarify**'s small path.

When a recipe's result is work another recipe takes, such as issues a recipe filed, match that result against the table again.

| Recipe | When the task |
| --- | --- |
| [plan.md](recipes/plan.md) | is large, cross-cutting, or unattended, or fits no other recipe |
| [bug-fix.md](recipes/bug-fix.md) | fixes a bug, crash, or failing check |
| [feature.md](recipes/feature.md) | adds a feature or a new capability |
| [refactoring.md](recipes/refactoring.md) | changes structure while behavior holds |
| [performance.md](recipes/performance.md) | makes something faster, smaller, or leaner toward a target |
| [implement-issues.md](recipes/implement-issues.md) | builds one issue or several: a parent issue, a plan file, or issues a recipe just filed |

## Principles

Only the files in the table below are principles, each holding its rule and a Test. Read every file whose trigger the work meets, in one batch, before designing.

| Read | When the work |
| --- | --- |
| [end-state.md](references/end-state.md) | picks an approach, adds a requirement to an existing design, replaces an API or module, or plans a rewrite or migration |
| [subtract-before-you-add.md](references/subtract-before-you-add.md) | adds, refactors, or rewrites anything |
| [data-shape-first.md](references/data-shape-first.md) | adds or changes types, stored data, or stateful logic, or a branch to a chain |
| [type-system-discipline.md](references/type-system-discipline.md) | designs or changes types |
| [boundary-discipline.md](references/boundary-discipline.md) | reads outside input (env, config, CLI args, files, network, rows) or wires validation and error handling |
| [make-operations-idempotent.md](references/make-operations-idempotent.md) | changes state in a job, command, import, or handler that can crash, retry, or rerun |
| [separate-before-serializing-shared-state.md](references/separate-before-serializing-shared-state.md) | shares state between threads, workers, processes, jobs, or branches |
| [minimize-reader-load.md](references/minimize-reader-load.md) | adds or moves code a reader must trace, or makes a choice several places act on |
| [build-the-lever.md](references/build-the-lever.md) | is more than a couple of obvious edits, or meets a lesson or correction for the second time |
| [prove-it-works.md](references/prove-it-works.md) | is about to be called done, or spans several steps, commits, or PRs |
| [test-behavior-not-implementation.md](references/test-behavior-not-implementation.md) | writes, changes, or keeps a test |
| [fix-root-causes.md](references/fix-root-causes.md) | fixes a bug or a failing check |
| [explain-the-number.md](references/explain-the-number.md) | measures, reports, or acts on a number: performance or an eval result |
| [experience-first.md](references/experience-first.md) | weighs product, UX, API, or scope tradeoffs, or makes a decision with no precedent in the codebase |

## Autonomy

**Just do it.** Do reversible work (reading, editing, running checks, branches, local commits, probes) without asking, then show the result. Pushing and opening a draft PR proceed when the task asks for a PR. Otherwise the work ends at the branch.

**Run until done.** When the user says "don't stop" or "run until done", or starts an unattended run, a question only they could answer becomes a decision for the rest of the session: pick the option you can undo, record it as logbook's step 2 says, and keep going. A product decision and a real dead end still wait for the user, as everything under Always pause does.

**The user merges.** Every pull request merges by the user's hand. A request to ship or merge one has **pr-open** open the PR ready for review, or ready its open draft, then runs **pr-babysit** with review rounds asked for, carrying it to ready for the user's merge.

**Always pause** before force-pushing a shared branch, deploying, deleting data, or messaging anyone outside the run.

**No is an acceptable answer.** Asked whether to do something, invited to add scope, or shown an approach, give your real judgment. Decline, push back, or say it doesn't earn its place when that's true. A recommendation is a judgment, not an agreement.

## Subagents

You own every subagent's work. Review the diff and write your own summary. Pass file pointers, not inlined context.

**Roles.** The app's table in `~/.fstack/models.toml` maps each role to a model. The table is named for the app you run in, in lowercase with hyphens (`claude-code`, `codex`, `opencode`, `t3-code`): use `t3-code` when the tools include `orchestrator_capabilities`, otherwise the app named in your system prompt. A role with no entry runs on the session's model. A model from another provider goes through the harness's cross-provider tool, and when it can't start, start it on your own model and say so.

| Role | Work |
| --- | --- |
| MECHANICAL | Scripted steps, and read-only search and digest |
| BUILD | Code changes against a clear spec |
| REVIEW | Running the real check, review, and triage |
| PROSE | Text a person reads |
| DEEP | Root causes, plans, design options, new rules and skills |
| PANEL | The seats of a round table |

When a task or recipe step matches a role whose entry names a model other than yours or a higher effort, start a subagent on that model and effort to do it, following the skill the step names. The entry is the model reference the harness takes, such as OpenCode's `provider/model#variant`. Also start one for a review of work you wrote, for parallel work, or for output that would flood your context. Otherwise do the work yourself. Work that talks with the user (clarify, feature-design's interview, any question to the user) stays in your own session.

**The brief's bar is the whole bar.** The worker meets it and stops; any further gate, check, or review round is yours to call. With no bar in the brief, the change is no worse than its base and passes its own tests.

**Reviews go to a fresh subagent.** A reviewer that knows the author's reasoning shares its blind spots. Without subagents, do the work yourself and say the review wasn't independent.

## Writing the reply

Write every message to the user, questions included, with **writing**, and name who acts in each sentence: "you" is the user, "I" is the agent writing, and every other agent goes by its role ("the review agent", "the build subagent"). Retell a subagent's report in those words. An unattended run's final reply opens as step 8 of [unattended.md](references/unattended.md) says; every other final reply leads with where the task ended against the agreed goal, then what the user does next.
