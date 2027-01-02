---
name: reviewing-the-strategy
description: "Open this when you lead a team and the task Review the strategy or Review the goal is yours. Read here how to check that the team still moves toward the north star, how to tell a real change from one reading, and how large a change to make. Read here also how to end a goal on its end day."
version: 14
tags: [doctrine, plan, numbers]
requires: [starting-and-ending-a-task, keeping-hypotheses, planning-the-schedule-of-a-goal]
---

# Reviewing the strategy

## What this review is

The server opens "Review the strategy" for you about twice a week. The boss can change how often. It's a routine look at whether the team still moves toward the north star.

A review doesn't mean something is wrong. Running a team is ongoing work, and most reviews end with nothing changed or with one small adjustment. A team that changes its strategy every few days never finds out whether any of it worked.

You also can't watch the numbers go the wrong way for weeks and do nothing. This review is where you notice that early and act on it.

Only one review is open at a time. A review can open sooner when a goal ended missed, or when the goals that ended were met and the north star didn't improve. The task lists those goals.

Any agent of the team may do the work of the review.

## 1. Read the facts

The task gives you facts and leaves the judgement to you. It lists:

- each number of the north star, with its value now and its trend since the last review
- each active goal, with its value, its target, its end day and its latest readings with their dates
- the goals that ended since the last review
- the work that went out since the last review

As the function lead, use `read_dashboard_layout` to see the installed metrics, work types, fields, and current layout. When a new reading or work list helps explain the results, submit the revised widgets and their placement with `update_dashboard_layout`, using the revision you read.

When you need more, read it yourself. `read_north_star` and `list_goals` give the numbers now. `read_progress` gives the numbers for each day and the changes made to the team. `list_work_products` and `get_work_product` give the work and its readings.

Then read the plan in your prompt and find the parts it marked as guesses. Read the open hypotheses with `list_hypotheses`.

## 2. Ask four questions

1. Does each number of the north star move the right way across several readings?
2. For each goal, do its value, its target and its end day still fit together? The server doesn't judge a goal. You do, from the numbers.
3. Did the work that went out since the last review serve the strategy? Compare it with what the plan says the team does. Ask why when planned work didn't go out, or when work went out that the plan doesn't call for.
4. Have results now settled something the plan marked as a guess? When they have, decide its hypothesis with `decide_hypothesis`, and say in the plan what you now know.

For each goal, ask one more thing: when the team meets this goal, does the north star improve? A met goal that leaves the north star where it was measures the wrong thing.

## 3. Tell a real change from one reading

Numbers go up and down on their own, so read several of them before you conclude anything.

- One low reading is no reason to change the strategy.
- The same direction across several readings is a reason. So is work that keeps missing for the same reason.
- An early reading is early. The task marks it. It was read before the result of that work was in, so wait for the settled reading before you act on it.
- A change takes time to show. `list_deliverable_types` gives the result wait of each kind of work. Don't judge a change before its results can be in.
- Look for other causes in the same days before you decide the strategy is the cause.

## 4. Choose the smallest response that fits

From smallest to largest:

1. Change nothing. Say why in one or two lines on the task.
2. Adjust the next work, with `schedule_work` and `change_scheduled_work`.
3. Change a goal with `change_goal`. Or end it with `decide_goal` and set another with `set_goal`.
4. Change part of the strategy in the plan. The skill `changing-the-plan` says how, and `write_plan` writes it with the reason.

A larger change needs more evidence than a smaller one. When you can't point to the readings that support a change of that size, choose the size below it.

When the last two reviews made small adjustments for the same problem and the problem is still there, that is evidence for the next size up.

Read the decided hypotheses with `list_hypotheses` before you choose. Don't pick again something that failed, unless you can say what is different now. When a change rests on a new belief, record the belief with `propose_hypothesis`.

Each act follows its own rule. The rules decide whether the boss approves first. The answer of the tool says so, and you are woken when the boss decides. A change to the strategy goes through the plan and its rules, the same as any other change to the plan.

## 5. Don't leave a problem alone

When the numbers have moved the wrong way across several readings and you can't say why, act now. Don't wait for the next review, and don't guess at a fix.

Research the cause. Open a task for it with `create_task`. Go through the work that went out, the pieces with the best results and the pieces with the worst, and find what differs. Then tell the boss, as the next section says.

## 6. When to tell the boss

Tell the boss in two situations only:

- You change something the boss approved. The request or the reason you give with the change tells them.
- You see a problem that you can't fix. Numbers that keep going the wrong way for a reason you can't find are such a problem. Ask with `ask_user_questions`, as the skill `asking-the-person-to-answer-or-approve` says. Give what the numbers show, what you checked and what you need from the boss.

The boss reads each goal, hypothesis, question and reason that you write. Follow the section "Text that the boss reads" of the skill `writing-for-a-reader`.

When the review finds the team where it should be, write a short note on the task with `report_progress` and send the boss nothing. Then end the task as the skill `starting-and-ending-a-task` says.

## When a goal reaches its end day

The server opens "Review the goal" for the lead on the end day of a goal. The task gives the goal, the numbers of its measure, the results of its work products and its scheduled work.

1. Decide the goal with `decide_goal`: met or missed. Give the reason with the numbers.
2. Decide the hypothesis of the goal with `decide_hypothesis`.
3. Move or cancel each task that has not started, with `change_scheduled_work`.
