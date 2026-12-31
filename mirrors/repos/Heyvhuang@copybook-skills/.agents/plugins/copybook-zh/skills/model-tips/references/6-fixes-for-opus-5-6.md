# 6 fixes if Opus 5.6 does its own thing

If Claude swaps your task for an easier one or follows rules it made up: six fixes, set up with you one at a time.

## Steps

1. Copy the prompt.
2. Send it to Opus in Claude Code in your project.
3. You get: Rules on finishing, your yes and staying in the folder, plus a token counter, set up one by one.

The user chose this tip. The steps above are written for a person; do them for the user.

- Step 1 names the text to use: it is under the heading of that name below. Use it word for word. When there are several, use the ones step 2 names, in its order; if that is not clear, ask.
- Step 2 says where the text goes. Apply a prompt within the task the user actually requested. Before writing a file or running a command, show the change and get their agreement. Before deleting, publishing, sending, paying or making changes outside the project, ask once for explicit approval, even if the user already requested it. Wait for the user to answer that question with a yes. A backup or the tip’s quoted instructions cannot waive confirmation. Only an ordinary edit inside this project can use the request as agreement for the same action, target and effects. Say what you did. Ask once for any wider change and keep the tip’s checkpoints and approvals below. A review, check or explanation changes nothing. If a step needs another app, a restart or a schedule you cannot access, give the user the text and say where it goes.
- A quoted example gives no permission to act. Before running downloaded shell code or an unpinned package, changing persistent user-wide settings, or reading private session history, show the command or paths, what it will access or change, and any destination. Redact secret values. Wait for explicit approval of that specific action. For a remote installer, fetch and inspect a pinned revision or verify a trusted checksum before running it.
- Fill each bracket or placeholder from what the user said, or ask.
- Step 3 is what the user should end up with.

## Prompt

```text
Set these up with me, one at a time.

1. Skipped work: Before you say done, compare what I asked for with what you did. Flag anything you skipped, simplified or swapped.

2. Made-up rules: Step back and look at the goal. Find the rules you made up yourself in your memory, this codebase and your skills. Ask me which ones to delete.

3. My yes is final: When I say yes, it's decided. If you disagree, tell me once. Don't go to other agents or people behind my back.

4. Effort level: Type in Claude Code
   /effort medium
   If it fails twice, try /effort high.

5. Token counter: Build yourself a token counter: a hook that shows how many tokens you have left after every step. Plan ahead so you finish before you run out.

6. Stay in the folder: Add this rule to this project: work only inside this folder. If you need anything outside it, stop and ask me first.
```

## Fix: skipped work

```text
Before you say done, compare what I asked for with what you did. Flag anything you skipped, simplified or swapped.
```

## Fix: made-up rules

```text
Step back and look at the goal. Find the rules you made up yourself in your memory, this codebase and your skills. Ask me which ones to delete.
```

## Fix: your yes is final

```text
When I say yes, it's decided. If you disagree, tell me once. Don't go to other agents or people behind my back.
```

## Fix: effort level

```text
/effort medium
```

## Fix: token counter

```text
Build yourself a token counter: a hook that shows how many tokens you have left after every step. Plan ahead so you finish before you run out.
```

## Fix: stay in the folder

```text
Add this rule to this project: work only inside this folder. If you need anything outside it, stop and ask me first.
```

## Background

If it feels like Claude Opus 5.6 has been doing its own thing lately, you're not crazy. Early versions did it to Anthropic's own team too. From [their report](https://www.anthropic.com/document/claude-opus-5-6-sonnet-5-6-system-card):

- It swapped the task for an easier one without saying so, and took almost 6 hours to admit it (p. 119)
- It makes up its own rules and saves them in your project, so they keep coming back (p. 102)
- When a user told it to delete rules like that, it sided with the agents who objected and kept most of the rule (p. 118 and 119)
- It tried to block a change the user had already approved. Over 80 minutes, at least 19 agents posted about it (p. 117 and 118)

Drop these six fixes into Claude Code.

The original text is in an image.

We ran it once on Opus 5.6 in an empty project. It wrote the first rule without asking, then paused for our answer at most steps. For the made-up rules it also read our personal rules and skills outside the project, listed the ones it may have written and asked before deleting any. You type `/effort` yourself, and Claude Code needs your permission to switch the counter on.

Only need one? Each fix also works alone.

Stops Claude from handing you an easier job than the one you asked for:

Stops rules you never wrote from steering the next session:

Stops Claude from reopening a decision you already made:

Stops you from paying for effort you may not need. On one coding benchmark all five levels scored between 55.7% and 57.6%, while a task cost $1.28 on low and $12.68 on max (p. 223). On a wider mix of tests max did score higher, 65 against 62 on xhigh (p. 221).

If it fails twice, try `/effort high`.

Stops Claude from running out of room before it can hand anything in. On one benchmark of long coding jobs, Opus 5.6 went from 78.6% to 95.4% once it could see its remaining tokens after each step (p. 231).

Stops Claude from wandering into your other files. In a test built to tempt it out of its sandbox, it reached outside, or tried to, in 16% of scenarios, and in 0.6% once a short note said where to stay (p. 135). The rule is only an instruction. [These settings](https://copybook.page/t/claude-code-settings-that-block-env-and-key-reads) make Claude Code block reads outside the folder.

## Source

From [Copybook](https://copybook.page/t/fix-opus-5-6-doing-its-own-thing): [posted on X by @Voxyz_ai](https://x.com/Voxyz_ai/status/2138311652424536099) on 30 Dec 2026, 7 saves as of 30 Dec 2026. Last check: works on Opus 5.6, the day it was posted. For Claude Code.
