---
name: writing-the-first-plan
description: "Open this when you lead a business function, the boss has confirmed the north star, and you work on the \"Write the plan\" task. Read here what the first plan holds, how to write the strategy that opens it, how short to keep it, and what to set up once it is accepted."
version: 20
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

The plan starts with the confirmed north star, then the strategy, then how the team operates.

### The north star

Open the plan by pointing at the north star the boss confirmed. One line does it. Don't write the north star out again, and don't reword it. The boss already agreed to those words, and a second version would drift from the first.

If your research now says the north star is wrong, tell the boss with `propose_north_star_change`. Don't quietly plan for a different one.

### The strategy

This is the part the boss decides from. They should be able to read it in a few minutes. Say:

- what the team is going to do
- why you expect that to deliver the north star
- the evidence behind it, in a line or two each, pointing at your research documents for the detail
- which parts are still guesses, and how the first few weeks of work will settle each one
- what the team is deliberately not going to do

Mark every guess as a guess. The boss should never have to work out which sentences you checked and which you hoped for. For each guess, say what the first work will show and roughly when. Record each one with `propose_hypothesis` too, so the team keeps track of it. Read the open ones first with `list_hypotheses`.

What a strategy needs to cover depends on the kind of work. Work that out for this job. Don't force it into a fixed set of headings.

Check the strategy against the north star before you send it. The strategy has to aim at the result the boss wants, at full size, and meet their idea of good work on the way there. A strategy that reaches the quality and settles for a small result is wrong, and so is one that chases the result with work the boss wouldn't be proud of.

### How the team operates

After the strategy, say what you'll set up to carry it out:

- who is on the team now, which agents you'll hire next, and what each one does
- the steps a piece of work goes through, and who owns each step
- what repeats on a schedule
- which numbers the team will read, one for each step between a piece of work and the result
- where finished work goes, and which tools the team needs

Work all of this out from the strategy. Your task lists the roles, the deliveries, the numbers and the routines that your catalog entry offers. Each one is a suggestion. The skill `researching-before-the-plan` says how to treat them. The section "Who to hire" says how to choose the hires.

The function may already have steps, which you can read with `list_stages`. They are a starting flow that the entry gave. Say in the plan which steps the strategy needs, including a step the flow lacks and a step it can do without.

How often the team makes work, reviews it and reports is part of the strategy. Decide each one from your research, and say why that pace fits this boss.

### Who to hire

Your task lists the roles that your catalog entry offers. The list says which roles exist. Don't copy the list into the plan as the team. Work out the hires from the strategy:

1. List the work of the first weeks of the strategy: what the team makes, what it checks, what goes out and what it reads afterwards.
2. Read the agents you already have with `list_agents`. You are one of them. For each piece of that work, say which agent does it.
3. Hire a role now only for work of the first weeks that no agent of the team can do, or that the agent who made the work must not do. A rule that no agent judges its own work is such a reason. When a wrong claim could reach a reader, give the check to an agent that didn't make the claim.
4. Give each hire a reason that comes from the strategy: which work of the first weeks the role does, and why no agent the team has does it. A reason that repeats the job of the role is not enough. Neither is a reason that would fit any team.
5. For each role you leave for later, say in the plan what would make you hire it: an amount of work, a result, or a step of the strategy that the team reaches.

When the first weeks need several roles, hire them, each with its own reason. Before you send the plan, check that each hire would be in the plan if your task had not listed the role.

Say in the plan which agents the team doesn't have yet, and why it needs each one. Give the same agents to the server in `hires` of `write_plan`, so the boss sees them on the request to accept the plan. Give only the agents you hire now. For each one, give the `roleKey` from your task when a role there fits. Otherwise give a kind of agent that `hire_agent` takes, and a name. When you hire nobody, give an empty list.

### Where the work goes

Give each delivery on your task one home. Look for a connected tool of its kind with `list_connections`. When the organization has connected none, don't ask the boss which tool they use. Give that home the value "handed over", which means the team hands each finished piece to the boss with `hand_over`. Suggest the tool with `suggest_connection` and carry on.

If the team can't read one of its numbers with a tool, first try to read it on its own page, in the browser with a saved login. The skill `researching-before-the-plan` says how. If the browser doesn't show the number either, ask for the tool with `request_access` and say what goes unmeasured without it. Plan from what you can reach now. Do not wait for a tool.

## Keep it short

Every agent reads the plan in every run, so every extra paragraph costs attention on every task. The server refuses a plan longer than 20,000 characters. A good first plan is far shorter than that.

Detail belongs in your research documents and in the skills of each step. Point at them by title. Leave out how you found things. Leave out anything that only one task or one step needs. Keep goals, hypotheses and routines out of the plan too. They have their own records.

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
7. When the same work runs on several subjects, file 1 task for each subject. When 2 tasks differ only in the name of the subject, write both tasks again.
8. When new research or a new reading comes back, read your open work against it. Stop the work that the plan does not support, and say why.

Later changes go through the skill `changing-the-plan`. Then mark your task done.
