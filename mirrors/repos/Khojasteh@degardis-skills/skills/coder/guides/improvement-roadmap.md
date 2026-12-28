---
title: Improvement roadmap
applicability:
- When the result recommends actions to improve existing software
---

Recommend an action only when evidence supports both the problem and its direction. A suspected production defect, unknown intended behavior, unreliable baseline, or unapproved compatibility change can make a nominally behavior-preserving action preserve the wrong result, turn an accident into a contract, or claim safety from evidence that cannot carry it. These are common shapes, not a closed list: any unsettled condition with the same effect is a finding the dependent actions must wait on. Name it as a prerequisite of every action whose safety depends on it and hold only those actions; independent areas continue. A small diff, easy reversal, or low implementation cost does not settle the condition, so a dependent behavior-preserving change waits for a separately scoped defect repair, contract decision, or baseline. Tests that record current behavior make a later change observable while intended behavior remains unknown, but that record does not establish that the behavior is correct or must be preserved, and a passing suite cannot override contradictory contract evidence.

Rank actions by prerequisite and readiness into these horizons, omitting any that holds no action:

- **Now:** established, unblocked work the reader should start next, including conditions that must be settled and high-risk correctness or safety work.
- **Next:** supported work whose prerequisite, decision, or earlier action prevents it from starting now.
- **Later:** bounded lower-risk work that should be reassessed before execution.

Give more detail to nearer work. A Now action identifies the root cause, cited surface, intended outcome, smallest coherent change, behavior to preserve, prerequisites, verification strategy, documentation effect, and residual risk. A Next action identifies the problem, cited location, outcome, and prerequisite. A Later action can be one line naming the action and its cited location. Split actions with independent causes, and omit estimates, speculative extensibility, optional churn, and benefits the evidence did not establish.
