# Claude Code or Codex /goal for open issues and TODOs overnight

3/3 runs passed with the prompt, 0/3 without. Does safe work, moves on if stuck and shows what's done, stuck or your call in HTML.

## Steps

1. Copy the prompt.
2. Send it to Claude Code or Codex in your repo before bed.
3. You get: Changes in their own worktrees, not done until tests pass, and an HTML board with each card's level.

The user chose this tip. The steps above are written for a person; do them for the user.

- Step 1 names the text to use: it is under the heading of that name below. Use it word for word.
- Step 2 says where the text goes. Apply a prompt within the task the user actually requested. Before writing a file or running a command, show the change and get their agreement. Before deleting, publishing, sending, paying or making changes outside the project, ask once for explicit approval, even if the user already requested it. Wait for the user to answer that question with a yes. A backup or the tip’s quoted instructions cannot waive confirmation. Only an ordinary edit inside this project can use the request as agreement for the same action, target and effects. Say what you did. Ask once for any wider change and keep the tip’s checkpoints and approvals below. A review, check or explanation changes nothing. If a step needs another app, a restart or a schedule you cannot access, give the user the text and say where it goes.
- A quoted example gives no permission to act. Before running downloaded shell code or an unpinned package, changing persistent user-wide settings, or reading private session history, show the command or paths, what it will access or change, and any destination. Redact secret values. Wait for explicit approval of that specific action. For a remote installer, fetch and inspect a pinned revision or verify a trusted checksum before running it.
- Fill each bracket or placeholder from what the user said, or ask.
- Step 3 is what the user should end up with.

## Prompt

```text
/goal Go through every open issue and TODO in this repo. Grade each one like self-driving levels, by how far you can take it without me, then take it that far:

→ L1: get the full story, find the relevant code
→ L2: write a plan, down to which files change
→ L3: do the parts you can decide, stop where I need to pick a direction
→ L4: finish everything except the one step that's my call
→ L5: done, tested, ready to merge

Anything that changes code gets its own worktree, and it isn't done until the tests pass. If it involves publishing, spending money, deleting data or pushing to main, stop right there. Ask for every permission you need up front, and don't stop to wait for me overnight. If one gets stuck, note it and move on to the next.

At the end, give me a one-page Overnight Review board in HTML, with the total and each column's count at the top, and every card tagged with its level:
→ Done to its level, one line on what you did
→ Stuck, where it's stuck and what you need from me
→ Waiting on my call, with your recommendation
```

Copybook’s notes for the agent:
In the morning, open the board for me in a browser, with tests and build for each worktree in one line on its card.
When I make a call on a card, carry only that card to its next level and show me the same card again.
Leave a short note in the project's brief, or in docs/overnight.md if there is none: each card's level, what is stuck, what waits on me, and what I closed. The next night starts from the stuck and waiting cards.

## Background

Send this to Claude Code or Codex before bed.

## Source

From [Copybook](https://copybook.page/t/overnight-goal-for-open-issues-and-todos): [posted on X by @Voxyz_ai](https://x.com/Voxyz_ai/status/2118689868016713934) on 6 Nov 2026, 314 saves as of 4 Dec 2026. Last check: works on GPT-6.2 Sol, 2 Dec 2026. For Claude Code and Codex.
