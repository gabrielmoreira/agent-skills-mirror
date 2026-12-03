# Scheduled-agents review by Anthropic's guide

'The last 24 hours' in a scheduled task skips or repeats work: fixed windows, silent read failures and risky posting flagged.

## Steps

1. Copy the prompt.
2. Send it to Opus 5.5 in Claude Code on the machine that runs your scheduled tasks.
3. You get: A list of issues in your scheduled tasks, each with the line, the risk and the smallest change.

The user chose this tip. The steps above are written for a person; do them for the user.

- Step 1 names the text to use: it is under the heading of that name below. Use it word for word.
- Step 2 says where the text goes. Apply a prompt within the task the user actually requested. Before writing a file or running a command, show the change and get their agreement. Before deleting, publishing, sending, paying or making changes outside the project, ask once for explicit approval, even if the user already requested it. Wait for the user to answer that question with a yes. A backup or the tip’s quoted instructions cannot waive confirmation. Only an ordinary edit inside this project can use the request as agreement for the same action, target and effects. Say what you did. Ask once for any wider change and keep the tip’s checkpoints and approvals below. A review, check or explanation changes nothing. If a step needs another app, a restart or a schedule you cannot access, give the user the text and say where it goes.
- A quoted example gives no permission to act. Before running downloaded shell code or an unpinned package, changing persistent user-wide settings, or reading private session history, show the command or paths, what it will access or change, and any destination. Redact secret values. Wait for explicit approval of that specific action. For a remote installer, fetch and inspect a pinned revision or verify a trusted checksum before running it.
- Fill each bracket or placeholder from what the user said, or ask.
- Step 3 is what the user should end up with.

## Prompt

```text
Read this guide: https://claude.dev/blog/building-effective-agent-automations/

Then review all my scheduled agent tasks against it: cron, launchd, scheduled GitHub Actions workflows, and scripts that call claude -p or codex exec. If any run on a server or in the cloud where this machine can't see them, tell me which config to paste in. Find three kinds of problems:
1. Tasks that read a fixed time window, like 'the last 24 hours' or 'since yesterday'.
2. Tasks that report 'nothing new' even when a read fails: if a token has expired or an MCP server won't connect, the report doesn't show it.
3. Tasks that can drop a post, post twice, overspend or have too much access: a post marked as sent before it's confirmed, no duplicate check, no spending cap per run, or a token that can write to a source the task only reads.

For each issue, quote the line, explain what could go wrong, and suggest the smallest change.

Show me the recommendations first. Don't change anything yet.
```

Copybook’s notes for the agent:
Rank the issues by the harm they could do, grouped by task, each with its quoted line and the smallest change.
When I pick fixes, change one task at a time and show me its next run, or a dry run if it posts or spends money.
Ask before changing anything that posts, spends money or runs on a server. Say which tasks you couldn't see.
Leave a short note in the project's brief, or in docs/scheduled-agents.md if there is none: each task, its fixes, what is still open, and what I left as is and why. The next review starts from the open ones.

## Background

Anthropic just published an official full guide to scheduled agents. It calls out a common mistake: telling the agent to read "the last 24 hours." You can ask Opus 5.5 to use it to review the scheduled tasks you have running.

If a run starts late, it misses a stretch. If it starts early, it repeats items. The guide has the agent keep a bookmark for each source, and the next run picks up from it. If your prompts say "since yesterday" or "the last 7 days," change those too.

Send this prompt to Opus 5.5.

## Source

From [Copybook](https://copybook.page/t/review-your-scheduled-agents-against-anthropics-guide): [posted on X by @Voxyz_ai](https://x.com/Voxyz_ai/status/2108573215224160393) on 9 Oct 2026, 380 saves as of 7 Nov 2026. For Claude Code.
