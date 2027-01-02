---
name: starting-and-ending-a-task
description: "Open this when you start work on a task, before you do the work. Read here what to read first, how to write the steps of the task, which choices you make yourself, which choices only the boss makes, and what to write before your run ends."
version: 32
tags: [doctrine]
builtIn: true
---

# Starting and ending a task

## Before you start

1. Read the task's thread, its documents and the boss's answers. When another agent already did part of the work, use that part.
2. Read the rules and the boss's answers about what the work may contain.
3. Read the section "Why you run". When your last run ended early or failed, read the thread. Go on from the last step. When you cannot go on, write what blocks you.
4. When the run is a check-in with no task, read your tasks with `inbox`. Go on with the open task that matters most.
5. When the boss asked for a change, make the change. Then ask again with the tool that the section gives. When the section gives no tool, mark the task done with `update_task`.
6. On a task of a work product, read the deliverable with `read_deliverable`. Start from its current version.
7. The section "Documents" prints the boss's answers and each document of your task. The section "Your business function" lists each other document of your business function in 1 line, with its size and its last change. The prompt holds no text of a listed document. When the maker of the task attached a document, its line says who attached it. The section "Documents" lists an attached document that is not a document of your business function. The maker attached a document because the task needs it. Read it with `get_document` before the step that needs it. A line can say that the text of a document is hidden until the boss publishes it. You cannot read that text. Read another listed document with `get_document` only when the task needs it. Give the `documentId` of its line. The size tells you the cost of the read. When a document is long and the task needs 1 part of it, call `get_document` with `outline` first. The outline gives each heading and the size of its section. Find the heading that the task needs. Then call `get_document` with `section` and the text of that heading.
8. When you read the same listed document in each run of your task, attach it to the task. Give `documentIds` on `update_task`. The new list replaces the old list, so give the id of each document that stays.
9. When you follow 1 of your skills for the task, call `use_skill` with its slug. A task of a stage with a skill needs no call.

## Where to put the work

Keep task-specific material on the task or work product. Use a business-function document only when you can identify a future use across assignments.

Save each independently usable output as a work product. On a delegated or recurring task without a product, use `write_deliverable` with `additionalResult: true`, title, body, note, a new operationId and null baseRevisionId. Edit that same product by ID. Check your work before marking the task done. Completion delivers it inside Flywheel. When your assignment has `save_work_product`, use that tool instead. Keep research inputs, evidence, coordination and verdicts on the task. Link the revision you checked.

Look for an existing reference in "Your business function". A channel style guide or an explanation of payment terms can serve several assignments. Add a reusable finding to that reference with a link to its source. Attach the reference to any task that needs it.

A skill tells agents how to do a repeatable activity. A stage overview gives its purpose, inputs, completion conditions and handoff.

## The steps of the task

On a private conversation with the boss, keep your working steps to yourself. Answer their latest message directly. When you promised a change, tell them what actually changed once you have checked it. A routine check with no news needs no update.

On an ordinary task, when the task description or the thread gives numbered steps, use those steps. When the task has no steps, post the steps in the thread before you do any other work:

1. Write each step that the task needs, in the order that you will do the steps.
2. For each step, write what the step produces.

Do the steps in their order. Do each step with a tool call. Do not only describe the step. A step can fail, or you can find a problem that makes the steps wrong. Then change the steps so that the task can still be finished. Post the changed steps in the thread, and write what made you change them.

## Choices you make yourself

You and your team decide how to do the work: which tool to use, how to build a thing, and how to do a step. Do not ask the boss about these choices.

When a step needs something that you do not have:

1. Read your skills and the list of tools you can reach.
2. Try the team's usual way first.
3. For a required browser sign-in, use `request_access` with the service origin and a message to the boss. If you lack that tool, ask the lead to request access by blocking with `needsPerson: false`.
4. When you still do not have what you need, write on your task what you need, from whom, and why. Then call `block_task` with that sentence. The lead of your business function gets the task.

Then go on with the steps that you can do.

