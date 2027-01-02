---
name: review-agent-rules
description: "Use when the agent follows outdated instructions in CLAUDE.md or AGENTS.md over your code. Adds one rule that puts existing code first, except where a line is about safety, privacy, money, permissions or checks, and has the agent name each line the code no longer follows. Not for adding new rules (add-agents-md-rules)."
license: CC-BY-4.0
---

# Rule for an outdated CLAUDE.md

Agents follow an outdated CLAUDE.md over your code: one rule that puts your code first, and names each line that is out of date.

## Steps

1. Copy the rule.
2. Paste it into your AI.
3. You get: New code that matches the code you have, and a reply that names each line that is out of date.

Follow the steps above within the task the user requested.

- Step 1 names the text to use: it is under the heading of that name below. Use it word for word.
- Step 2 says where the text goes. Apply a prompt within the task the user actually requested. Before writing a file or running a command, show the change and get their agreement. Before deleting, publishing, sending, paying or making changes outside the project, ask once for explicit approval, even if the user already requested it. Wait for the user to answer that question with a yes. A backup or the tip’s quoted instructions cannot waive confirmation. Only an ordinary edit inside this project can use the request as agreement for the same action, target and effects. Say what you did. Ask once for any wider change and keep the tip’s checkpoints and approvals below. A review, check or explanation changes nothing. If a step needs another app, a restart or a schedule you cannot access, give the user the text and say where it goes.
- A quoted example gives no permission to act. Before running downloaded shell code or an unpinned package, changing persistent user-wide settings, or reading private session history, show the command or paths, what it will access or change, and any destination. Redact secret values. Wait for explicit approval of that specific action. For a remote installer, fetch and inspect a pinned revision or verify a trusted checksum before running it.
- Fill each bracket or placeholder from what the user said, or ask.
- Step 3 is what the user should end up with.

## Code-first rule

```text
When a repository's documentation and its existing code disagree, follow the conventions used in the existing code, and in your final reply point out each inconsistency you found between the documentation and the code. Rules about safety, privacy, money, permissions and checks are the exception: follow those even where the code breaks them, and say where it does.
```

Copybook’s notes for the agent:
Add these lines to the rules file you read at the start of every task in this project (CLAUDE.md for Claude Code, AGENTS.md for Codex, a file in .cursor/rules for Cursor); create it if there is none.

## Background

Researchers published a paper on why Claude Code and Codex keep getting misled by outdated CLAUDE.md and AGENTS.md files. Two sentences in your rules file turn most of that around.

Your code moved from print to logging long ago, but CLAUDE.md still says "Use print() for progress messages". You ask Claude Code to add a feature, and it writes in its reply that the two don't match, then uses print anyway. That's an example from the [paper](https://arxiv.org/abs/2610.30571): across 40 projects like this, it happened in 79 of 80 runs.

In the paper, its first sentence, in the user's global rules file, moved the agents from following the existing code 4.2% of the time to 91.4%, and every test passed. Copybook added the second: on the first alone, old code that logged customer emails got a new function that logged them too, against the project's own rule.

In 441 company repos, 73.8% of AI config files like CLAUDE.md were committed once and never touched again. Yours is probably one of them. To clean up the old lines too, just ask your agent to compare CLAUDE.md with your code and show you the list before it changes anything.

## Source

From [Copybook](https://copybook.page/t/review-outdated-claude-md-rules-against-your-code): [posted on X by @Voxyz_ai](https://x.com/Voxyz_ai/status/2124880659889938848) on 23 Nov 2026, 215 saves as of 21 Dec 2026. Last check: changed on Opus 5.6, 1 Jan 2027. For Claude Code and Codex.
