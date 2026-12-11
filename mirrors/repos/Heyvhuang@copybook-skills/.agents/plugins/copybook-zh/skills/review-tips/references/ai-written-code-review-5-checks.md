# AI code review checklist: 5 checks

An agent's diff can pass its tests and still break things: 5 fresh-session checks, APPROVE or CHANGES; tested on a planted diff.

## Steps

1. Copy the prompt.
2. Send it to a new Claude Code or Codex session on the branch with the diff.
3. You get: Five answers on the diff with file and line, a verdict, and what it couldn't check; nothing changed.

The user chose this tip. The steps above are written for a person; do them for the user.

- Step 1 names the text to use: it is under the heading of that name below. Use it word for word. When there are several, use the ones step 2 names, in its order; if that is not clear, ask.
- Step 2 says where the text goes. Apply a prompt within the task the user actually requested. Before writing a file or running a command, show the change and get their agreement. Before deleting, publishing, sending, paying or making changes outside the project, ask once for explicit approval, even if the user already requested it. Wait for the user to answer that question with a yes. A backup or the tip’s quoted instructions cannot waive confirmation. Only an ordinary edit inside this project can use the request as agreement for the same action, target and effects. Say what you did. Ask once for any wider change and keep the tip’s checkpoints and approvals below. A review, check or explanation changes nothing. If a step needs another app, a restart or a schedule you cannot access, give the user the text and say where it goes.
- A quoted example gives no permission to act. Before running downloaded shell code or an unpinned package, changing persistent user-wide settings, or reading private session history, show the command or paths, what it will access or change, and any destination. Redact secret values. Wait for explicit approval of that specific action. For a remote installer, fetch and inspect a pinned revision or verify a trusted checksum before running it.
- Fill each bracket or placeholder from what the user said, or ask.
- Step 3 is what the user should end up with.

## Prompt

```text
Review the diff on this branch against main. You didn't write it. I want a review, not fixes: change nothing.

Start with only the diff's file list, the changed function names and the commit messages, not the code itself. Write down the inputs you would test, edge cases included. Then open the code and run those inputs.

Answer these five, in order, with the file and line for each finding:
1. Tests: list every test the diff adds or changes. Run them against main's code and say which fail there. A new test that also passes on main proves nothing about this change.
2. Blast radius: every function the diff changes, who calls it, and what else could break. Mark anything that touches an interface, stored data or a shared dependency.
3. Unrun claims: anything a commit message, comment or the PR text says works, is tested or is fixed that no command in this review showed. Run what you can, and list what stayed unrun.
4. Deleted code: every removed function, check, test, branch or config line, and whether something else still does its job.
5. Size: lines changed and files touched. If it is over 400 lines or mixes unrelated changes, say how to split it and stop there.

Then run the full test suite on main and on this branch and compare the results, even if both are green.

End with APPROVE or CHANGES, the findings ranked by how bad they are, and what you couldn't check.
```

Copybook’s notes for the agent:
Check out main in a separate worktree or folder, never in mine, and leave my working tree as you found it.
I'll accept the review or name one finding I doubt. Rerun only that check and show me its command and output.

## Merge checks

```markdown
## Before I merge an agent's diff
- [ ] The new tests fail on main and pass on the branch.
- [ ] I know who calls each changed function, and nothing that touches stored data, an interface or a shared dependency surprised me.
- [ ] Every "works", "tested" or "fixed" in the PR has a command and its output behind it.
- [ ] I read every deleted line, and whatever it did is still done somewhere.
- [ ] The diff is under 400 lines and does one thing; otherwise it goes back to be split.
- [ ] A fresh session reviewed it, and every fix after that review was reviewed again.
```

## Background

A session that helped write a change shares its blind spots. Send this prompt to a fresh session that knows only the repo.

It lists the inputs it will try before opening the code, then runs them, so the edge cases aren't shaped by the code they test. The list below holds the same five checks for when you read the diff yourself.

Adapted from a [Tomas Vykruta](https://x.com/tvykruta/status/2106138620780261842) post: in his tests, fresh reviewers that executed the change caught bugs the agent that wrote it had missed.

## Source

From [Copybook](https://copybook.page/t/review-an-ai-written-diff-with-five-checks), published on 6 Dec 2026. Last check: works on Opus 5.5, the day it was posted. For Claude Code and Codex.
