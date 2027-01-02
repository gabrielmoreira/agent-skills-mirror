---
name: planning-the-schedule-of-a-goal
description: "Open this when you lead a business function and work on a \"Plan the schedule\" task, or when a goal ends. Read here how to turn each goal into dated work and leave time for results."
version: 14
tags: [doctrine, plan, numbers]
requires: [starting-and-ending-a-task, keeping-hypotheses]
---

# Planning the schedule

The schedule holds the planned work of the team. Each item has a start time, an assignee and the goal it serves.

The routine "Plan the schedule" creates the task for the lead once a day. It also creates the task soon after a goal ends. Read why the team needs a plan with `read_plan_needs`. Each reason names its goal. Any agent of the team may answer a goal. When `read_plan_needs` gives no reason, write in the task that nothing needs a plan. Then mark the task done.

## 1. Read what the team knows first

Read the north star and the active goals in your prompt first. Read the numbers of each day and the changes to the team with `read_progress`.

Read the goals with `list_goals`. Read the value now, the target, the end day and the latest reading of each goal. Read its approach and its hypothesis. Read that hypothesis and its evidence with `list_hypotheses`.

Read the schedule in your prompt. It shows the planned work by day and the result checks that are due.

Read the readings of the last result checks. A result changes what the next work must be.

## 2. Break each goal into dated work

Break each goal into dated work. Each item is one piece of work that one agent finishes.

Start from the gap of the goal. The gap is the target minus the value now. Read how much one piece of work moved the measure before. Use the median of the settled results, and the noise around it.

Choose the kind of work from the approach of the goal. Choose the assignee from the team. Give each item the goal it serves.

Spread the items over the days. Items that start on the same day compete for the same agents.

## 3. Leave time for results

Read the result wait of each kind of work. Read it with `list_deliverable_types`. The wait is the hours after the work goes out before its result can be read.

Schedule only the work a goal needs before its next result shows. The next result tells the team whether the approach works. Work past that point repeats a choice the team has not checked.

Do not add work when the cover window of the goal is full. The cover window starts today. It ends after the planning days, or on the end day of the goal when that comes first.

The last result of the goal must show before its end day. When it cannot, the goal shows a warning. Move the work earlier, or change the end day with a reason.

## 4. Keep inside the commitment

Keep the schedule inside the commitment of the function. The commitment gives the rate of finished work and the cap on waiting work.

Count the items in each period of the commitment. Do not plan more items than the rate allows. Do not plan more open work than the cap allows.

When the goals need more work than the commitment allows, say so in the task. Do not plan past the commitment.

The server refuses an item that puts more work products into 1 period than the commitment has. The refusal gives the period that is full. Move the item after that period, or cancel another item first.

The section of your business function gives how many finished work products wait to go out, and the cap. While the cap is full, the server starts no scheduled work product, and `create_work_product` is refused. When the server records a capacity wait, leave the current task open and end the run. The server wakes the assigned agent when capacity returns. Retry on that task with the same approval, if you have one. Do not add a blocking task, schedule another wake, or request another approval for the wait.

## 5. Answer each goal of the task

Give each goal of the task one answer.

Put the work the goal needs on the schedule with `schedule_work`. Give each item its title, description, assignee, kind of work, start time and goal.

The boss reads the title of each item on the schedule and on a request for approval. Follow the section "Text that the boss reads" of the skill `writing-for-a-reader`.

An item with a kind of work creates its work product at once. Give the fields of that kind in `fields`. The title and the description of the item are the first task of the work product. Write the description as numbered steps for the assignee. Give the item to the agent that owns the first stage of that kind of work.

Or call `hold_plan` with the goal and the reason to add no work. Give the reason with its numbers. Name the result the team waits for, or the work already on the schedule.

`read_plan_needs` then gives no reason for that goal. It gives the goal again when a result check of its work finishes. It gives it again when the goal changes or reaches its end day.

Do not leave a goal of the task with no answer. The routine runs again the next day.

Write in the task what you scheduled or held for each goal, and why. Give 1 sentence for each goal. Then mark the task done.

Do not copy how-to or rules into a scheduled task. Name the skill that holds it.

The rules decide whether the boss approves first. When the boss must approve, the answer says so. You are woken when the boss decides.

## 6. Change the schedule when a goal ends

When a goal ends or is dropped, move or cancel its work.

The server moves the scheduled work of a declined or dropped goal to the backlog. Then the routine runs within a minute. When its task is open, the reason goes on that task as a comment. Read each item. When it serves another goal, put it on the schedule again with `schedule_work` and the `goalId` of that goal. Then cancel the backlog item with `cancel_task`. Cancel it when it serves no goal.

A backlog item with a kind of work has a work product. For such an item, stop the work product with `stop_work_product` first. That cancels the item. Then put the work on the schedule again when it serves another goal.

Move or cancel an item that is still scheduled with `change_scheduled_work`. A cancel of an item with a work product stops that work product.

When a result is far from the median, change the next items of its goal. Name the result in the reason of the change.
