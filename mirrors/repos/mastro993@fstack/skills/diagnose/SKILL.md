---
name: diagnose
description: Use when a bug, crash, failing check, slowdown, or leak has no known cause.
compatibility: Needs git and a way to run the app. Uses the measure and verify skills from the same plugin when a cause turns on a number or a running app, and offers the fix.
---

# Diagnose

**Goal:** the cause of the problem pinned to `file:line` and proven, before any fix.

fstack skills live at `../<name>/SKILL.md` from this file. A calling skill's rules win over these.

1. Reproduce it with one command, and keep the output line that shows it. Drive the app through the project's verification skill (`.agents/skills/verify-*/`), else in a fake world as **verify** describes.
2. Test the user's explanation, and what already failed fixes assumed, like any other claim.
3. Follow the symptom back to the first wrong decision in the code. For a slowdown or leak, profile the process, and take numbers from **measure**.
4. Confirm it with something the running program does that would differ if you were wrong, such as the bug vanishing when the condition is flipped in a throwaway copy and coming back when restored.
5. When the user asked for a fix too and no other skill called, make it in their tree, at the cause, and show the reproduction passing.

Without a reproduction, that observation, and the path from the line to the symptom, the answer is the strongest hypothesis, or "not reproduced" with what you need.

While looking for the cause, leave the user's tree as it was, with nothing committed; probes go in a scratch folder or worktree. Never touch production, real data, or the user's accounts, unless the user hands over a live process.

**Reply:** the cause at `file:line`, the reproduction and its output line, the evidence, what you ruled out and how, and the commit that introduced it when history shows one. Then the fix made, or an offer to make it, unless another skill called.
