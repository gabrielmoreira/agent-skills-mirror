---
name: clarify
description: Turn a rough request into an agreed goal and done-check before work starts.
disable-model-invocation: true
compatibility: Works best with a question tool (AskUserQuestion or the harness's equivalent). Hands off to the shape, design, diagnose, and implement skills from the same plugin, and confirms with recap.
---

# Clarify

**Goal:** an agreed brief before any work starts: the goal, the smallest change that meets it, what is out of scope, and a done-check that can fail.

fstack skills live at `../<name>/SKILL.md` from this file. A calling skill's rules win over these.

1. Write the goal and size the request:
   - **Small**, an obvious one-file fix: send the goal and a done-check, one line each, and go on with **implement**.
   - **Feature**, with product decisions open: go to **shape** with the request and your goal.
   - Anything else: go on.
2. Read the code it touches, and run whatever can settle a question: reproduce the bug, grep, try a throwaway script outside the repo. Test the premise too: does it exist already, is the bug elsewhere, would less do, is any change needed? Push back with `file:line` or the output line.
   - Cause still unclear → **diagnose**, then back here.
   - It turns on product behavior → **shape**.
   - It turns on how to build it, with no precedent → **design**, whose reply replaces the brief.
3. Send the brief in chat, with the pushback, what each probe showed, and your assumptions. Make every choice that can be undone yourself. Write no files.
4. When the brief changes what was asked or holds an open question, wait for agreement before any code. Ask one question at a time through the question tool, your recommendation first, pushback before the rest. After the last answer, confirm with **recap**.
5. Hand code to **implement** with the brief. A request asked as a question ends at the brief.

**Reply:** the brief as a list: Goal, Change, Out of scope, Done when, Pushback, Assumptions; then the first question, if any. A small request gets only Goal and Done when.
