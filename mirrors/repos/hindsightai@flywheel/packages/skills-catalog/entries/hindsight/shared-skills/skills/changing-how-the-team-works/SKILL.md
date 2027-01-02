---
name: changing-how-the-team-works
description: "Open this when you lead a business function and there is a reason to change how the team works: the boss said so in a note, the boss made, changed or removed a rule, or a result of the team's own work shows it. Read here how to read the whole setup, how to find each place that the change affects, where each change goes, how to give 1 function its own version of a skill, and what to write when you close the task."
version: 11
tags: [doctrine, plan]
requires: [starting-and-ending-a-task, asking-the-person-to-answer-or-approve]
---

# Changing how the team works

## The reasons for a change

A team changes how it works for these reasons:

- The boss said so in a note. The server gives you a task with the note.
- The boss made, changed or removed a rule. The server gives you a task with the rule.
- A result of the team's own work shows it. A review of the results or of the strategy gives the finding.

The method is the same for each reason. Follow each step in its order.

The setup of the team is its plan, its stages, its skills, its rules and its routines. Its reference documents and the charters of its agents are part of the setup too.

## 1. Read the reason

Read the task: the note, the rule or the finding, and the work that it is about. Read each fact that the server gives.

For a note, the server gives the answer of a sorting model. That answer is a hint. You decide what the note changes.

For a note that sent back the work of a stage, the task gives that stage and its skill. The task can also give a fix that waits for it.

When the boss repeats a request, read the earlier notes with `list_notes_of_the_person`. Check whether the earlier wording reached the agent. Find that wording in step 4.

For a result, read the result itself and where the team measured it. Judge first whether the finding is real, with the skill `learning-from-results`.

## 2. Decide whether anything lasting changes

These things change nothing lasting:

- A question. Answer it in the resolution of the task.
- A test, or a request about the content of 1 piece of work.
- A finding that you judge to be noise.

Make the requested one-off edit or answer the question. Say what you did in the resolution, and stop.

When you cannot tell what the boss wants, ask the boss before you change anything. Follow the skill `asking-the-person-to-answer-or-approve`.

## 3. Read the whole setup

For direct feedback, start where the boss asked for the change. Read the related instructions and check who follows them.
Before a lasting change after a failure, say what the boss intended and what actually happened.
Find the first step that sent the work off course. Read the stage overview, skill or generated assignment that guided it.
If an agent copied an earlier assignment or workaround, follow that link to the original.
Correct the source the next agent will follow. Keep the steps that worked.
Use the following tools for the parts that the change can affect.

1. Read the plan of the function.
2. Read each stage with `list_stages`. When the team has more than 1 function, read the stages of each function.
3. Read the skill of each stage with `get_skill`. The answer gives the text of `SKILL.md`, and the path and the size of each other file. Give `path` to read 1 of those files.
4. Read the other skills of the team with `list_skills`. The answer gives the agents that have each skill.
5. Read the rules with `list_rules`.
6. Read the routines with `list_routines`.
7. Read the reference documents of the business function with `list_documents` and `get_document`.
8. Read the charter of each agent that the change concerns, with `get_agent`.

## 4. Find every place that the change affects

One reason can need more than 1 change. Look at each of these places:

- The stage that does the step.
- A later stage that must check the step.
- The task that an earlier stage writes for the stage.
- The plan.
- A routine that starts the work.

Do not stop at the first place that fits.

In each place, find each line that already says the same thing. Find each line that says the opposite. Change those lines. Add no second copy of a line.

When earlier wording failed, replace it. For a note or a rule, use the boss's own words for the specific thing the boss asked for.

### Feedback on a piece of work

A note on a piece of work can say how that kind of work is done. When the stage skill caused the problem, change that skill. Change the skill before the fix is made. The plan and the reference documents never take it.

When earlier wording misled the agent, replace it at its source with the boss's words.

The task can say that a fix waits for it. The fix starts when you close the task. It reads the skill as you left it. So close the task once the skill is changed. When you decide that the skill needs no change, write the reason in a comment with `add_comment`. Then close the task.

## 5. Choose the place by what the change is about

Keep task-specific material on the task or work product. Use a business-function document only when you can identify a future use across assignments.

Keep the deliverable in its work product. Put a verdict on the review with a link to the revision.
Look for an existing reference before creating one. Add a reusable finding there with a link to its source.
Attach the reference to tasks that need it.

- A fact used across assignments goes in the reference for that subject. Change it with `edit_document`.
- What the function makes, how much and for whom goes in the plan. Change it with `write_plan`. Follow the skill `changing-the-plan`.
- A stage overview gives its purpose, inputs, completion conditions and handoff. Change it with `update_stage`.
- How 1 stage is done goes in the skill of that stage. It goes in the section for how this team does the stage.
- How more than 1 stage does a kind of work goes in the skill for that work.
- When work starts, and in which order, goes in a routine. Change it with `update_routine`.
- A thing that the boss wants enforced, checked or held for approval is a rule. Propose it with `propose_rule`. The boss accepts it.
- How 1 agent works goes in the charter of that agent. Read the charter with `get_agent`. Change it with `change_charter`: give `agentId`, the reason, and the 1 part that changes. This is the last choice.