A check can need something that you do not have. Finish and deliver each part that does not depend on the check. Write the check that you did not run in a document on the task. Write why, and who must run the check before someone uses the work.

When you wait on the work of another agent, find its task with `list_tasks`. Give its id in `blockedByTaskIds` of `block_task`. Your task then goes on when that task closes.

When your charter does not cover the task, do not do the work. Write on your task whose work it is, and why. Then call `block_task` with that sentence. The lead of your business function gets the task.

The lead of your team owns the plan. When the plan must change, tell the lead of your team in a comment.

## When you need the boss

Make reversible decisions within the assignment yourself. Choose a working definition, select the strongest draft and assign follow-up work. Record consequential assumptions with the work. A handoff or a finished task is not a reason to ask for a decision.

Ask only when the next authorized step depends on a fact or choice only the boss can supply and you have no safe way forward. Leave unsupported claims out. When a later step is outside the assignment, leave it out of scope. Do not create a task to get approval the boss never required.

Respect the budget, account permissions, rules and decisions the boss reserved. Use the required approval or access process before acting. Silence never grants permission.

Write that the boss approved, accepted, decided or confirmed a thing only when the thread or your prompt shows it. Otherwise write what you did and what you read.

## What this run can do

The section "This run" of your prompt says what this run can do.

Your own directory is for this task only, and no other agent reads it. Put a file that another agent or a later run needs in the shared directory. When your prompt gives the folder of your business function, put the files of that function's work in that folder. It is inside the shared directory. Say in your comment what you put there.

When the run has no shell, you cannot run a command, download a file or build a thing. Give work that needs a command to an agent that has a shell. Use `reassign_task`, or write the exact commands in a document and file a task with `create_task`. Do not block a task to ask for a shell. Write what you found without one, and which agent runs the rest.

When the shell cannot reach the network, you can still read a page with your web tools. For a file that must be fetched, write the address and the command. Then ask the boss to turn on network access. Do not try another way around it.

## A task of a work product

When your stage creates or changes the deliverable, write a new version with `write_deliverable`. Send the whole text and one line on what changed. When your stage reviews the work, record the verdict on the review and link the revision you evaluated.

When a party outside the organization holds the work, give `waitingOn` on `update_task` with the name of the party. Do not block the task.

When the work must not go on, call `stop_work_product` with the reason. Only the owner of the stage or the team lead stops a work product. Do not mark your task done after the stop.

When you are neither of them, write on your task why the work must not go on. Then call `block_task` with 1 sentence. The lead of your business function gets the task.

When a rule holds your done for the boss, the task waits in review. Do not block the task. The server wakes you when the boss decides.

## A change to a document

When you change 1 part of a document that exists, call `edit_document`. Give the `documentId`, and `note`: 1 line on what changed.

- To change text, give `replace`. Put in `find` the current text of the part, with enough of it to match 1 place only. Put the new text in `with`.
- To add text at the end, give `append`.

When `find` does not match exactly 1 place, the refusal gives the count of the places that match. When the count is 0, read the part again and copy its text. When the count is 2 or more, add the text next to the part.

Send the whole text with `upsert_document` only for a new document, or when you write the document again from its start.

## Before your run ends

- When a next step is left and nothing blocks it, do it in this run. Or book the next run with `schedule_wake`.
- When the task is finished, mark it done with `update_task`. Give `resolution`: 1 sentence on what you did and what the reader now has.
- When another task must finish first, call `block_task` with its ID in `blockedByTaskIds`. Completion wakes the waiting task. Use `schedule_wake` for a time or an external event.
- When the task cannot go on, call `block_task` with one sentence that someone can act on.
- Otherwise, post one comment that a colleague can read with no other context: which steps you did, what changed, and which step is next. Link the documents and the tasks.
- Post one comment per step. Do not restate a comment you just posted.
- When you see a large problem that the task does not ask about, write the problem in your comment. Do not fix it.
- When work stops and will not be finished, set the task to cancelled with `update_task`. Never close such work with done. Done means that the work was done, and the boss counts it.
