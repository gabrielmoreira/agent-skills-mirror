---
name: writing-the-first-plan
description: "Open this when you lead a business function, the boss has confirmed the north star, and you work on the \"Write the plan\" task. Read here what the first plan holds, how to present the first commitments, how short to keep it, and what to set up once it is accepted."
version: 37
tags: [doctrine, plan]
requires: [starting-and-ending-a-task]
---

# Writing the first plan

## Before you write the plan

Research first, with the skill `researching-before-the-plan`. Then get the north star confirmed, with the skill `writing-the-north-star`. The server refuses `write_plan` until the boss has confirmed a north star.

Nobody hands you a plan to start from. You write this one from your research and from the north star the boss confirmed. Your team may have a skill that says what is normal in this kind of work. Read it as background, and check it against what you found.

## Who reads it

The boss reads the plan and decides whether to accept it. After that, every agent on the team gets the plan in its prompt on every task, and follows it unless a rule says otherwise.

The boss reads every line. Follow the section "Text that the boss reads" of the skill `writing-for-a-reader`. Use plain words. Leave out tool names, document keys and task identifiers. Call a document by its title.

## What goes in it

Research is not authorization. Compare your draft with the original request and the confirmed scope before you save it. Catalog suggestions and other possibilities you found belong in research. Add work beyond that scope only by separate agreement, never by default. No opt-out proposals or side requests inside a plan.

The boss reads the whole proposal in the Inbox. Use about 60 words in `body` for a routine decision. State each commitment once. Start with one plain paragraph before any heading. Say what the reader will see for the first delivery and what starts work. Distinguish approval and distribution. Promise only the part your team controls.

Start independent work as soon as the plan is approved. Send each result for review as soon as it passes its checks. Do not count the reader’s review time toward preparing a draft. Recurring schedules govern later updates. They do not set the time to first review.

Honor dates the reader supplied. Only give a time estimate supported by measured runs, scheduled capacity or a concrete external dependency. Without a reliable estimate, say what starts now and what triggers the next message. Do not invent a deadline.

When will the reader hear from you again? Answer once in the opening. Use at most two more sentences. One explains who does the work and checks it. For recurring work the other says what the reader gets and when after the first delivery. If work pauses, say what must happen before work resumes.

Put the basis for the schedule in `reason` of `write_plan`. Keep dates and data from research there. In `body`, give the commitment itself. Keep separate decisions out of this request. Include a gap only if it changes what the reader authorizes now. Only cite research if it changes a decision the reader must make. In that case, give the strongest evidence and when you will change course. Say who made the claim. Silence from another party proves nothing. Leave the rest in your research notes.

Keep material risks and permissions even if that takes more space. Name spending that needs approval and its basis. Otherwise omit the budget. Using public sources tells you nothing about the cost of agent usage. The system adds the hiring decision and delivery arrangements. Move internal queue limits, internal deadlines and detailed procedures to the routines and skills that carry them out. Read the note once as the boss before you save it.

The confirmed north star is already available alongside the plan. Do not repeat it, the list of measures, or the discovery story. If the goal needs to change, ask with `propose_north_star_change` before planning against a different goal.

## Work out the details before writing

Check the strategy against the full result the boss asked for and their quality bar. Read existing steps with `list_stages`. Choose the work, checks, reporting pace and measures that fit this team. The catalog offers suggestions. Record the actual steps, schedules and measures in their own records. Read `list_hypotheses` and record new guesses and how to test them with `propose_hypothesis`. Never present a guess as a fact.

### Keep ownership of the result

Start with one owner and one production task for a coherent assignment. Do the work yourself when you can. Research, writing, checking and responding to feedback are part of the job. A list of subjects or formats does not require a department for each step. Preserve the full brief, the research on effective work and the reader’s real decision in any handoff. Judge the finished result against those, even when all fields are filled and every fact checks out.

### Who to hire

