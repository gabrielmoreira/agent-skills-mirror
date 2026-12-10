---
name: gas-code-tla-plus
description: Use for /gas-code-tla-plus. Use when designing or reviewing a concurrent or distributed algorithm and you want to write a TLA+ or PlusCal spec, state invariants and liveness properties, and model check it with TLC before writing code.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# TLA+ specifications

TLA+ describes a system as states and the steps between them. The TLC model checker explores every reachable state of a small instance and reports a trace when a property fails.

## When it pays

- Protocols with retries, timeouts, leader election, replication, distributed transactions, cache invalidation, or job scheduling with failures.
- Any design where reviewers say "I think this is fine" about interleavings.

## Workflow

1. **Scope.** Model one protocol, not the whole service. Abstract away payloads; keep what affects ordering and failures.
2. **Variables and initial state.** For example `msgs`, `state[node]`, `log[node]`.
3. **Actions.** One action per atomic step: send, receive, crash, restart, timeout. Network behaviors such as loss, duplication, and reordering are explicit actions or a set-based message pool.
4. **Safety invariants.** Things that must hold in every state: `TypeOK`, "at most one leader per term", "committed entries are never lost".
5. **Liveness properties** (temporal formulas) with fairness assumptions, for example "every submitted request is eventually acknowledged" under weak fairness of delivery.
6. **Model check small.** 2 or 3 nodes, small value sets. Use symmetry sets to cut state space. Many real bugs show up with tiny instances.
7. **Read counterexample traces** step by step. Fix the design or the spec, rerun.
8. **Grow the model** as long as TLC finishes in reasonable time. Apalache (symbolic, SMT based) can check some properties for larger bounds.

## PlusCal

PlusCal is an algorithm language that translates to TLA+. It feels like pseudocode and is a gentle start for engineers. Labels define atomic steps; put labels where real code can be interrupted.

## Connecting to code

- Keep the spec in the repo next to the code with a README of what it models and the TLC configuration.
- Use the spec's actions as a checklist for code review and for test cases.
- Trace validation (checking implementation logs against the spec) is an emerging practice; worth considering for critical systems.

## Pitfalls

- Making steps too coarse (hiding real interleavings) or too fine (state explosion).
- Forgetting crash and restart actions, which is where most distributed bugs live.
- Treating a clean TLC run on 2 nodes as a proof for N nodes. Report the bounds (`gas-code-formal-methods-selection`).
- Liveness checks without fairness, which fail trivially, or with too much fairness, which hide real starvation.

## Checklist

- [ ] One protocol scoped, payloads abstracted
- [ ] Failure actions modeled: loss, duplication, reorder, crash, restart
- [ ] Safety invariants and at least one liveness property
- [ ] TLC run with stated bounds and symmetry
- [ ] Spec and config committed with a short README

## Sources

- Leslie Lamport, *Specifying Systems*, Addison-Wesley, 2002: https://lamport.azurewebsites.net/tla/book.html
- TLA+ home and tools: https://lamport.azurewebsites.net/tla/tla.html and https://github.com/tlaplus/tlaplus
- Learn TLA+: https://learntla.com/
- Newcombe et al., "How Amazon Web Services Uses Formal Methods", CACM 2015.
- Apalache: https://apalache-mc.org/
