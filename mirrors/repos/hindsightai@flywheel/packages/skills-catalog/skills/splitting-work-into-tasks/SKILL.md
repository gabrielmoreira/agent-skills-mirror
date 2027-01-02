---
name: splitting-work-into-tasks
description: "Open this when you must turn accepted work into tasks for other agents. Read here when to split the work, how to give each task 1 owner, and when to add an order."
version: 7
tags: [doctrine, planning]
requires: [handing-work-to-another-agent]
inputs:
  - name: plan
    description: "The approved plan, as a document or a task description"
    required: true
---

# Plans to tasks

## First, whether to split at all

Keep one task across runs and revisions when one owner can deliver the result. Split for different owners, separate decisions or independent delivery. Parallel research alone does not need a handoff.

## Each task is an outcome

The title says what will be true when it is done. The description says what inputs exist, what is already decided, and what done looks like. If you cannot write what done looks like, the task is not ready to create.

## Research each subject

Related subjects can share a task. Give each subject its own research. First learn what is particular about the subject. Then name what to probe for this subject, and the sources that are strongest for it. Two tasks that differ only in the name of the subject are not ready.

Each task stands alone. An agent that reads no other task must be able to do it.

Name only a tool you can reach. Your prompt lists them under "Tools you can reach". When a task needs a tool that is not on the list, call `request_access` for it. Say what goes unmeasured without it. Then write what the task does until the tool connects.

## Few tasks for each result

Each run of an agent starts with no memory of the other tasks. A task that needs what another task wrote makes its agent read that task first.

One task finds the facts and writes the result, in the same run. Then one independent check, by an agent that made none of the results. The check task depends on the work tasks, and it gets what each of them produced in its prompt. A fault that the check finds goes back to the task that made the result. Do not file a new task for a correction.

Do not tell an agent to read the documents of another task. When a task finishes, its result goes to its parent and to each task that depends on it, in its prompt.

## Owners are specific

Assign each task to the agent whose charter covers it. If nobody's does, do not assign to the nearest fit. Leave it unassigned and say in the thread that it needs a hire or a decision.

## A plan has an order, not a schedule

Say which task comes after which. Do not say which day it happens on. A team of agents has no working days, no
weekends and no end of week: the whole plan runs in the time it takes each task to run. A plan that spreads six
tasks over three weeks invents three weeks of waiting that nothing requires.

## Dependencies are real or absent

Use `set_dependencies` only where the second task truly cannot start before the first finishes. A dependency that is really "it would be nicer in this order" blocks work for no reason.

## Then stop

Creating the tasks is the work of this skill. Do not start them.
