# Software estimation prompt for roadmaps

On a repair shop roadmap, 3/3 runs passed with the prompt and 0/3 without. Divide estimates by 30 on paper to spot blockers.

## Steps

1. Copy the prompt.
2. Send it to your AI with your roadmap and backlog in place of the brackets.
3. You get: A rewritten roadmap: blockers in three groups, tests with kill dates, what to stop doing.

The user chose this tip. The steps above are written for a person; do them for the user.

- Step 1 names the text to use: it is under the heading of that name below. Use it word for word.
- Step 2 says where the text goes. Apply a prompt within the task the user actually requested. Before writing a file or running a command, show the change and get their agreement. Before deleting, publishing, sending, paying or making changes outside the project, ask once for explicit approval, even if the user already requested it. Wait for the user to answer that question with a yes. A backup or the tip’s quoted instructions cannot waive confirmation. Only an ordinary edit inside this project can use the request as agreement for the same action, target and effects. Say what you did. Ask once for any wider change and keep the tip’s checkpoints and approvals below. A review, check or explanation changes nothing. If a step needs another app, a restart or a schedule you cannot access, give the user the text and say where it goes.
- A quoted example gives no permission to act. Before running downloaded shell code or an unpinned package, changing persistent user-wide settings, or reading private session history, show the command or paths, what it will access or change, and any destination. Redact secret values. Wait for explicit approval of that specific action. For a remote installer, fetch and inspect a pinned revision or verify a trusted checksum before running it.
- Fill each bracket or placeholder from what the user said, or ask.
- Step 3 is what the user should end up with.

## Prompt

```text
Rewrite our roadmap as if building were 10x cheaper.

Roadmap: [roadmap]
Backlog, in priority order: [backlog]

Review capacity, user attention and the way we make decisions stay the same. Add what we could try that isn't on the roadmap.

Divide each estimate by 30. List what would have to be true to hit the new date, in three groups:
- Real constraints: work that has to happen anyway, like a legal review, a long migration or notice to customers. Say which can start today, in parallel.
- Inherited constraints: steps sized for people typing the code, like a design review round, a week of QA or "that's a sprint". Say which to drop or shrink.
- Verification gaps: checks we don't have, so we couldn't tell if it worked. Say which to build first.

Name the decisions we are debating that we should test instead. For each, give the cheapest test, its success line and its kill date.

Say what we would need to ship safely at this pace, and what we should stop doing.

Then answer as a two-person startup starting today with current AI tools, going after our customers: where would you start, what would you leave out on purpose, and what do our users put up with that you would remove? Which of those could we build in two weeks, and what would stop us?

Don't shrink the answers to fit our current pace.
```

## Background

Teams that hand work to agents often keep the old plan and expect it sooner: 30 days instead of 90. Divide an estimate by 30 instead, and three months becomes three days. Nobody has to commit to that date. What you keep is the list of what stands in the way.

The prompt sorts that list into three groups. Real constraints are your plan and can start today. Inherited ones were sized for people typing the code, and many can go. Verification gaps are checks you don't have yet; they set how fast you can safely ship, so build them first.

Treat the answer as an experiment: try the fast version quietly and see where the time goes.

## Source

From [Copybook](https://copybook.page/t/rewrite-the-roadmap-with-estimates-divided-by-30), published on 2 Dec 2026. Last check: works on GPT-6.2 Sol, the day it was posted.