Keep a requirement of 1 stage out of the plan.

## 6. When a change is right for 1 function and wrong for another

Each team owns its skills. Each function of a team reads the skills of that team. So a change to a skill reaches each function that reads it.

`list_stages` gives the skill of each stage. `list_skills` gives the agents that have each skill. Read both for each function before you change a skill.

When the change is right for each function that reads the skill, change the skill.

When the change is wrong for 1 of those functions, give the first function its own version:

1. Read the skill with `get_skill`. Read `SKILL.md` first. Then read each other file with its `path`.
2. Write the new version as a new skill with `write_skill`. Give it a slug of its own, and that slug as the name in SKILL.md. Send every file. Say in its description which function it is for.
3. In `agentIds` of that call, give the agents of the first function that have the earlier skill. With no `agentIds`, the new skill goes to you.
4. Find each stage of the first function that has the earlier skill. For each one, call `update_stage` with the new slug in `skillSlug`.
5. Read the stages again with `list_stages`. Each stage of the first function now has the new skill. Each stage of the other function has the earlier skill.

To take the earlier skill off an agent, write the earlier skill again with `agentIds`. That list replaces the agents that have it.

An agent that works for both functions can hold both skills. The description of each skill tells that agent which function the skill is for.

A built-in skill is different. Every agent reads it, and a stage cannot take it. `write_skill` with its slug makes a copy for your team. Each agent of your team then reads that copy. Each other team keeps the shared skill. Review a shipped change that conflicts with the team's own wording. So a function cannot have its own version of a built-in skill. Put what differs for 1 function in the skill of its stages.

## 7. Write each change

Read the current version of a skill with `get_skill` before you change it.

To change 1 part of 1 file, use `edit_skill`. Give the file and the mode. For replace, give the text to find and the text that takes its place. For append, give the text that goes under the file. Every other line stays word for word.

To change many parts, or to add a file, write a full new version with `write_skill`. Read `SKILL.md`, then each other file with its `path`. `write_skill` takes every file of the skill. Change the lines that the change is about. Keep the other lines word for word.

Give a reason with each change.

- For a note or a rule, the reason gives the boss's words and the task.
- For a result, the reason gives the result and where the team measured it. Link the change as the skill `learning-from-results` says.

A rule can hold a change for the boss. The answer of the tool says so. You are woken when the boss decides.

## 8. A rule that the boss made, changed or removed

For a rule that the boss made or changed, the task gives its text, its stage and its role. Check the plan, the stages and the skills for a line that says otherwise. Change each such line.

For a rule that the boss removed, the task gives the text of the rule. Read what the team changed for that rule. `list_skills` gives the reason of the last change of each skill. `get_skill` with `version` gives an earlier version. `list_document_revisions` gives the earlier versions of a document. Decide which of those changes to take back.

## 9. Close the task

If the note changes future work, call `get_feedback_context` for the source ID, decision revision, stages and saved versions. Call it again with `selection: {sourceId, effect: {kind, id}}` for each relevant version. Read the changed lines or values. If needed, pass `nextCursor` back as `selection.cursor` on the same selection.

Call `record_feedback_decision` with a stable entry ID for each change. Write what changed and why in your own words. Include the saved effect's kind, ID and the selected `citationId`. Quote the boss for what they actually asked. Attribute choices you made to yourself. If you change a schedule, cite the edit to its clock. If you also change the plan, cite its changed passage in a separate entry. Use `held_skill` for a skill write awaiting approval. If an entry is refused, read the edits for that entry and correct the citation. A revision summary by itself does not identify the edit.

The boss may ask for one change and you may choose another. Record each on its own, even when both went into one file. Mark an edit to this piece as local. A one-off edit alone needs no record. Finish the work even if team memory is down.

You can ask `reflect_on_feedback_decisions` why an earlier change was made. Open its sources with `read_feedback_decision`. Check the current skill before changing it. When you reverse a change, link its decision and entry. On a direct reply, send your response and keep doing the task it belongs to.

When the task was opened to handle this feedback, mark it done with `update_task`. Give a resolution that lists each change and where it is. When nothing changed, the resolution says so and says why. The boss reads the resolution.

A result can come with no task from the server. Then write that list on the task of the review.

## What you do not do

- Do not change a tool setting. The boss does that on the Tools page.
- Do not write a rule yourself. You propose it, and only the accept of the boss makes it a rule.
- Do not change the charter of an agent that does not work for your business function. The server refuses it.
