---
name: clarify
description: Turn a rough request into an agreed goal and done-check before work starts.
disable-model-invocation: true
compatibility: Works best with a question tool (AskUserQuestion or the harness's equivalent). Hands off to the feature-design, design, diagnose, and implement skills from the same plugin.
---

# Clarify

Turn a rough request into an agreed **brief** before any work starts. Run it in the conversation with the person, since the brief is agreed with them. The brief holds:

- **Goal**: what the person wants to be true afterwards, in one sentence. Every later subagent brief states it before its task, the pull request's Why section opens with it, and the final report says where the work ended against it.
- **Change**: the smallest change that meets the goal.
- **Out of scope**: the nearby work that stays as it is.
- **Done-check**: a condition that can fail: a command, a test, or an observation someone can make ("`pnpm test src/cart.test.ts` passes, with a new case for an empty cart"). "It works" cannot fail, so it is no done-check.

A **probe** is a quick run that settles a question: reproduce the bug, grep, run the test, or try a throwaway script or prototype in a scratch folder outside the repo (`mktemp -d`). A question a probe can settle gets a probe, and the reply says what it showed.

fstack skills live at `../<name>/SKILL.md` from this file. Load each one by reading that file.

## 1. Restate and size

Write the goal and the smallest change that meets it, then size the request:

- **Small** (a typo, an obvious one-file fix): send the goal and a done-check, one line each, and carry on with the implement skill, handing it both.
- **Feature** (a new capability, or a change to what users see or can do, with product decisions open): follow the feature-design skill with the request and your goal. Its grounding and challenge take the place of the steps below.
- **Everything else** (a bug, chore, refactor, or migration), and any ask too vague to size yet: go on to step 2.

Done when the goal is written and the request has one size.

## 2. Ground

Read the code the request touches, and probe every question a run can settle. Then test the **premise**: does it already exist, is the bug somewhere else, does a much smaller change reach the goal, is any change needed at all? "No change" is a valid outcome. Pushback carries its evidence: `file:line`, or the probe's command and the output line that shows it.

When a bug's cause is still unclear after the probes, follow the diagnose skill (`../diagnose/SKILL.md`) with the request and your goal; its cause and reproduction ground the brief's change and done-check.

When grounding shows the change turns on product decisions (two or more ways the product could behave that its users would notice), it is feature-sized after all: follow the feature-design skill with the request, your goal, and what you found.

When the behavior is settled but the change turns on how to build it (two or more real ways to shape the code, and no precedent in it that settles the choice), follow the design skill with the request, your goal, and what you found. It runs every step as when the person calls it, and its decision and reply take the place of the brief.

Done when every claim in the request is confirmed or contradicted with evidence, and every question left is a product or preference call no run can settle, or the request is with feature-design or design.

## 3. Brief

Send the brief in chat, with any pushback and its evidence, what each probe showed, and the open questions. Make each reversible choice yourself and list it as an assumption. Work spanning several steps (a large refactor, a migration) gets a done-check per step. When someone will build from a written spec, hand the work to the feature-design skill; otherwise the brief lives in chat and clarify writes no files.

Done when every part of the brief is filled and each open choice is a question or an assumption.

## 4. Agree

When the brief changes what the person asked for (pushback, cut scope) or holds an open question, wait for their agreement before any code. Ask only questions whose answer would change the brief; what a probe showed goes in the brief as a finding. Ask one question at a time through the question tool, your recommended option first and labeled (Recommended); pushback, when there is any, is the first question. Without a question tool, send a numbered question with lettered options. Fold each answer into the brief.

A request asked as a question ("what should we do about X?") ends at the brief: the brief is the answer, and code waits for their go. Any other request that was clear, with probes that settled everything, carries on right after the brief; the person can redirect.

Hand code changes to the implement skill with the agreed brief, its goal and done-check included.

Done when the brief is agreed or needed no agreement, and the work is with implement or stopped on an agreed "no change".

## Reply

A small request gets two lines, then the work:

- **Goal**: the sign-up button reads "Receive updates".
- **Done when**: `grep -rn "Recieve" src/` finds nothing.

Anything larger gets the full brief, followed by the first question when it needs agreement. For example:

- **Goal**: the daily orders export holds every order placed that day, so finance's totals match the shop's.
- **Change**: fix the day filter at `src/orders/export.ts:41`, which cuts at midnight UTC instead of the shop's midnight.
- **Out of scope**: export speed and the CSV columns.
- **Done when**: `pnpm test src/orders/export.test.ts` passes with a new case for an order placed at 23:30 shop time; that case fails today.
- **Pushback**: the report blames the CSV writer, but the rows are gone before it runs: a probe of the query returned 41 orders for 3 March, and the database holds 43.
- **Assumptions**: "that day" means the shop's local day.

Question: fix the day filter (Recommended), or rewrite the CSV writer as asked?
