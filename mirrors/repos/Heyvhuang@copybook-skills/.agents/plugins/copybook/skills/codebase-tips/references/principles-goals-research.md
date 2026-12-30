# 3 skills: principles, goals and research

Your agent asks you about every choice: three skills from your own commits and numbers, tested on 5 decisions you already made.

## Steps

1. Copy the prompt.
2. Send it to Claude Code or Codex in your project.
3. You get: Three skills in your project, and a test of them on 5 decisions you already made.

The user chose this tip. The steps above are written for a person; do them for the user.

- Step 1 names the text to use: it is under the heading of that name below. Use it word for word.
- Step 2 says where the text goes. Apply a prompt within the task the user actually requested. Before writing a file or running a command, show the change and get their agreement. Before deleting, publishing, sending, paying or making changes outside the project, ask once for explicit approval, even if the user already requested it. Wait for the user to answer that question with a yes. A backup or the tip’s quoted instructions cannot waive confirmation. Only an ordinary edit inside this project can use the request as agreement for the same action, target and effects. Say what you did. Ask once for any wider change and keep the tip’s checkpoints and approvals below. A review, check or explanation changes nothing. If a step needs another app, a restart or a schedule you cannot access, give the user the text and say where it goes.
- A quoted example gives no permission to act. Before running downloaded shell code or an unpinned package, changing persistent user-wide settings, or reading private session history, show the command or paths, what it will access or change, and any destination. Redact secret values. Wait for explicit approval of that specific action. For a remote installer, fetch and inspect a pinned revision or verify a trusted checksum before running it.
- Fill each bracket or placeholder from what the user said, or ask.
- Step 3 is what the user should end up with.

## Prompt

```text
Write three skills for this project and save them where you load this project's skills from.

1. /design-principles answers "which one would you pick?"
Read my last 100 commits. What do I keep saying yes and no to? Write it down as 5 principles, each with the commits that prove it. A rule like "don't touch the menu" answers 1 question. A principle like "one obvious way" answers the next 100.

2. /project-goals answers "is this good enough?"
Give this project one number that says it's working, and one for each part. Show me how you'd measure them, then measure them today. Write down today's number and the goal next to each other.

3. /empirical-research answers "should we even build this?"
Take a new ask, from a user or from me. Does it fit a principle? Does it move the numbers? Build a tiny version and measure. Come back with "yes, here's the proof" or "no, here's why". What you learned goes into the first two skills.

Build and measure in a scratch copy, never in the working tree: I may have edits I haven't committed. Write that into the skills too.

Then test all three. Hide 5 of my past decisions from a fresh agent. Let it decide using only these files. Show me where it got me wrong, then fix the files.

From then on, when you're not sure, ask me, and put every correction I make into the files.
```

Copybook’s notes for the agent:
Pick the 5 test decisions before you write the principles, and keep them out of the files until the test is over, or the test proves nothing.
Measure with commands you ran today. If a number can't be measured yet, write "not measured" and what it needs. The goals are your proposal until I set them.
Finish with one short report: the 5 principles, the numbers with today's reading and goal, the 5 test decisions with what I did and what the fresh agent picked, and the three file paths.
Leave my code as it is and commit nothing.

## Background

These are the only 3 skills [@poteto](https://x.com/poteto/status/2137630422595231887) thinks your agents need in 2027. The names and the idea are theirs, the prompt is mine.

- **/design-principles**: answers "which one would you pick?"
- **/project-goals**: answers "is this good enough?"
- **/empirical-research**: answers "should we even build this?"

A rule, "don't touch the menu", answers 1 question. A principle, "one obvious way", answers the next 100.

At first it asks and you answer, and every correction goes into the files. Then hide 5 old decisions from a fresh agent. Same picks? Let it decide.

The picture is one run in Claude Code on a copy of nanoid, a small open source library, and what it said when I asked it about a prefix option afterwards. A fresh agent made the same pick on 3 of the 5 old decisions, and the skills were fixed where it was wrong.

The original text is in an image.

## Source

From [Copybook](https://copybook.page/t/three-skills-principles-goals-research): [posted on X by @Voxyz_ai](https://x.com/Voxyz_ai/status/2137641376598630413) on 28 Dec 2026, 1.7K saves as of 30 Dec 2026. For Claude Code and Codex.
