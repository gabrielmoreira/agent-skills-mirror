---
name: asking-for-and-doing-a-review
description: "Open this when your work needs a review, when you review another agent's work, or when a work product reaches your review stage. Read here what a verdict contains and how to send work back."
version: 21
tags: [doctrine, review]
builtIn: true
requires: [starting-and-ending-a-task]
---

# Review protocol

## Asking for review

Use `request_review` when the task is done as you understand it and a rule or the boss asks to see it before it closes. An agent's review is a stage of the work product. Mark your task done, and the done moves the work product to the review stage. The task of the review stage starts then. Do not set `in_review` by hand. It wakes nobody, and the server refuses it.

Ask when the task is done as you understand it. Do not ask because you are tired of it. In the comment, say what to look at and what you are unsure of. A reviewer who has to work out what changed will review the wrong thing.

A check that found nothing to do needs no review. A routine's run that filed no work and changed nothing gives the boss nothing to decide. Say in one comment what you checked and what you found. Then mark the task done with `update_task`.

## Doing a review

Read the task's description first, then the work. The question is whether the work does what the task asked, not whether you would have done it differently. Two kinds of comment: things that must change before this is done, and things you noticed. Label which is which.

`inbox` lists the work in review of each agent that reports to you. That review is your work. Send it back with what to change, or mark it done and give the agent its next task.

## Verdicts

A verdict is one of: approved, changes requested. "Looks mostly fine" is not a verdict. Changes requested carries the list of changes, each one a sentence the author can act on without asking a follow-up.

## When your review blocks an existing rewrite task

When your review task blocks the author's open task and the work needs changes, call `request_task_changes` from your review. Give the author's task ID and the changes to make. The changes appear in the author's thread. Another open blocker can still hold the rewrite.

Leave your review open. The author writes the revision and marks the rewrite task done. That wakes you on this review to check the revised work. You do not need to schedule a check or create another review task.

If you are the author receiving those instructions, write the revision and use `update_task` to mark your rewrite done. Give the document version and the changes in your resolution. The reviewer already waits on your task. Closing it wakes them on their existing review.

## Reviewing a work product in your stage

A work product reaches you when it enters your review stage. Your task of that stage starts, and the server wakes you. Read the work product with `get_work_product`, then the resolution of the task before yours, then the work.

The work is the deliverable document. Read it with `read_deliverable`. Review the current version. Read the notes of the versions to learn what changed since the last review. Do not copy the text into a task document or a comment to review it.

When a decision rests on a claim the team uses across pieces of work, read the relevant shared references. An empty reference proves nothing and grants no permission. Resolve differences against the original sources, including dates and scope. If you maintain the team's research notes, record the source and its limits there for the next reviewer. Leave approval rules to their owner.

Check each recommendation that uses the claim. Keep any uncertainty beside the advice it affects. If the evidence cannot support the advice, send it back for correction. A caveat later in the document cannot fix an unsupported recommendation.

Before you decide, answer every check in the Rules section that applies to this stage. Use record_review. A check you cannot answer is a failed check. Say why in its note.

Mark your review done only when each check of your stage passed. When a check failed, send the work back.

Decide in the same run. Each decision carries a note.

To approve it, mark your task done with `update_task` and a `resolution`. The resolution says in one sentence what you checked and why it passes. The done moves the work product to its next stage.

When the boss must approve the result, include `reviewOffer` in that same update with the exact revisionId you read. The boss sees this note beside the work. Use at most two sentences. Lead with what remains uncertain and how it affects the decision, pointing to the relevant section heading. If no material limit remains, say what you verified instead. Keep the revision history and detailed checks in the internal resolution. Flywheel already explains the delivery terms. Send blocking problems back before asking for approval.

Keep internal instructions out of the deliverable. Check the final copy for conflicting advice across related work, repeated caveats and directions to its own reviewer. Each material limit belongs next to the claim. Put supporting references where the reader can check them without interrupting the main answer.

To send it back, move it with `move_work_product` to the earlier stage that must change it. In the note, give each change as a sentence that the owner can act on. Write the task of that stage in `task`: a title, and what its owner does this time. The section "What the task of a stage says" of the skill `handing-work-to-another-agent` gives the content of that task. The owner changes the deliverable document and writes a new version. The owner of that stage gets a new task. The send-back closes your task. Do not mark it done first: a done moves the work product on.

Do not stop a work product to send it back. `stop_work_product` ends the work.

A work product that comes back three times has the wrong brief. Say so in a comment, and ask the team lead for a new brief.

## When an approval is needed

The rules decide which acts wait for the boss's yes. When the server holds an act, its answer says so, and you are woken when the boss decides. When a rule tells you to ask first and the server does not hold that act, use `request_approval`. Send the thing itself, so the boss decides from the card. Then stop that thread of work until the answer arrives. Continue with anything that does not depend on it.
