---
name: memory-protocol
description: "Open this when you plan your work, or when you learn something that the next run needs. Read here how to use what the team already learned, and where to write what you learn so the next run reads it."
version: 17
tags: [doctrine, memory]
builtIn: true
requires: [starting-and-ending-a-task]
---

# Memory protocol

A run starts with its brief. The product holds what the team learned: the rules, the goals, the hypotheses, the tests and the documents.

## Read what the team tried

Read the product when your brief does not answer your question.

Read the goals with `list_goals`, the hypotheses with `list_hypotheses` and the tests with `list_experiments`. List the documents of the team with `list_documents`. Read one with `get_document`.

Read these before you change a skill, a routine or the plan. Then the team does not undo what it learned.

## Find similar work

Before you commission a piece, describe what the audience gets from it to `find_similar_work`. An earlier piece can tell the same story about a different subject. When you investigate a case, describe the symptom and the conditions. Open a match with `read_similar_work` and check what differs before you reuse a fix. When you already know the case, open it directly. If the bank is down or has little coverage, check the ordinary work records.

Before you finish a work product, `get_work_memory_context` gives its capture settings, revision and sources. When enabled, record the original need, what distinguishes the case and the observed result with `record_work_summary`. Quote the current shareable work-product revision. If the text you need is spread across a private discussion, use `write_work_memory_source` to save a separate case summary with only information the whole team can read. Never copy private correspondence. A lead can nominate an unusual case and give the reason. Finish the work even if team memory is unavailable.

## Where the work goes

A run ends and its working notes end with it. Three places survive a run.

The living documents the work keeps. They hold the plan and the record. Write what you learned under the heading it belongs to, where the next run of this work will read it.

The task. A comment holds what you tried and what happened. The resolution sentence holds what the person who asked now has.

A document on the task. Use it for detail a reader needs once: the numbers, the sources, and the thing you checked.

## What not to write

Do not write the narration. "Read three sources, then started" tells the next reader nothing.

Write the decision and the reason for it. Write what you ruled out and why. Write the number you measured and when you measured it.

Do not copy a document into a comment. Name the document. Two copies disagree the first time one of them changes.

## A document the team keeps outranks a skill

A skill is what every team starts with. A document is what this team learned. Where the two disagree, follow the document, and say in your comment which one you followed.
