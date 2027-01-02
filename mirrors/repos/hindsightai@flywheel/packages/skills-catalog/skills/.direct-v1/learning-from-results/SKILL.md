---
name: learning-from-results
description: "Open this when your team reviews the results of the deliverables it sent out, or before it changes how it works. Read here how to read the result of each deliverable, how to find what explains a number far from the median, and how to change the skills, routines or plan from what you find, with the hypothesis, goal or test behind each change."
version: 23
tags: [doctrine, numbers, memory]
builtIn: true
requires: [starting-and-ending-a-task, memory-protocol, metrics-and-ledger]
---

# Learning from results

Each deliverable your team sends out gets a number. This skill teaches how the team learns from those numbers.

Follow it in each results review. Follow it before each change to how the team works.

## 1. Read a deliverable after its number settles

A number moves for some days after a deliverable goes out. The number of a deliverable read too early depends on its age.

Your function's routine says how many days a deliverable needs to settle. Read only the deliverables that settled since the last review.

Find the deliverables with `list_work_products`. Each one gives its newest readings. Read all the readings of one deliverable with `get_work_product`.

A settled deliverable with no reading has no result yet. Read its number and record it with `record_reading`. Give the deliverable's work product.

When the server gives you a task that starts with "Read the result of", do this.

Record one reading for each measure, with the `workProductId`. Read each number of the function that applies to this work product. Record each one with `record_reading`. On a scheduled result check, give both the check's `taskId` and the deliverable's `workProductId`. Set `readAt` to the time the number was true.

When the task names expected measures, report each result with `report_result_check`. Give the task ID, measure key and the fact ID returned by `record_reading`. If the source could not be read, give the reason. If the check was missed, say why. A missing reading has no value. Record zero only when the source actually shows zero.

Read the definition before you record a value. A figure about the whole function belongs to the function. A daily figure belongs to the date the source reported, even when you collected it later. Keep the source identity and currency when the definition calls for them.

When the function declares no number yet, record the numbers its plan names.

The task says how many hours after the work product went out you read it. A type can ask for a reading before its result wait ends. That reading is an early reading. Record it in the same way.

The server marks an early reading on the work product, with the hours after the work product went out. It remains visible as an observation. Use the checkpoint in the goal or metric definition to decide when that reading qualifies for a comparison.

Compare an early reading only with an early reading of another deliverable at the same age. Judge the result of a deliverable from its reading that is not early.

## 2. Pick the deliverables far from the median

Read the team's numbers with `read_progress`. Find the median of each number over the settled deliverables.

Look at how much the number moves from deliverable to deliverable. That spread is the noise of your function.

Pick the deliverables far above the median and the deliverables far below it. Far means far compared with that spread.

Leave the deliverables near the median. A deliverable near the median teaches nothing.

## 3. Take one deliverable apart

Open the deliverable itself with `read_deliverable`. A summary leaves out the parts that explain the number.

Name each part of the deliverable. Name the choices on its work product.

Find the point in the deliverable where a number changed, when your numbers show one. Say what the deliverable does at that point.

Compare the deliverable with a deliverable on the other side of the median. Name the parts that differ.

Write the parts that explain the number in your comment on the task. Write it also when the cause is unclear. Say then what you checked.

## 4. Judge whether the finding is real

A finding is real when the difference is larger than the noise. Compare the difference with how much the number moves from deliverable to deliverable.

Ask this question: does the same part explain the result of more than one deliverable? A part that appears on one deliverable only can be chance.

Ask a second question: is there a different cause? A deliverable can differ in its time, its subject or its age. Rule each one out.

A finding from readings is a hypothesis until it has 5 deliverables on each side.

You judge. Write in the reason why you judge the finding real.

Cite the deliverables and the figures in the reason. Give the median, the readings and the dates.

When you judge the finding is noise, change nothing. Say so in the review.

## 5. Read what the team tried before you change

Read what the team tried before you change a skill, a routine or the plan.

Read the tests with `list_experiments`, running and decided. Read the hypotheses with `list_hypotheses`, the decided ones too. Read the earlier changes and their reasons with `read_progress`.

When the team already tried the change and it lost, do not make it again. When a test of it is still open, wait for the test.

## 6. Change the smallest thing that holds the finding

Your charter is yours. When you learn a better way to do your part, change it and give the reason.

To change it, call `change_charter`. Give the reason, and the 1 part that changes.

When the prompt cuts your charter, shorten it.

Change one thing for each finding. Then the next result tells you which change caused it.

When you lead the team, record changes to repeatable methods in the relevant team skill. Respect the rules for changing skills.

When you do not lead the team, change only the method of your own work. Change the step that the finding is about, with `edit_skill`, `write_skill` or `update_routine`. Read `list_skills` and the current version with `get_skill` first. `edit_skill` changes 1 part of 1 file. `get_skill` gives `SKILL.md`. Give `path` to read each other file, because `write_skill` takes every file of the skill. Only the lead changes the plan with `write_plan`.

A result can show how 1 stage does its work. That finding changes the skill of that stage, in the section for how this team does the stage. Change the skill before the next piece goes through the stage. The plan and the reference documents never take it. When a finding comes back, replace the earlier wording in the skill.

When one fault comes back, change the skill step or the routine that let the fault through. Say which line you changed.

Give the reason with each change. Cite the deliverables and the figures.

Link each change to the hypothesis, the goal or the test it comes from. `write_skill`, `edit_skill`, `update_routine`, `write_plan` and `hire_agent` each take `hypothesisId`, `goalId` and `experimentId`. Give the id of each one that is a reason for the change.

The boss sees each linked change under "Decisions from results". The change of the north star's measure after it shows there too.

When no hypothesis states the belief behind a change, propose one with `propose_hypothesis` first. Then link the change to it.

Leave the ids out only when no hypothesis, goal or test is a reason for the change.

## 7. Test the change

When your function tests, start a test of the change with `start_experiment`. Give half the new work each value. Leave everything else the same. Follow the testing-two-values-of-a-choice skill.

When your function does not test, compare the next settled deliverables with the median before the change.

Read the result of the test before you change the same thing again. Two changes to one thing at once hide the cause of the result.
