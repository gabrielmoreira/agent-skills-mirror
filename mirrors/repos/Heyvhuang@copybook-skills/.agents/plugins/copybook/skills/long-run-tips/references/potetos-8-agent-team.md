# poteto's 8-agent team for your project

Your agents ask you about every little thing and repeat old mistakes: a team with one job each, where only one can merge.

## Steps

1. Copy the prompt.
2. Send it to Claude Code or Codex in your project.
3. You get: Your first three agents, three skills, checks for repeat mistakes and the 3 shortcuts to use first.

The user chose this tip. The steps above are written for a person; do them for the user.

- Step 1 names the text to use: it is under the heading of that name below. Use it word for word.
- Step 2 says where the text goes. Apply a prompt within the task the user actually requested. Before writing a file or running a command, show the change and get their agreement. Before deleting, publishing, sending, paying or making changes outside the project, ask once for explicit approval, even if the user already requested it. Wait for the user to answer that question with a yes. A backup or the tip’s quoted instructions cannot waive confirmation. Only an ordinary edit inside this project can use the request as agreement for the same action, target and effects. Say what you did. Ask once for any wider change and keep the tip’s checkpoints and approvals below. A review, check or explanation changes nothing. If a step needs another app, a restart or a schedule you cannot access, give the user the text and say where it goes.
- A quoted example gives no permission to act. Before running downloaded shell code or an unpinned package, changing persistent user-wide settings, or reading private session history, show the command or paths, what it will access or change, and any destination. Redact secret values. Wait for explicit approval of that specific action. For a remote installer, fetch and inspect a pinned revision or verify a trusted checksum before running it.
- Fill each bracket or placeholder from what the user said, or ask.
- Step 3 is what the user should end up with.

## Prompt

```text
Set up this team for my project as subagents. Start with three: one builds, one makes it faster, one merges. Only that last one touches main.

Write these 3 skills for my project. Get my principles from my last 100 commits, ask me for the goals, and test all three.

What have I corrected more than once in this project? Shift each one left: delete the old way or add a check. Then prove it catches the old mistake.

Install pstack from github.com/cursor/plugins. Then look at what I'm working on and tell me which 3 of these to use first.

Take the next thing I ask you for and rewrite it like the right side. Show me the bold version before you start.

Show me the plan first. Wait for my yes before you delete or merge anything.
```

Copybook’s notes for the agent:
Five pictures go with this: https://copybook.page/pictures/agent-team-1.png, and the same address ending in -2, -3, -4 and -5.png. Open all five first. If you can't, use the lines below and ask me to attach them.
The team (picture 2): a researcher decides what's next, over backlog, research and formalizer. An engineering manager gets it built, over executor, perf demon and lander. Only the lander merges.
The 3 skills (picture 3): design-principles is my rules, written once. project-goals is the numbers to hit. empirical-research tests an idea before anyone builds it.
These 9 (picture 5): reframe, in-your-own-words, sharpen, arena, interrogate, blast-radius, correct, ketchup, bro.
The right side (picture 1) is the bigger ask: "make it faster" becomes "make this 100x faster". The paragraph about the next thing I ask is for after this setup.
When it's done, show me the team, the skills and the checks, and say what you didn't test.

## Background

This is how [@poteto](https://x.com/poteto/status/2138126085673914706) runs their agents: 8 of them, one job each, and only one can merge. In 7 days they landed 5,386 commits and 3 were reverted. The way of working is theirs, the drawings and the prompt are mine.

- **Ask bigger**: the bold lines started with [this post](https://x.com/poteto/status/2126754224843473374).
- **3 skills**: poteto [named them](https://x.com/poteto/status/2137630422595231887). [This prompt](https://copybook.page/t/three-skills-principles-goals-research) writes them in more detail and tests them on 5 of your old decisions.
- **Shift left**: what poteto says [when an agent needs correcting](https://x.com/poteto/status/2134680206749352047). To do only this part, [turn repeat mistakes into lint rules](https://copybook.page/t/turn-repeat-agent-mistakes-into-lint-rules).
- **9 shortcuts**: all in the free [pstack folder](https://github.com/cursor/plugins/tree/main/pstack). In Claude Code type `/pstack:reframe`, in Codex `$reframe`.

You can send the five drawings in place of the prompt. On a copy of nanoid, a small open source library, Codex turned them into 8 agent files, 3 skills and an AGENTS.md, and 91 of 91 tests passed. The prompt alone works too: on the same library, Claude Code showed its plan and waited for our yes. Then it added three agents, the 3 skills and three checks on a branch and left main alone. All 114 tests passed, 23 of them new. It couldn't install pstack in our run, so it gave us the two lines to type.

If you want one agent to split up a job and run the others, use the [Coordinator skill](https://copybook.page/t/coordinator-skill-for-claude-code-and-codex).

## Source

From [Copybook](https://copybook.page/t/run-8-agents-like-a-company), published on 30 Dec 2026. For Claude Code and Codex.
