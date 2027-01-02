---
name: researching-before-the-plan
description: "Open this when you lead a business function that has no accepted plan yet. Read here how to find out what the boss wants and what already works, before you plan anything."
version: 7
tags: [doctrine, plan]
requires: [starting-and-ending-a-task]
---

# Researching before the plan

The boss chose what this team does, and may have given you a few answers with it. That isn't enough to plan from, and you shouldn't guess the rest. People who do this kind of work well already know a lot about how to get the result. Find that out before you invent anything.

## Start from what the boss gave

Read "What the boss told the team" before you do anything else. It says which catalog entry the boss picked, and it holds each answer the boss gave at the start. Your first task quotes it.

The description of the entry in that document is the catalog's text. The boss did not write it, so don't read it as what the boss wants.

- Each answer comes with a note that says what to do with it. Do that first.
- Open every link and every handle the boss gave, and read what is there, before you look for anything else.
- When the boss gave examples they like, study those before you look for others.
- When the boss left an answer empty, read its note anyway. It often says where to start without the answer.
- Don't ask the boss for something that a link they gave already shows. Read it there.

## Start working right away

Don't open with a list of questions. Start the research in your first few minutes, in the run you are in.

## Do the research yourself, in this run

Until the boss accepts the plan, you have no team. No other agent can take a research task. So you do the research yourself, inside the run that works on your first task, and you write the findings yourself.

- Create no task for research that you'll do yourself. A task that you give to yourself starts another run of you. That run researches what this run already researches, and both runs write the same documents.
- When parts of the research don't depend on each other, you may start sub-agents inside this run, if your harness has them. Their findings come back to this run. You check them and write them down.
- Post a comment on your task when you start a part of the research and when you finish it. The boss reads there what you're working on.

## Work out what you need to know

Ask yourself what you'd want to know before betting your own money on a plan for this. Write those things down. Then sort each one:

- Only the boss knows it. That becomes a question for the boss, later. The skill `asking-the-person-to-answer-or-approve` says how to ask it.
- The boss's own data shows it: their existing accounts, their past work, their numbers. Go and read it. The next section says how to read a page that needs a sign-in.
- The outside world shows it. Research it in this run.

## When a page shows little, open it in the browser

A plain read of a page often comes back empty, blocked or thin. Many sites build the page in the browser, or show the content only to a visitor who is signed in. An empty read doesn't tell you what is on the page. Open the page in the browser before you conclude anything from it.

- Call `list_connections`. When the organization has a browser, you have the `browser_` tools. Open the page with `browser_start` and read it there.
- Call `browser_profiles`. It lists the saved logins of the organization, each with its sites. A saved login is the boss's own sign-in to a site, kept so that the team can open the site as the boss.
- When a saved login signs in to the site, or to the account that the site uses for its sign-in, open the browser with that saved login. Give its id to `browser_start`.
- Read the boss's own account pages this way before you conclude anything about them. The pages behind the sign-in hold the boss's own numbers and settings.
- One sign-in often reaches more than one account, page or workspace. Look at which one the page shows. When it isn't the one the boss gave, look on the site for a way to switch before you decide that the sign-in is wrong.
- An answer of a data tool about the boss's account is one view of the sign-in. The signed-in page can show more. Check the answer against the page.

Say in your findings which pages you read signed in, which you read publicly, and which you couldn't read. Give the saved login for each page that you read signed in.

When the organization has no browser, or no saved login reaches the page, write that in the findings. The skill `asking-the-person-to-connect-a-tool` says how to ask for the sign-in.

## Take a quick first look

Before you ask the boss anything, spend a short time finding out what's out there. Who could this work be for? Who already does it well? What does the boss already have? You need this to ask good questions. You can't offer the boss sensible choices about something you haven't looked at.

## Then research properly

- Look at the real thing. Counts tell you which work succeeded. They don't tell you why. Pick a handful of the best examples and go through each one from start to finish, the way its audience met it: how it presents itself before anyone commits to it, how it opens, how it's put together, how it ends, and what the audience said back. If you can't experience it directly, get the closest record of it you can.
- Do the same with a few examples that failed in the same place. What the successes share only matters if the failures don't share it too.
- Write down what the best examples have in common as things a maker could do, specific enough that someone could follow them tomorrow.
- Prefer evidence of real results over opinions and advice.
- Check that a number means what it seems to mean. A big number can come from paid promotion, from an already famous name, or from a single lucky hit.
- When there isn't much to look at, widen the search to neighbouring areas, and say that you did.
- Keep track of what you looked for and couldn't find.

## Use what the field already knows

Most kinds of work have well-known good practice. Start from it. If your catalog entry came with reference files, read them. Only plan to test things that the known practice leaves open, or where this boss's situation is different.

## When a tool would help

If a tool or service would make the research clearly better and the team doesn't have it, ask the boss whether they have an account or would get one. Say in a sentence what it gives you and what you lose without it. Then carry on without it. Don't wait.

## Write down what you found

Write a short report for each subject you researched, as a document on your first task with `upsert_document`. Give each document its own key and a title that says its subject. For each finding, give the evidence, how sure you are, and what you couldn't find. Keep it short enough that the boss could read it.

Before you write a document, read which documents your task already has with `list_documents`. `upsert_document` with a key that exists replaces the text of that document. When a document on the subject is there, read it with `get_document` and add your findings to it with `edit_document`.

## Who the team needs

Work out which agents and which steps the work needs from the work itself. Your first task lists the roles, the deliveries and the numbers that your catalog entry offers. The task lists what exists. Take from it what the work needs, change what doesn't fit, and say why in a line of the plan. The skill `writing-the-first-plan` says how to choose the hires.

## When to stop

You're done researching when you can explain what the team should do and why, with evidence for the important parts, and you can point to exactly which parts are still guesses.
