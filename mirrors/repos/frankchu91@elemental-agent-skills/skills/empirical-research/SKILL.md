---
name: empirical-research
description: Evaluate a new ask, idea, feature, or change empirically — against the project's design principles and goals, with the cheapest check that could prove it wrong — before committing to build it. Use when someone proposes something new, when choosing between approaches, when a claim ("X is faster/better/users want Y") is asserted without evidence, or before any expensive or irreversible change.
---

# Empirical Research

This is the skill that closes the loop. `design-principles` says how we
decide, `project-goals` says what success looks like, and this skill tests
new asks against both — with evidence, not vibes.

The core discipline: **find the cheapest check that could prove the idea
wrong, and run that first.** Not the check most likely to confirm it. Not a
full build. The smallest experiment whose failure would kill or reshape the
idea.

## Inputs

Before researching, load the project's `PRINCIPLES.md` and `GOALS.md`
(see the `design-principles` and `project-goals` skills). If they don't
exist, say so — research without them can still gather facts, but it cannot
produce a verdict, only a summary. Offer to create them first.

## Procedure

### 1. Restate the ask as a falsifiable claim

Turn "we should add X" into "Adding X will improve <goal metric> by <amount>
without breaking <guardrail>, and is consistent with <principles>."

If the proposer cannot say what would change and how we'd know, that is the
first finding. Help them sharpen it before spending anything.

### 2. Check against principles (desk check, minutes)

- Which principles does this ask touch? Does it violate any outright?
- A clear principle violation is a fast **reject** or **adapt** — no
  experiment needed. Record which principle decided it.
- If it exposes a gap or conflict in the principles, note that; it may be
  the principles that need to change, with this as evidence.

### 3. Check against goals (desk check, minutes)

- Which goal metric should move, by how much, measured how?
- What is the current baseline? If unknown, measuring the baseline is step
  one of the experiment.
- Which guardrails are at risk?

### 4. Design the cheapest falsifying check

Pick the lowest rung that can actually discriminate:

1. **Look it up** — docs, prior art, existing data, logs, analytics. Many
   asks die here, cheaply and correctly.
2. **Measure what exists** — run the benchmark/eval/query on the current
   system. Establishes the baseline and often the answer.
3. **Spike / prototype** — throwaway code in a branch or scratch dir that
   tests the riskiest assumption only. Timebox it; write the timebox down.
4. **Offline eval** — run the change against a fixed dataset/eval set and
   compare to baseline, including guardrail metrics.
5. **Shadow / canary** — run it for real on a slice, compare, roll back if
   guardrails move.
6. **Full build** — only after a cheaper rung has failed to kill it.

State in advance: what result would make you adopt, adapt, or reject.
Deciding the threshold after seeing the numbers is how confirmation bias
gets in.

### 5. Run it and record evidence

- Record the method exactly (command, dataset, commit, date) so anyone can
  reproduce the number.
- Report guardrail metrics alongside the target metric, always.
- Separate observation from interpretation: "p95 went 210ms → 160ms on the
  fixture corpus" is observation; "users will feel it's faster" is a claim
  that needs its own check.

### 6. Verdict

End every research pass with exactly one verdict. The note's `**Verdict:**`
line holds that one word and nothing that names a second verdict: "reject
this, but adapt it to…" is an **adapt**.

- **Adopt** — evidence supports it; state the expected metric movement and
  how it will be verified after shipping.
- **Adapt** — the idea survives in modified form; state the modification and
  what evidence forced it.
- **Reject** — evidence or principles kill it; state the killing fact so the
  idea doesn't return next quarter without new evidence.
- **Ask** — the remaining unknown is a genuine human judgment call (taste,
  strategy, risk appetite), not a fact an agent can measure. Present the
  evidence and the specific question. Never use "ask" to dodge a measurable
  question.

### 7. Write it down

Save a short research note (use `templates/research-note.md`, or
`scripts/elemental.py research new "title" <project dir>` for one prefilled
with the project's principles and goals) where the project keeps them:
its existing `research/` or `docs/research/` directory, or `docs/research/`
if it has neither. Cite every principle and goal the verdict answers to by
ID (`P2`, `G1`), using IDs that existed before the task started. Future
agents and humans
must be able to find why something was or wasn't built. A verdict that lives
only in chat history will be re-litigated.

After an adopt or adapt ships, come back to the note and replace
`**Outcome:** pending` with what the goal metric did, before and after. The
checker warns about a shipped verdict that is over 30 days old with no
outcome recorded.

If the research shows a principle or goal is wrong, propose the amendment
with the evidence attached. Do not edit those files unilaterally.

## Scaling effort to stakes

- **Reversible and cheap** (copy change, flag-flip, small refactor): rungs
  1–2 and a one-paragraph note. Don't bureaucratize.
- **Expensive or hard to reverse** (schema migration, public API, pricing,
  dependency adoption): full procedure, pre-registered thresholds, guardrails
  measured, note reviewed by a human before building.
- When unsure which bucket: ask what it costs to undo. That number sets the
  research budget.

## Anti-patterns

- **Research as advocacy:** gathering only supporting evidence for a decision
  already made. If the verdict was fixed in advance, skip the theater.
- **Benchmarking the wrong thing:** a beautiful measurement of a metric no
  goal cares about.
- **Prototype that becomes production:** the spike was timeboxed and
  throwaway; if it wins, rebuild it properly under the principles.
- **No baseline, big claims:** "40% faster" than what, measured how?
- **Verdict without a note:** see step 7. Unrecorded research is a rumor.

## The checker

The checker is next to this file, at `scripts/elemental.py`. Run it with
the project directory as the argument:

```bash
python3 <this skill's directory>/scripts/elemental.py check <project dir>
```

It exits non-zero on structural errors. If it is missing or says it cannot
find the checker (the skill was copied by hand), say so in your reply and
carry on; do not claim the check passed.

## Checklist (copy into your task list)

- [ ] Ask restated as a falsifiable claim (metric, amount, guardrail, principles)
- [ ] Principles desk-check done; violations named
- [ ] Goals desk-check done; baseline known or measuring it is step one
- [ ] Cheapest falsifying check chosen; adopt/reject thresholds set in advance
- [ ] Evidence recorded with reproducible method; guardrails reported
- [ ] Exactly one verdict: adopt / adapt / reject / ask
- [ ] Research note written, citing P<n>/G<n> IDs
- [ ] Ran `scripts/elemental.py check`; no errors (or said the checker is missing)

## Required output

The verdict comes first, then the evidence: "**Reject.** P2 forbids server
access to contents, and profiling shows thumbnails are only 2.2s of the 8s
problem anyway. Note: docs/research/2026-01-20-....md". A research summary
with no verdict, or a verdict with no recorded evidence, has failed this
skill — go back and finish it.
