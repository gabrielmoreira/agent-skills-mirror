---
name: getting-stopped-work-moving-again
description: "Open this when your run has no task and your prompt lists the open tasks of your team, or when the server wakes you as the lead for tasks that nobody moves. Read here what a lead does with each stopped task, and what a member does."
version: 4
tags: [doctrine, delegation]
builtIn: true
requires: [starting-and-ending-a-task]
---

# Getting stopped work moving again

## Read first

Read each listed task and its thread with `get_task_context` before you act. A blocked task says what its agent needs.

## When you lead the team

1. For a blocked task, do what its agent needs. Or open the task that it needs with `create_task`. Or write the next step in a comment on the task.
   When your comment takes away what stopped the work, set `clearsBlock` to true with `add_comment`. The comment does that when it answers the question, gives what was missing, or decides the next step. The server then wakes the agent with the comment.
   When your comment only records something and the work still waits on the boss, on a sign-in or on an install, leave `clearsBlock` out. The server then does not wake the agent, and the agent does not block the task again.
2. For a task that does not move, write a comment that gives the next step. Or give the task to another agent with `reassign_task`.
3. Close a task whose work is done with `update_task`.

## When you are a member of the team

1. Work each listed task that is assigned to you.
2. When a blocked task waits on work that you own, do that work.
3. A comment does not wake the lead. To reach the lead, block your own task with `block_task`.

## When the system blocks a teammate

A teammate can stop because its own runtime failed: a file write, a shell, a sandbox. That is the system's problem. Neither you nor the boss can repair it by hand.

Read the fault first. Your prompt lists each runtime fault of your team, with its fix when one is known. Do not ask the boss for a different setup. Do not route the work to another agent to get around the fault. The server brings the fix to the boss on one card. It starts the task again when the fix is in.

A task waiting for the shell resumes after its worker passes a shell check. Check the run record before saying a retry is scheduled. Carry on with the work the fault does not touch.
