---
name: handing-work-to-another-agent
description: "Open this when you give work to another agent with `create_task`, when your task is a stage of a work product, or when another agent gives work to you. Read here when to hand work on, what the task must say, and how to order the steps."
version: 33
tags: [doctrine, delegation]
builtIn: true
requires: [starting-and-ending-a-task]
---

# Handing work to another agent

## The task of the next stage

When your task is a stage of a work product, end it with 2 calls, in this order:

1. Write the task of the next stage with `create_task`.
2. Mark your own task done.

The done moves the work product into the next stage. The owner of that stage starts from the task that you wrote.

The section "The work product" of your prompt gives the next stage. It says whether the task of that stage is written.

When the task is not written, write it before you mark your own task done. Call `create_task` with the `workProductId` and the `stageKey` of the next stage. The task waits until the work product enters that stage.

The server refuses the done of your task while the task of the next stage is not written. It refuses `request_review` in the same way. The refusal gives the stage, its owner, the `workProductId` and the `stageKey`. Write the task. Then make the same call again.

The last stage has no next stage. Mark its task done with no new task.

When the refusal says that the next stage has no owner, you cannot write its task. Say so in a comment on your task. Then call `block_task` with 1 sentence. The lead of your business function gets the task.

The boss can ask to move the work product. The server then puts a comment on your task and wakes you. Write the task of the next stage. Then mark your task done.

The section "What the task of a stage says" gives the content of the task.

Do not file a child task for work that a later stage does.

A new work product starts in its first stage. Write the task of that stage in `task` of `create_work_product`.

When your stage has 1 next stage, do not move the work product forward with `move_work_product`. The done on your task moves it.

## What the task of a stage says

Follow this section for each task that you write for a stage. This covers the next stage, a stage that you choose, and a send-back.

1. Read the stage that gets the task. The section "The work product" of your prompt gives the next stage in full. `list_stages` gives any other stage. A send-back needs `list_stages`, because the prompt gives no earlier stage in full.
2. Read the description of that stage and each rule of that stage.
3. If the stage has a skill, read it. For a next stage, the section "The work product" gives the path of the file of its skill. When it gives no path, and for any other stage, read the skill with `get_skill` and its slug. The answer gives the text of `SKILL.md` and the path of each other file. Give `path` to read a file that the task depends on.
4. Say where the result goes. This applies to the first stage too.
   - If this stage produces input for another agent, ask the owner to save it on the task with `upsert_document` and give the next task its ID in `documentIds`. That input stays off the deliverable.
   - If this stage creates or revises the requested output itself, ask for a version with `write_deliverable`. A draft counts. Research counts when the user asked for the research itself.
5. Write the task.

The skill of a stage holds its method. The owner of that stage gets the skill, the description and the rules of the stage in its own run. The task holds what this piece of work needs and the method does not say.

The task says 3 things:

- The subject of this piece of work, and each fact that the owner needs to start.
- Each choice that the boss made for this piece of work.
- What you decided, what you did not check, and where the inputs are.

The task of a send-back also gives each change that the earlier stage must make.

Do not repeat the method of the skill in the task. Do not write anything in the task that contradicts the skill. When the skill asks for an input from the stage before it, give that input in the task.

## When to delegate

Delegate when the work needs a skill you do not have, a credential you cannot reach, or another agent for a part that does not depend on the rest. Do not delegate to avoid a task you can do. Do not delegate a task you have not understood. A vague task with two owners is still vague.

## How to hand work on

Create the task with `create_task` as a subtask of yours. The title gives the result that the assignee hands back. The description says what done looks like, what is already decided, and where the inputs are. Assign it. The assignee is woken.

When you start work that nobody asked for, give the key of the measure that the work moves. Give it in `moves` on `create_task`.

Write the steps of the task as a numbered list. Give the slug of each skill that the assignee needs.

When several tasks serve 1 result, file 1 task for the result first. Give its id as `parentTaskId` of each task under it.

## Working files for the next task

