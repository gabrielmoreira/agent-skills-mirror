---
name: changing-the-plan
description: "Open this when you lead a business function and the plan must change: the boss tells the team something new about the work, a rule changes the approach, or a reading comes in on a day that the plan set. Read here which events change the plan, how to change the plan, and how to change the routines with the plan."
version: 14
tags: [doctrine, plan]
requires: [starting-and-ending-a-task]
---

# Changing the plan

## Events that change the plan

Change the plan for these events only:

- The boss tells the team something new about the work.
- The boss adds a rule that changes how the team works.
- A reading on a day that the plan set shows that the approach works or fails.
- A hypothesis or a goal ends with a result.

## Events that do not change the plan

- You send back 1 work product, or you find 1 fault in 1 work product. Write the change in the note of the send-back.
- You find the same fault in several work products of 1 stage. Change how that stage is done, with the skill `changing-how-the-team-works`.
- The boss adds a rule that changes nothing in the approach. Every agent of the team reads the rules in its prompt.

## Who reads a changed plan

The skill `writing-the-first-plan` says who reads the plan and what the plan holds.

- Each agent of the function gets the changed plan in its prompt from its next task.
- The boss sees on the page of the plan that the plan changed. The page shows your reason and each changed line.

## How to change the plan

1. Read the current plan.
2. Change only the part that the event affects. Keep the other parts word for word.
3. Read the strategy of the plan against the change. Write again each sentence of it that is no longer true.
4. When the plan has no strategy, write that part as the skill `writing-the-first-plan` says.
5. Call `write_plan` with the whole plan. Give the event as the reason: what the boss said, or the reading with its day.

The boss reads the reason. Write the reason in 3 sentences at most. Say what changes in the work of the team. Follow the section "Text that the boss reads" of the skill `writing-for-a-reader`. That section applies to the reason and to each changed line.

`write_plan` keeps the reason of each revision. Do not write a list of past events or past faults in the plan.

Keep a requirement of 1 stage out of the plan. The skill `changing-how-the-team-works` says where each other change goes.

A revision of an accepted plan needs no approval. So the reason is how the boss learns of the change. Give the reason for each revision.

Each line of the plan costs on each task of the function. Add a line only when an agent needs it on each task. Keep the plan as short as the skill `writing-the-first-plan` says.

The prompt shows the first 20,000 characters of the plan. When the prompt cuts the plan, make it shorter.

## Changing the routines

At each weekly review, decide on each routine of your function. Read the routines with `list_routines`. Keep each routine, change it or stop it.

Change the routines that do the work of the plan. Give the numbers as the reason for each change.

- When a routine works and the plan needs more of its work, change its schedule with `update_routine`.
- When a routine fails, change its instructions with `update_routine`, or set `enabled` to false.
- When 2 routines do the same work, delete 1 routine with `delete_routine`.

A routine can hold a list of documents. The server attaches them to each task that the routine opens. The line of each of those documents in the prompt of the task says that the routine attached it. The prompt holds no text of them. The agent of the task reads an attached document with `get_document`.

For each routine, decide which documents each of its runs needs.

1. Read the instructions of the routine. Find each document that a run must read.
2. Give the ids of those documents in `documentIds` of `create_routine` or `update_routine`. The new list replaces the old list.
3. When a run needs 1 part of a document, give the document. Give the heading of the part in the instructions.
4. When a run reads no document, give no document.

The section "Your business function" of your prompt gives the id and the size of each document.

Create a task for each new chance that the numbers show. Give each task an end that an agent can reach.
