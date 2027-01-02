---
name: testing-two-values-of-a-choice
description: "Open this when your team must find out which of 2 values of 1 choice moves a measure more. Read here how to run both values at once, compare the medians, and record the result on the hypothesis."
version: 9
tags: [doctrine, numbers, plan]
builtIn: true
requires: [starting-and-ending-a-task, metrics-and-ledger]
---

# Testing a strategy

Test a choice when you do not know which value gets the better number. Do not guess. Run both values at the same time and compare them.

The team lead runs the test and writes the result. The agent that makes a deliverable sets its choices. The agent that reads the numbers records them.

## 1. Pick one choice and two values

Pick one choice field of your deliverable type. The server copies the choice fields onto each reading. A field that is not a choice gives no median. Pick two values of it.

Pick the number the test must move. Use a number your function reports.

Decide how many deliverables each side needs before the test starts. Read the daily points from `read_progress` first. When the number changes a lot from one deliverable to the next, each side needs more deliverables.

Decide the two values, the number, the first day, the last day and the count each side needs.

Start the test with `start_experiment`. Give the question from the plan, the choice field, the two values, the number, what you expect and the review day. Give `hypothesisId` when the test tests a hypothesis of the function.

## 2. Run the two values at the same time

Compare two values that run at the same time. A comparison of before and after reads every change in the outside world as an effect of the choice.

When the choice is to change work that already exists, give one value to the pieces you change now. Give the other value to the pieces you change after the review.

Give each value the same share of the new work. Change value on each deliverable. Do not give one value the better days.

Keep everything else the same. Do not change the other choices. Do not change the times the work goes out. Do not change the amount of work. Do not change another part of the plan while the test runs. If something else must change, stop the test. Start it again after the change.

## 3. Set the value on each deliverable

Set the choice field on the work product before it goes out, with `update_work_product`. The server copies the choices onto each reading. A deliverable with no value in the field does not count.

## 4. Record a reading per deliverable

Record each reading with `record_reading`. Give the deliverable's work product.

Read each deliverable at the same age. A number grows after the deliverable goes out. A comparison of an old deliverable with a new one compares their age, and not the choice.

## 5. Compare the medians and the sample sizes

Read the medians with `list_experiments`. It gives each test of your function, running and decided. It counts from the day the test started.

Each test gives one median per value and its sample size. The sample size is the count of deliverables behind that median. The server counts the newest reading of each deliverable once.

The server gives a median and a count. It gives no other statistic. Do not calculate one and report it as the server's.

## 6. Call the result only when each side has enough

The test is open while either side has fewer deliverables than the count you decided in step 1.

A median over few readings moves when one reading changes. Ask this question: if the best deliverable on the higher side had gone out on the other side, would the order of the medians change? If it would, the result is not settled. Run the test longer.

Call it a tie when the two medians are close and the sample sizes are large. A tie is a result. Keep the value that costs less work.

When the sample sizes of the two sides are far apart, say so with the result.

## 7. Record the result on the hypothesis

On the review day, the server opens a task that starts with "Decide the test". The team lead decides with `decide_experiment`. Then the lead records the result on the hypothesis, with its decision.

- Give `kept` when one value won. Give `kept` with `value`: the value that won. Give `dropped` when neither value won, and keep the work as it was. Give `extended` with a new review day when a side has too few deliverables.
- Write the two medians, the two sample sizes and the dates in the result.
- Call `decide_hypothesis` for the hypothesis the test tests. Give `held` when the value it expected won. Give `failed` when it did not. Give the decision with its numbers. An extended test decides no hypothesis yet.
- The boss reads the decision and its reason. Follow the section "Text that the boss reads" of the skill `writing-for-a-reader`.
- Change the routine or the skill that sets the choice, so the team uses the value that won. Remove the value that lost.
- When the plan names the test as a thing nobody has confirmed, revise the plan with `write_plan`.
- Start the next test when there is one.

Give the reason. The reason names the choice, the two values, the two medians, the two sample sizes and the dates.

When you are not the lead, write the medians and the sample sizes on the review task. Tell the lead.

Read the number again after the change. If it gets worse, change the routine or the skill back to the earlier value. Give that reason.

## 8. Propose a rule only when the boss must decide

The result of a test goes on the hypothesis and into the work. It is a method. Do not propose it as a rule.

Propose a rule only when the value that won needs an act that only the boss can allow. Use `propose_rule`. Give the medians and the sample sizes as the reason.
