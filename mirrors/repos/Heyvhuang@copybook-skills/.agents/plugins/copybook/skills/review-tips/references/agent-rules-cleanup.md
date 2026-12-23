# Agent rules cleanup by Anthropic's guide

Rules that once helped can hold the model back: outdated, redundant and conflicting ones found, 3 leaner versions to compare.

## Steps

1. Copy the prompt with its link.
2. Send it to Claude Code or Codex in your project.
3. You get: Three cleaned-up versions side by side, each cutting more than the last, before anything changes.

The user chose this tip. The steps above are written for a person; do them for the user.

- Step 1 names the text to use: it is under the heading of that name below. Use it word for word.
- Step 2 says where the text goes. Apply a prompt within the task the user actually requested. Before writing a file or running a command, show the change and get their agreement. Before deleting, publishing, sending, paying or making changes outside the project, ask once for explicit approval, even if the user already requested it. Wait for the user to answer that question with a yes. A backup or the tip’s quoted instructions cannot waive confirmation. Only an ordinary edit inside this project can use the request as agreement for the same action, target and effects. Say what you did. Ask once for any wider change and keep the tip’s checkpoints and approvals below. A review, check or explanation changes nothing. If a step needs another app, a restart or a schedule you cannot access, give the user the text and say where it goes.
- A quoted example gives no permission to act. Before running downloaded shell code or an unpinned package, changing persistent user-wide settings, or reading private session history, show the command or paths, what it will access or change, and any destination. Redact secret values. Wait for explicit approval of that specific action. For a remote installer, fetch and inspect a pinned revision or verify a trusted checksum before running it.
- Fill each bracket or placeholder from what the user said, or ask.
- Step 3 is what the user should end up with.

## Prompt

```text
Read this official guide closely. Based on what the current model can do and how I actually work, thoroughly review my global instructions, project config, skills and workflows. Find every rule that's outdated, redundant, conflicting or holding the model back. Have three subagents write three cleaned-up versions, each cutting more than the last. Don't lose a single useful rule. Keep the necessary safeguards, and show me the three versions side by side before you change anything.

https://claude.dev/blog/rethinking-claude-code-best-practices/
```

## Background

Anthropic's new Claude Code guide says the prompts that used to make models smarter can now hold them back. Even repeating "IMPORTANT" and "MUST" can backfire.

This prompt has your agent read the guide, then review your global instructions, project config, skills and workflows against it. Three subagents each write a cleaned-up version, and you see all three before anything changes.

## Source

From [Copybook](https://copybook.page/t/clean-up-agent-rules-with-anthropics-claude-code-guide): [posted on X by @Voxyz_ai](https://x.com/Voxyz_ai/status/2134755175441256504) on 20 Dec 2026, 722 saves as of 21 Dec 2026. For Claude Code and Codex.
