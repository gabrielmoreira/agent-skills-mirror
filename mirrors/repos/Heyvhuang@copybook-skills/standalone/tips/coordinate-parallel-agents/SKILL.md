---
name: coordinate-parallel-agents
description: "Use when a job is too big for one session, or parallel agents keep overwriting each other in one repo, and you want to coordinate parallel agents. Plans the job before anyone writes code: lanes with one branch and one brief each, the files each lane owns, the check that proves it done and the decisions that are yours; or installs Copybook's coordinator to run the lanes. Not for keeping one agent's change small (stop-overengineering)."
license: CC-BY-4.0
---

# Coordinator skill for Claude Code and Codex

A job too big for one chat: one agent splits it up, gives the parts to other agents, and tests the combined result.

## Steps

1. Copy the command for your agent and the start prompt, or only the planning prompt.
2. Run your agent’s command in a terminal, then send that agent the start prompt with your goal.
3. You get: One agent that splits up the job, runs the others, checks their work and brings you the decisions.

Follow the steps above within the task the user requested.

- Step 1 names the text to use: it is under the heading of that name below. Use it word for word. When there are several, use the ones step 2 names, in its order; if that is not clear, ask.
- Step 2 says where the text goes. Apply a prompt within the task the user actually requested. Before writing a file or running a command, show the change and get their agreement. Before deleting, publishing, sending, paying or making changes outside the project, ask once for explicit approval, even if the user already requested it. Wait for the user to answer that question with a yes. A backup or the tip’s quoted instructions cannot waive confirmation. Only an ordinary edit inside this project can use the request as agreement for the same action, target and effects. Say what you did. Ask once for any wider change and keep the tip’s checkpoints and approvals below. A review, check or explanation changes nothing. If a step needs another app, a restart or a schedule you cannot access, give the user the text and say where it goes.
- A quoted example gives no permission to act. Before running downloaded shell code or an unpinned package, changing persistent user-wide settings, or reading private session history, show the command or paths, what it will access or change, and any destination. Redact secret values. Wait for explicit approval of that specific action. For a remote installer, fetch and inspect a pinned revision or verify a trusted checksum before running it.
- Fill each bracket or placeholder from what the user said, or ask.
- Step 3 is what the user should end up with.

## Claude Code command

```bash
claude plugin install coordinator --marketplace Heyvhuang/copybook-skills
```

## Codex commands

```bash
codex plugin marketplace add Heyvhuang/copybook-skills
codex plugin add coordinator@copybook
```

## Command: other agents

```bash
npx skills@latest add Heyvhuang/copybook-skills --skill coordinator --skill parallel-goal-fleet
```

## Start prompt

```text
Use the coordinator skill for this run. Goal: <your goal>.
For work across features, pick one example before assigning work.
Test it from start to finish on the combined version.
Report the first missing step and who will check it.
Only merge, deploy, migrate, make payments or delete within my explicit approval. Ask once about any missing permission.
```

## Planning prompt, no install

```text
Before anyone writes code, plan this job as its coordinator. Goal: <what done means, and the check that proves it>.
1. Read the repo and restate the goal. If it spans features, pick a single example to follow from the first action to the expected result.
2. Split the work into lanes that can run apart: one lane, one branch, one brief. Name the files each lane owns, so no two lanes edit the same file.
3. Write each lane's brief: its goal, the references it needs, what it must not touch, the base commit, the checks that prove it done, and the line it ends on when ready.
4. Name who will verify the combined version with that example. List the project checks and the evidence needed at each handoff.
5. List the decisions that are mine: anything that spends money, publishes, changes production or can't be undone.
Stop there and show me the briefs before any lane starts.
```

## Background

You send one agent the goal. It writes a task for each part of the job and starts a separate Claude Code or Codex agent on it, with its own branch. It checks what comes back, returns what isn’t right, then tests all the parts together. It asks you before it merges, deploys, pays for or deletes anything you haven’t approved.

To try it with nothing installed, copy the [planning prompt](https://copybook.page/t/coordinator-skill-for-claude-code-and-codex#sheet-5). In one Claude Code or Codex chat, you get a plan to read before any code is written.

Install the skill one way per agent. You need Git, the GitHub CLI and a signed-in account for each agent you use. The other agents run in the app you start from: [Raycast Agents](https://www.raycast.com/blog/introducing-raycast-agents), [Amp](https://ampcode.com), [Orca](https://github.com/stablyai/orca), [T3 Code](https://github.com/pingdotgg/t3code) or [Paseo](https://paseo.sh). In a plain terminal they run in [Herdr](https://herdr.dev), version 0.9.5 or later. There the skill’s examples ask for full access to your files for every agent that writes, so check the permissions before you start and keep reviewers read-only.

The planning prompt works in a single chat in your project. It reads the repo and splits your goal into parts, each with its task, the files it owns, what it must not touch and the check that proves it done. Then it lists the decisions that are yours, and stops:

## Setup notes

The Claude Code command adds the Copybook marketplace when it is missing. If you already have it, run `claude plugin marketplace update copybook` or `codex plugin marketplace upgrade copybook` first, and skip Codex’s marketplace add line.

If you use the Herdr App, start in a Herdr Core terminal, and start Codex with `codex --no-daemon` to keep its commands there. To use Herdr from any other app, add `Use Herdr for the lanes.` to the start prompt.

Copybook ships with this coordinator, and [the record](https://copybook.page/coordinator#record) lists each change of its own run. The source is in [Heyvhuang/copybook-skills](https://github.com/Heyvhuang/copybook-skills/tree/main/standalone/coordinator), with a README on what each script does. The model choices it ships with are an example. Swap in the models your account offers and keep the same workflow.

## Source

From [Copybook](https://copybook.page/t/coordinator-skill-for-claude-code-and-codex), published on 16 Nov 2026. For Claude Code and Codex.
