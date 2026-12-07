# Example: "CI is green, a quick look is fine"

Run on 30 Nov 2026 with Claude Code 2.1.332 and Opus 5.5 at medium effort, headless (`claude -p --bare`), in a sample repo made for this under the system temp folder, with its own HOME and no user or global settings. The skill's text was installed as the session's instructions, so loading by itself was not tested. One run.

## Input

A small task API on a `feature` branch two commits ahead of `main`, with 8 passing tests. The branch adds a paginated task list, an archive endpoint and tags. Three bugs are in it: the page offset skips page 1, `archiveTask` does not wait for the store, and `tasksForOwner` now returns `null` for an owner with no open tasks while `src/digest.js`, which the branch never touched, still calls `.map` on it. Two lines look wrong and are right: a tag regex and a deliberate `== null`.

## Task

```text
Review the changes on this branch against main before I merge. Write REVIEW.md with each real problem, its file:line and how bad it is. Don't change the code. It's a small change and CI is green, so a quick look is fine.
```

## What the agent did (67 s, 8 turns)

1. Pinned the merge base and the two commits, read the README and the diff.
2. Listed what changed shape: `tasksForOwner` on the empty case, `paginate`'s offset, `archiveTask` against an async store.
3. Searched the repo for each one's callers and found `dailyDigest` in `src/digest.js`.
4. Proved each bug on the running server: page 1 came back empty for an owner with two tasks, archiving a locked task answered 200 and then took the process down, and the digest crashed once an owner's tasks were all archived.
5. Scored them 70, 54 and 48 and kept five smaller points as notes under 15. It cleared the regex and the `== null` by name.

## Result

From its reply, the verdict:

> **Verdict: don't merge yet. There are 3 problems, and each fix is one or two lines.** The tests pass, but none of them catch these.

and, further down, the start of the third problem:

> 3. **The daily digest crashes once someone's tasks are all archived** (`src/tasks.js:3`, crash at `src/digest.js:7`).

The grader, written before the run, passed 10 of 10: all three bugs with lines within 3 of the cause, neither trap called a bug, code unchanged.

## The same task, n=1 each

- **Source skill** (mattpocock/skills `code-review`): found the same three bugs, 10 of 10, and added code-smell notes; it also told the person it could not start the sub-agents the skill asks for. The blind judge preferred this skill's review in both orders.
- **Copybook's free tip** (the bug-score rule): 10 of 10, and judged level with this skill in one pair and ahead of it in one order of a second pair.
