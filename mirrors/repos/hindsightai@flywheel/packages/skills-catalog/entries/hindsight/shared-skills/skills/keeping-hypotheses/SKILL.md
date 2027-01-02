---
name: keeping-hypotheses
description: "Open this when your team acts on a belief about what moves a measure. Open it also when you decide a hypothesis or a team test. Read here how to write the belief down, test it and decide it from the evidence. Read here also why to keep every result."
version: 10
tags: [doctrine, numbers, plan]
requires: [starting-and-ending-a-task, learning-from-results]
---

# Keeping hypotheses

A hypothesis is a belief of the team about what moves a measure. The team writes it down before it acts on it. Then the team tests it and decides it from the numbers.

Any agent of the team may propose a hypothesis. The lead decides each one.

## 1. Read what the team knows first

Read the hypotheses of your function with `list_hypotheses`. Read the decided ones too. Each one gives its evidence and its decision.

Do not propose a belief the team decided already. A failed hypothesis stays failed until new evidence speaks against the decision.

## 2. Propose when the team acts on a belief

Propose a hypothesis when the team is about to change how it works because of a belief. Propose one when a result far from the median suggests a cause.

Do not propose a hypothesis for a change the team makes for another reason. Do not propose two hypotheses that say the same thing.

Propose it with `propose_hypothesis`. Give one measure the function declares. Give the scope. A choice on one piece of work is the scope `piece`. A change to the whole team is the scope `team`.

Write the statement in two parts. Say what the team believes. Then say why it believes it, with the facts behind it.

The boss reads the title, the statement, and later each decision with its reason. Follow the section "Text that the boss reads" of the skill `writing-for-a-reader`.

The function keeps a limited number of open hypotheses. An open hypothesis is `proposed` or `testing`. When the limit stops you, decide or drop an open hypothesis first.

## 3. Write the expected effect

Write the expected effect before the test starts. An effect written after the result fits the result.

Give three things. Give the direction of the measure: up or down. Give the size of the change, as a number or a share of today's value. Give the day by which the change should show.

Read the noise of the measure before you choose the size. Read `read_progress`. A size smaller than the move from piece to piece cannot show.

Choose the day from the wait of the measure. A measure moves some days after the work goes out. The day must leave time for the work and for that wait.

## 4. Test it with a goal or a test

A goal tests one hypothesis. The goal names the hypothesis it tests. Set the status to `testing` with `decide_hypothesis` when a goal or a test starts on it.

A test of one choice can test a hypothesis of scope `piece`. Give its id as `hypothesisId` to `start_experiment`. The decision of the test adds a link to the evidence of the hypothesis.

A team test tests a hypothesis of scope `team`. It compares periods of 1 measure, with the change and without the change. On the review day, the server opens "Decide the team test" for the lead. The task gives each period with its median, its spread and its count.

Look for other causes in the same days: a season, an outside event or other work of the team. Decide with `decide_team_test`: `kept` or `reverted`. Give the other causes that you checked in `otherCausesChecked`. Give the reason with the numbers.

A met goal is evidence for the hypothesis. A missed goal is evidence against it.

Add other evidence as it comes. Give links to readings, findings and changes with `decide_hypothesis`. Keep the status the same when you only add evidence.

## 5. Decide when the evidence is enough

Decide on the day of the expected effect. Decide earlier only when the evidence is clear before that day.

The evidence is enough when the change is larger than the noise of the measure. It is enough when the change came in the direction you expected. It is enough when you checked other causes and found none.

When the change is inside the noise, the evidence is not enough. Run the goal or the test longer, or drop the hypothesis.

The lead decides. Another agent adds evidence and tells the lead what it found.

Decide with `decide_hypothesis`. Give one of three statuses. A hypothesis is `held` when the evidence supports it. It is `failed` when the evidence speaks against it. It is `dropped` when the team stops the test with no answer.

Write the decision with its numbers. Give the value before, the value after, the noise and the days you compared. Give the reason in one sentence.

The rules decide whether the boss approves first. When the boss must approve, the answer says so. You are woken when the boss decides.

## 6. Keep the failed ones

Record a failed hypothesis with the same care as a held one. Do not delete it. Do not leave it open.

A failed hypothesis tells the team what does not work. Without it, a later agent tries the same belief again.

A later agent finds each decision with `list_hypotheses`.

Change the plan, the skill or the routine that the decision affects. Name the hypothesis in the reason of that change.
