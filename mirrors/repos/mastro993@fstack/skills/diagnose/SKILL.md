---
name: diagnose
description: Find the root cause of a bug, crash, failing check, slowdown, or leak, with a reproduction and the runtime evidence that proves it.
disable-model-invocation: true
compatibility: Needs git and a way to drive the app's surface. Follows the how, why, measure, spec-review, and verify skills from the same plugin, and offers the implement skill for the fix.
---

# Diagnose

Find the **cause** of a bug, failing check, crash, slowdown, or leak: the first wrong decision in the code, pinned to file, symbol, and line, which is often far from where the symptom surfaced. The diagnosis ends with the cause, a **reproduction** (one command or short recipe that fires the bug on demand), and the **runtime evidence** that proves it: observations from the running program, since reading code only proposes causes. The fix belongs to another skill. When another skill calls this one, its rules win for scope and the reply.

Other fstack skills this one names live at `../<name>/SKILL.md` from this file; load them from there.

Resolve the `deep` role as [roles.md](../chef/roles.md) says: a wrong cause spreads to every fix built on it. When it resolves to a model other than yours or an effort above yours, hand this skill or a narrowing step to a subagent on that model; otherwise run it in this session.

## Read-only

Record `git status` before the first probe; the user's tree ends the same. Probes, triggers, and added logging live in a scratch folder (`mktemp -d`) or a throwaway worktree, and nothing gets committed. To drive the running app, take the project's verification skill (`.agents/skills/verify-*/`, found as step 2 of `../verify/SKILL.md` says) for its Launch, Doctor, and Drive, inside its fake world; without one, build a fake world as `../verify/SKILL.md` describes. Reproducing is not verifying: the pass or fail verdict on a fix stays with the verify skill. Production, real users' data, and the user's accounts stay untouched, unless the user explicitly hands over a live process to inspect.

## Steps

1. **Reproduce** the bug yourself on the real surface (the UI, CLI, API, or test where it shows). When it won't fire, build the trigger or add logging until it does. Ask the person only after driving the product as far as it goes, and then with a specific reason: what you tried, and what you need from them. Done when the reproduction fires the bug on demand and you have its output line showing the bug, or you stop at "not reproduced" with everything tried and the specific ask.

2. **Narrow** the cause by binary search. When two fixes built on the same assumption both failed (the user's, or ones the implement skill or a chef recipe hands over after two failed attempts), write that **premise** down as one sentence and test it first, as "Attack the premise" in `../chef/references/fix-root-causes.md` explains. Then list the possible causes, seeded from a code trace (read `../how/SKILL.md` from this file and follow it) and the change history (follow `../why/SKILL.md` the same way; for a regression, `git bisect` between a known-good and a bad commit in a throwaway worktree). Test the candidate that rules out the most first, with an observation from the running program, and repeat. Done when one candidate survives and every other carries the observation that ruled it out.

3. **Confirm** the survivor before anyone plans a fix: make an observation that would come out differently if the cause were wrong, such as flipping the suspected condition in a throwaway copy and watching the bug vanish and return. Then trace back from where the symptom surfaced to the first wrong decision. Done when the confirming observation came out as the cause predicts and the cause is pinned to file, symbol, and line.

4. **Review.** Write the diagnosis down (cause, reproduction, evidence, ruled-out causes) and hand it to the spec-review skill (`../spec-review/SKILL.md`) as a finished diagnosis. For each finding it confirms, recheck the evidence, revise the cause, or downgrade it to the strongest hypothesis. Done when spec-review has answered and every finding is acted on.

5. **Clean up and reply.** Remove the added logging, probes, and throwaway worktrees; keep the reproduction script in the scratch folder so the reply's command works. Done when `git status` matches the one recorded at the start and the reply below is sent.

## Slow or leaking process

Capture a CPU profile, heap snapshot, or trace from the process, reduce it to the hot path or the leaking reference chain, prove it by injecting logging into the running process, and map it to file, symbol, and line. Every speed or memory number comes from the measure skill (`../measure/SKILL.md`).

## Existing capture

When the user hands over a profile, trace, heap dump, or log they already captured, load it into SQLite, one row per sample or frame, and answer with queries. A large capture can go to a read-only subagent, started as the `scout` role in [roles.md](../chef/roles.md), that returns only the query results. Without both a before and an after capture, the result is the **strongest hypothesis**, never a confirmed cause.

## Reply

Plain words. Lead with the cause, the strongest hypothesis, or "not reproduced" with what you tried and the specific ask, citing `file:line` and the symbol. Then the reproduction command and the output line that shows the bug, the runtime evidence that confirms the cause, each ruled-out cause and what ruled it out, spec-review's outcome, and the offer of the implement skill for the fix, whose first failing test comes from the reproduction. Start implement when the user says go. When a caller runs this skill as one of its steps, end the reply at spec-review's outcome and hand it back: the caller's go already counts, and the caller decides what comes next. For example:

**Cause:** `orderListKey` at `src/cache/keys.ts:17` builds the cache key from the page number alone, so after switching shops the second shop gets the first shop's cached orders.

**Reproduction:** `bash <scratch>/repro.sh` prints `shop-b page 1: 12 orders, 12 from shop-a`.

**Evidence:** logging at `src/cache/keys.ts:17` showed the key `orders:p1` for both shops. Adding the shop id to the key in a throwaway copy made the bug vanish (`4 orders, 0 from shop-a`); removing it brought it back.

**Ruled out:** the shop switcher sending the wrong id (the request log shows `shop=b`); the query filter (`src/orders/query.ts:30` returns shop b's 4 orders when called directly).

**Review:** spec-review found no gaps: the evidence supports the claim.

**Next:** want me to fix it with the implement skill? Its first failing test comes from the reproduction.