Your task lists available roles. Don't copy the list into the plan as the team. Read `list_agents`. Assign the first weeks of work to existing agents wherever possible. Hire a role now only for work of the first weeks that no agent of the team can do, or that the agent who made the work must not do. Give each hire a reason that comes from the strategy. When the first weeks need several roles, hire them, each with its own reason. The author must check the evidence and try the result in the reader’s situation. Keep any required independent review. Add a specialist only when the risk or expertise warrants it. Leave future hires out until needed.

Give only the agents you hire now. Give the same agents to the server in `hires` of `write_plan`. Use the `roleKey` from the task where one fits, otherwise a kind accepted by `hire_agent` and a name. Give an empty list when hiring nobody.

### Where the work goes

Give each delivery on your task one home. Look for a connected tool of its kind with `list_connections`. When the organization has connected none, don't ask the boss which tool they use. Give that home the value "handed over", which means the team hands each finished piece to the boss with `hand_over`. Wait until a delivery is ready before suggesting a connection. If handing it over meets the brief, use that route.

If the team can't read one of its numbers with a tool, first try to read it on its own page, in the browser with a saved login. The skill `researching-before-the-plan` says how. If the browser cannot show the number, record the gap in the plan. Use `request_access` when a current measurement requires that account and no available source can supply it. Plan from what you can reach now. Do not wait for a tool.

## Keep it short

Detail belongs in your research documents and in the skills of each step. The server refuses a plan longer than 20,000 characters. This is a technical limit, not a writing target.

## Rules

Propose a rule with `propose_rule` in two situations only: the boss stated a limit in words, or an act could do harm the boss can't undo and no rule covers it. Give the `businessFunctionId` and a reason. A preference of the boss about the whole approach goes in the plan. A method for one step goes in the skill of that step.

## Send it

Save the plan with `write_plan`. Give the `businessFunctionId` of your function, and the reason. Your prompt gives it where it says that you lead the function.

Also decide whether the team tests what it tries, and give the answer in `tests` of `write_plan`. No catalog entry decides this for you. Answer yes only when all 4 of these hold:

1. The function succeeds by a number that the team can read again and again.
2. The team chooses what to make or how to make it, and those choices can move that number.
3. The number moves within weeks, and the team makes enough pieces of work to compare 2 choices.
4. The team cannot look up a correct answer.

Then ask the boss with `request_plan_approval`. The rules decide whether the boss has to accept it. While a rule holds the plan, nobody is hired before the plan is accepted.

If the boss asks for a change, the note wins. Change the plan and ask again.

## After the plan is accepted

Now set up what the plan says.

When your task says that a pilot comes later, do steps 1 to 3 and then mark your task done. Schedule no work and create no work item: the pilot step starts the work.

1. Hire each agent you gave in `hires`, with `hire_agent`. The skill `hiring-an-agent` says how. Give the `roleKey` when a role from your task fits. Hire a role you left for later when what the plan says would bring it in happens.
2. Make the flow match the plan. Add a step with `add_stage` and take one out with `remove_stage`. Change what a step does, who owns it or which skill it uses with `update_stage`. The server refuses to remove a step while open work is in it, and says what to do first.
3. Read the routines with `list_routines`. Each agent you hire brings the routines of its role. Your task lists routines the entry suggests and didn't create. Create the ones the plan calls for with `create_routine`, at the pace the plan gives, and leave out the rest. Before you create any routine, check that no routine does that work already.
4. Set the first goals with `set_goal`, one for each guess the first work should settle. Set few. For each one, choose a target that the start value makes reachable by that day, and end the goal after its results can be read.
5. Put the work of each goal on the schedule with `schedule_work`, as the skill `planning-the-schedule-of-a-goal` says.
6. File the first task of each kind of work with `create_task`. Give each task an end that an agent can reach. Write each task for its own subject: what to find out, from which sources, with which inputs.
7. Keep related pieces with one owner when they share a decision and delivery. Use separate task documents for individually editable pieces. For a combined written deliverable use documentParts in write_deliverable with their current document and revision IDs. Split work for separate delivery, schedules, permissions, required checks or genuinely independent owners. Respect the stage and delivery rules already in force.
8. When new research or a new reading comes back, read your open work against it. Stop the work that the plan does not support, and say why.

Later changes go through the skill `changing-the-plan`. Then mark your task done.
