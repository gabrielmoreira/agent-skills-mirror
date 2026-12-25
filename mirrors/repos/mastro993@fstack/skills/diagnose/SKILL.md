---
name: diagnose
description: Find the root cause of a bug, crash, failing check, slowdown, or leak, with a reproduction and the runtime evidence that proves it.
disable-model-invocation: true
compatibility: Needs git and a way to run the app. Uses the measure and verify skills from the same plugin when a cause turns on a number or a running app, and offers the implement skill for the fix.
---

# Diagnose

Find the **cause** of a bug, failing check, crash, slowdown, or leak: the first wrong decision in the code, pinned to file, symbol, and line, which is often far from where the symptom shows. The fix belongs to another skill. When another skill calls this one, its rules win for scope and the reply.

Other fstack skills this one names live at `../<name>/SKILL.md` from this file; load them from there.

A cause is **confirmed** when you hold all three:

- a **reproduction**: one command that fires the bug on demand, with the output line that shows it;
- an observation from the running program that would have come out differently if the cause were wrong, such as the bug vanishing when the suspected condition is flipped in a throwaway copy and returning when it is put back;
- the path from that line to the symptom the user reported.

Short of that, the answer is the **strongest hypothesis**, or "not reproduced" with what you tried and what you need from the user. A single profile or log with no before and after is a hypothesis at most. Ask the user only after driving the product as far as it goes.

The user's explanation, and the premise of any fix that already failed, are claims to test. When two fixes failed, write down what both assumed and test that first.

**Read-only.** The user's tree ends as it started, with nothing committed. Probes and added logging go in a scratch folder or a throwaway worktree. Production, real users' data, and the user's accounts stay untouched unless the user hands over a live process to inspect. To drive a running app, use the project's verification skill (`.agents/skills/verify-*/`), else a fake world as the verify skill describes.

For a slowdown or leak, take a profile, heap snapshot, or trace from the process itself, and take every number from the measure skill.

## Reply

Lead with the cause at `file:line`, the strongest hypothesis, or "not reproduced". Then the reproduction command and its output line, the evidence that confirms the cause, what you ruled out and how, and the commit that introduced it when history shows one. Offer the implement skill for the fix, whose first failing test is the reproduction; called by another skill, hand back without the offer. For example:

**Cause:** `orderListKey` at `src/cache/keys.ts:17` builds the cache key from the page number alone, so after switching shops the second shop gets the first shop's cached orders.

**Reproduction:** `bash <scratch>/repro.sh` prints `shop-b page 1: 12 orders, 12 from shop-a`.

**Evidence:** adding the shop id to the key in a throwaway copy made the bug vanish (`4 orders, 0 from shop-a`); removing it brought it back.

**Ruled out:** the shop switcher sending the wrong id, since the request log shows `shop=b`.
