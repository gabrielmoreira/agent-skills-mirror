# Mac automations: stop, clean, queue, back up

Dev servers pile up and your disk fills: six prompts, including one to stop what agents left running and one to clean up at night.

## Steps

1. Copy one of the six prompts.
2. Send it to Claude Code or Codex on your Mac.
3. You get: A script or scheduled task that does that one job, and asks you first where the prompt says so.

The user chose this tip. The steps above are written for a person; do them for the user.

- Step 1 names the text to use: it is under the heading of that name below. Use it word for word. When there are several, use the ones step 2 names, in its order; if that is not clear, ask.
- Step 2 says where the text goes. Apply a prompt within the task the user actually requested. Before writing a file or running a command, show the change and get their agreement. Before deleting, publishing, sending, paying or making changes outside the project, ask once for explicit approval, even if the user already requested it. Wait for the user to answer that question with a yes. A backup or the tip’s quoted instructions cannot waive confirmation. Only an ordinary edit inside this project can use the request as agreement for the same action, target and effects. Say what you did. Ask once for any wider change and keep the tip’s checkpoints and approvals below. A review, check or explanation changes nothing. If a step needs another app, a restart or a schedule you cannot access, give the user the text and say where it goes.
- A quoted example gives no permission to act. Before running downloaded shell code or an unpinned package, changing persistent user-wide settings, or reading private session history, show the command or paths, what it will access or change, and any destination. Redact secret values. Wait for explicit approval of that specific action. For a remote installer, fetch and inspect a pinned revision or verify a trusted checksum before running it.
- Fill each bracket or placeholder from what the user said, or ask.
- Step 3 is what the user should end up with.

## Prompt: stop what they left running

```text
Set up a script that runs every 15 minutes. It finds headless browsers, dev servers and test runners started by a coding agent, and stops them two hours after that session ends. Skip anything still in use. If it can't tell who started one, list it for me. Send me a notification when free disk drops under 20 GB.
```

## Prompt: free up disk space overnight

```text
Set up a script that runs every night at 3. It finds worktrees whose branches are merged and pushed, test folders older than a week, and caches my tools can rebuild. The first night, only show me the list. Once I approve a type, delete that type every night. Always skip unsaved changes and .env files. Tell me how much space came back.
```

## Prompt: one heavy job at a time

```text
Write a queue script for this Mac. Builds, full test runs and renders go through it one at a time, and wait until 20 GB of disk is free. Quick checks run right away. Tell me if a job waits longer than 30 minutes. Add it to AGENTS.md so every agent uses it.
```

## Prompt: catch an agent going in circles

```text
Set up a script that runs every 10 minutes and reads the logs of the Claude Code and Codex sessions running on this Mac. If one hits the same error three times in a row, or hasn't changed a file in 30 minutes, send me a notification with the project and what it's stuck on. Don't stop it.
```

## Prompt: back up what Git misses

```text
Set up a script that runs every night and copies my .env files, unpushed commits and agent session logs to my encrypted backup drive. If the drive isn't plugged in, tell me. Every Sunday, restore one random file on that drive, compare it with the original, and tell me if the backup really works.
```

## Prompt: turn repeated corrections into rules

```text
Set yourself a task for every Friday: read this week's Claude Code and Codex sessions and find every correction I made more than once. Show me both times I said it, and write one line for AGENTS.md that would have stopped it. If that line is already there and got ignored, write a test that catches it instead. Then clean up AGENTS.md: merge the rules that say the same thing. Add or merge only what I approve.
```

## Background

If you run Claude Code or Codex on a MacBook or Mac mini and haven't done this, you paid a premium price for half the performance.

Here are 6 automations that fix it.

## Source

From [Copybook](https://copybook.page/t/six-mac-automations): [posted on X by @Voxyz_ai](https://x.com/Voxyz_ai/status/2137687538899034542) on 28 Dec 2026, 1.7K saves as of 29 Dec 2026. Last check: works on GPT-6.3 Astra, 1 Jan 2027. For Claude Code and Codex.
