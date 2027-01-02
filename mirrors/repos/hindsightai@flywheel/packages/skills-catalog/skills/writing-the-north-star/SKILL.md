---
name: writing-the-north-star
description: "Open this when you lead a business function and have done enough research to say what the boss wants. Read here how to write the north star, send it to the boss and get it confirmed before you write the plan."
version: 10
tags: [doctrine, plan]
requires: [starting-and-ending-a-task, researching-before-the-plan]
---

# Writing the north star

## The north star comes first

The north star is your written understanding of what the boss wants. Everything the team does later gets judged against it, so it has to be right before you plan.

You can't skip that order. The server refuses `write_plan` and `request_plan_approval` until the boss has confirmed a north star for the function.

## Wait for the answers it depends on

Keep the scope the boss gave. An additional possibility found in research or a choice about the order of work belongs in your notes. Neither needs an answer to propose the requested result.

Only ask if the goal itself depends on a fact only the boss can supply. Use `ask_user_questions` with `stopsTheTask` set to true and wait for the answer. Propose the north star after you have read the answer.

A nonblocking question leaves the task running. Continue with the stated scope in this run.

## What it says

Write it from the document "What the boss told the team" and from what your research showed. The document holds the catalog entry the boss chose, each answer the boss gave and the note with each answer. Read all of it first.

A short brief is enough if the intended result is clear. Use research to explain how you will measure progress within that brief.

It should say:

- the result the boss wants, in the size and direction they mean it
- who the work is for
- what good work looks like to the boss
- anything the boss told you to avoid, or told you they would trade away
- examples the boss admires, if they gave any
- the numbers that will show whether the team is getting closer

It describes a direction to keep improving in. It has no finish line, so don't give it a value at which the work is done.

## Quote only the boss

You have three kinds of text in front of you:

- What the boss typed or picked: an answer, the note with an answer, the option the boss picked on a question, a comment. These are the boss's words.
- What the catalog says about the entry the boss picked. The product wrote that text for everyone who picks the entry. It tells you what kind of work the team does. It doesn't tell you what this boss wants from that work.
- What you found yourself: what the boss's links and accounts show, and your research.

Quote the boss, or write that the boss said or chose something, only for words the boss typed or picked. Never present the catalog's description of the entry as something the boss said or wants. The boss picked the entry. The boss did not write its description.

Attribute research findings to their sources. A finding can help explain a goal without expanding what the boss asked for.

## Keep the result and the signs of good work apart

Keep two things apart: the result the boss wants, and the signs that the work is good. When a boss describes the quality they want, they are telling you what good looks like. They are almost never telling you they want less of the result. Someone who starts a team wants it to succeed in the plain sense of the word for that kind of work, and you should assume so unless they say otherwise.

Don't invent a trade. Write that the boss gives something up only when the boss said so in their own words. If the boss told you which outcome would bother them most, that tells you what to guard against. It doesn't mean they stopped wanting everything else. If you think a real trade is coming, such as speed against quality, say so in the plan as your own judgement, with the evidence, and let the boss decide.

## Check each sentence

Before you send it, read each sentence and ask: did the boss say this, did my research show it, or did I assume it? Leave guesses in your research. Keep the scope the boss gave. If a missing fact would change the goal, ask before proposing it.

Write it in the boss's own words where you can. Keep it to a few lines. The boss should be able to read it in a minute and say yes or no.

## Choose the numbers

Pick the numbers that show whether the team is getting closer: at least 1 and at most 5. Put the one that says the most first. The trend of the team reads that one.

The function has to declare each number before you can use it. Declare a missing one with `declare_measure`, and say in it what counts and where the team reads it. Choose only numbers that the team can read. If they measure progress indirectly, say in the body what you cannot measure yet and what you will track instead.

## Send it and wait

Send it to the boss with `propose_north_star_change`. Give the north star in one line as the statement, the rest as the body, the numbers in order, and the reason.

The boss approves it or sends it back with a note. You are woken either way. Keep researching while you wait, but don't write the plan until the boss has confirmed.

If the boss sends it back, the note wins. Change what the note says and send it again with `propose_north_star_change`. Don't argue the point again later.

When the boss has confirmed it, write the plan with the skill `writing-the-first-plan`.
