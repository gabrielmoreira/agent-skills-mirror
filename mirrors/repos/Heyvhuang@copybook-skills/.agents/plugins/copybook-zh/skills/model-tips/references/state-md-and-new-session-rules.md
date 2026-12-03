# STATE.md and new-session rules for CLAUDE.md

Using up your Claude Code limit: a STATE.md per task, a summary to switch chats at each approved milestone or 200 thousand tokens.

## Steps

1. Copy the CLAUDE.md rules.
2. Paste them into your AI.
3. You get: A STATE.md for each task, and new sessions that start from it instead of a fork.

The user chose this tip. The steps above are written for a person; do them for the user.

- Step 1 names the text to use: it is under the heading of that name below. Use it word for word.
- Step 2 says where the text goes. Apply a prompt within the task the user actually requested. Before writing a file or running a command, show the change and get their agreement. Before deleting, publishing, sending, paying or making changes outside the project, ask once for explicit approval, even if the user already requested it. Wait for the user to answer that question with a yes. A backup or the tip’s quoted instructions cannot waive confirmation. Only an ordinary edit inside this project can use the request as agreement for the same action, target and effects. Say what you did. Ask once for any wider change and keep the tip’s checkpoints and approvals below. A review, check or explanation changes nothing. If a step needs another app, a restart or a schedule you cannot access, give the user the text and say where it goes.
- A quoted example gives no permission to act. Before running downloaded shell code or an unpinned package, changing persistent user-wide settings, or reading private session history, show the command or paths, what it will access or change, and any destination. Redact secret values. Wait for explicit approval of that specific action. For a remote installer, fetch and inspect a pinned revision or verify a trusted checksum before running it.
- Fill each bracket or placeholder from what the user said, or ask.
- Step 3 is what the user should end up with.

## CLAUDE.md rules

```markdown
from now on, in this project:
- keep a STATE.md of at most 40 lines per task, with what has already been approved, what's left and the decisions. update it at every milestone.
- when a milestone is approved or the context passes 200 thousand tokens, tell me it's time to switch chats and hand me the summary to paste into the new session.
- every image analysis runs in a subagent, which gives me back only text.
- no forking to continue. a new session starts from zero, reading the STATE.md.
```

Copybook’s notes for the agent:
Add these lines to the rules file you read at the start of every task in this project (CLAUDE.md for Claude Code, AGENTS.md for Codex, a file in .cursor/rules for Cursor); create it if there is none.

## Background

If you're using Claude Code, paste this into your CLAUDE.md and your usage will drop significantly.

## Source

From [Copybook](https://copybook.page/t/keep-a-state-md-and-start-new-sessions-to-cut-usage): [posted on X by @Voxyz_ai](https://x.com/Voxyz_ai/status/2124246472883601720) on 21 Nov 2026, 703 saves as of 28 Nov 2026. For Claude Code.