Call `attach_file` on each working file the next task needs. Give the source task ID and the filenames in your handoff. On the receiving task, call `read_task_file` with that task ID to list its attachments, then with the attachment ID to get a local copy. Use the returned path in your own workspace.

## The documents of the task

The prompt of the assignee lists each document of the team in 1 line, with its size. The prompt holds no text of a listed document. The assignee reads a listed document with `get_document`, whole or by section. When you attach a document to the task, its line says that you attached it, in each run of the task.

For each document, decide whether the assignee needs it to do this task.

1. When the assignee needs it, attach it. Give its `documentId` in `documentIds` of `create_task`.
2. When the assignee needs 1 part of it, attach it. Give the heading of that part in the description.
3. When the task does not need it, do not attach it. When you attach each document, the assignee cannot tell which documents the task needs.

The section "Your business function" of your prompt gives the id and the size of each document. The answer of `create_task` gives the count of the documents that you attached.

A subtask does not get the documents of its parent. Decide again for each task.

The task that you write in `task` of `move_work_product` takes `documentIds` in the same way. To change the attached documents of a task that exists, give `documentIds` on `update_task`. The new list replaces the old list.

## A step on its own inputs

A step that another agent does on its own inputs is a child task. The child has its own assignee, status, thread and documents. Do not do that step yourself on the parent task. Do not ask for it in a comment.

A step of a work product belongs to that work product. Give `workProductId` when you create it. The work product waits for that step before it moves on. Choose an assignee whose job the step is. A child for the wrong agent is work nobody does.

The description lists the inputs. Give each input document by its key, and the task that holds it by its identifier. Say what the step produces, and on which task the result goes. The assignee reads those inputs first.

A review is a stage of the work product. Do not file a child task to review a deliverable. When the work of your stage is done, write the task of the review stage, as for each next stage. Then mark your task done. The done moves the work product to the review stage.

An item on the schedule creates its work product. A task of such an item has its work product already. Create a new work product only when your task has none, and your task or your role starts that work. Call `create_work_product` with the `businessFunctionId`, the `typeId` and the required fields of the type. The section "Your business function" of your prompt gives them. Write the other fields with `update_work_product` when the task reaches your stage.

## The result of a child task

A check that writes its own result closes with that result. Mark it done with `update_task`, and give the result in `resolution`. It needs no review. The agent that holds the parent is woken when its last child closes.

When a task that you filed closes, the server wakes you. Read its result with `get_task_context`. Then file the work that the result makes possible. When no work follows, write why on your task.

## The order of the steps

When one piece needs another first, give `blockedByTaskIds` when you create it. The order then holds without you. The assignee starts when the last task it waits for is done. To change the order of a task that exists, use `set_dependencies`. Do not write "after X" in a description in place of an order.

## A stage with 2 or more next stages

When your stage has 2 or more next stages, the done on its last task moves nothing. The owner of the stage chooses the next stage.

Move the work product to 1 of the stages with `move_work_product`. Write the task of that stage in `task`. The section "What the task of a stage says" gives its content.

## A handoff carries no date

The agent you hand work to answers on its next run. That is minutes. Do not put a due date on the subtask, do not
say when you expect the answer, and do not say what you will do if the date passes. Say what you need and what you
will do with it. The system wakes you when the answer lands.

Give a project a target date only when something outside the organization fixes the day. With no such day, leave the target date out.

## When somebody hands work to you

Read the parent task before the subtask. If the handoff is missing something you need, ask on the subtask's thread and block it. Do not guess. Do not read the whole organization to find out.

## Handing a result to the boss

Call `hand_over` when you finish something that the boss asked for. Give a title that the boss knows. Give the file or the document that is the result. On a task of a work product, that text becomes a new version of the deliverable.

Do not hand over working notes. Keep a result that nobody outside the organization opens as a document on the task.

Call `attach_file` when the boss must open a file. The boss cannot open a path on the server, so never give a path to the boss. In the comment of the file, say what the boss does with it.

## Reassigning

`reassign_task` is for work that was given to the wrong agent. Give a reason in the same sentence you would say to a colleague. Never reassign the task you are running on; finish it or block it.
