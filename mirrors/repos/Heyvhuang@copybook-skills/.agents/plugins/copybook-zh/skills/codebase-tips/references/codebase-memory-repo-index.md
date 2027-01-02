# codebase-memory MCP: an index of your repo

One question takes dozens of greps and file reads: get one graph of functions, files and dependencies, and find dead functions.

## Steps

1. Copy the first prompt; after the restart, the second.
2. Send them to Claude Code or Codex in your project, in order.
3. You get: A map of your repo at localhost:9749, and a list of dead functions that are safe to delete.

The user chose this tip. The steps above are written for a person; do them for the user.

- Step 1 names the text to use: it is under the heading of that name below. Use it word for word. When there are several, use the ones step 2 names, in its order; if that is not clear, ask.
- Step 2 says where the text goes. Apply a prompt within the task the user actually requested. Before writing a file or running a command, show the change and get their agreement. Before deleting, publishing, sending, paying or making changes outside the project, ask once for explicit approval, even if the user already requested it. Wait for the user to answer that question with a yes. A backup or the tip’s quoted instructions cannot waive confirmation. Only an ordinary edit inside this project can use the request as agreement for the same action, target and effects. Say what you did. Ask once for any wider change and keep the tip’s checkpoints and approvals below. A review, check or explanation changes nothing. If a step needs another app, a restart or a schedule you cannot access, give the user the text and say where it goes.
- A quoted example gives no permission to act. Before running downloaded shell code or an unpinned package, changing persistent user-wide settings, or reading private session history, show the command or paths, what it will access or change, and any destination. Redact secret values. Wait for explicit approval of that specific action. For a remote installer, fetch and inspect a pinned revision or verify a trusted checksum before running it.
- Fill each bracket or placeholder from what the user said, or ask.
- Step 3 is what the user should end up with.

## Prompt: install and show the map

```text
Set up codebase-memory on this repo for me and show me the map.

Install it from https://github.com/DeusData/codebase-memory-mcp:
curl -fsSL https://raw.githubusercontent.com/DeusData/codebase-memory-mcp/main/install.sh | bash

Then restart your agent and index this project. Start the graph with:
"$HOME/.local/bin/codebase-memory-mcp" daemon start --open --port=9749
```

## Prompt: find dead functions

```text
Use codebase-memory to find dead functions in this repo. Leave the files alone.

List functions with no callers in the graph. Check each against the source, entry points and tests. Look for code called by name, dynamic imports and public APIs.

Show two lists, safe to remove and keep, with the file, line and evidence for each. If you're unsure, keep it. Check your verdict by trying the removals in a temporary copy and running the tests. Tell me what still works and what you couldn't check.
```

## Background

Stop telling Claude Code or Codex "read this file", "now read that one too" and "grep the whole repo". Install codebase-memory instead. It indexes the Linux kernel, 28M lines, in 3 minutes. Your repo takes seconds.

Index once and the whole repo becomes one graph of every function, file and dependency. One query replaces dozens of grep and read cycles. Benchmarked across 31 real repos:

- 10x fewer tokens on structural queries
- 83% answer quality on complex tasks
- 2.1x fewer tool calls

Send these two prompts straight to your agent.

## Source

From [Copybook](https://copybook.page/t/index-your-repo-with-codebase-memory): [posted on X by @Voxyz_ai](https://x.com/Voxyz_ai/status/2070495084374581535) on 26 Jun 2026, 8.4K saves as of 24 Jul 2026. Last check: changed on GPT-6.3 Astra, 1 Jan 2027. For Claude Code and Codex.
