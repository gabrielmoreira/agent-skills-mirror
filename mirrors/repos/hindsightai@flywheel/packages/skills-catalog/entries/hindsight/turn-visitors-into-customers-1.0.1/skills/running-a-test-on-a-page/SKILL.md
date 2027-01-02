---
name: running-a-test-on-a-page
description: "Open this when you design a test of 2 versions with 1 number that decides. Read here how long to run the test, and when a result is a result."
version: 3
tags: [solution, experiment]
---

# Running an experiment

A test is a question with two answers and one number that chooses between them. If you cannot write those three things down before the test starts, the test has no result to read.

## The four things a test needs before it starts

**The question.** One sentence, about one change, on one page.

**The two arms.** What a visitor sees in each. They differ in one thing. Two differences give a result nobody can act on, because you will not know which one did it.

**The number that decides it.** One. A test with two numbers can end with each arm winning one, and then a person decides on taste and the test was theatre.

**How long it runs.** Set the end before the start. A test that runs until it looks good is a test that reports the best moment it passed through.

## Choosing where to test

Test where the most people leave. A change on a page few people reach cannot move a number enough to be read.

Test one page at a time. Two tests on one page cannot be told apart afterwards.

## Before it reaches live traffic

Check that both arms record the event the test is decided on. An arm that records nothing loses every test.

Check the split. An uneven split is not wrong, but the reading has to allow for it, so it has to be known.

Check that nothing else changed on the page while the test runs. A change shipped mid-test ends the test.

## Reading the result

Wait for the window to close. A number that is still moving is not a result. Looking early and acting early is the most common way a test produces a wrong answer with confidence.

Say how many visitors each arm got. A difference between two small numbers is a difference between two small numbers.

Say what the result does not tell you. A test on one page says nothing about another page, and a test run in one week says nothing about a different season.

## When a test changes nothing

Write it down anyway, as a result. A change that does nothing is worth knowing: it stops the same idea coming back next quarter, and it is the cheapest thing this work produces.

A test that could not be read, because the window was too short or the arms recorded differently, is not a result. Say that it failed and why, and run it again or drop it.

## Who decides

You say which arm won, how strongly, and what you recommend. The rules say whether the boss decides what stays on the site.

## The record

Every test leaves a block in the record: the question, the arms, the number, the window, the counts, the winner and what you learned. Include the tests that changed nothing and the tests that failed to run.
