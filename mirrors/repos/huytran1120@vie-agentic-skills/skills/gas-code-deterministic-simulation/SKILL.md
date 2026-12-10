---
name: gas-code-deterministic-simulation
description: Use for /gas-code-deterministic-simulation. Use when a distributed or concurrent system has bugs that only appear under rare timing and failures, and you want deterministic simulation testing that runs the whole system in one process with a seeded scheduler, simulated network, and injected faults.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Deterministic simulation testing

Run the real code with every source of nondeterminism (time, network, disk, thread scheduling, randomness) replaced by a simulator driven by one seed. Any failure reproduces exactly from its seed.

## Ingredients

1. **Abstractions for every nondeterministic input.** Clock, random source, network, disk, and task scheduler go through interfaces your code receives, never global calls.
2. **A simulator** that implements them: a virtual clock that jumps to the next event, an in-memory network that can delay, drop, duplicate, reorder, and partition messages, a disk that can lose unsynced writes or return errors.
3. **A single-threaded deterministic executor** for all simulated nodes.
4. **Workloads and invariant checks** that run continuously during the simulation: no two leaders, no lost acknowledged writes, linearizable history (`gas-code-jepsen-testing` checkers can be reused).
5. **Seed sweeps.** Run thousands to millions of seeds in CI and nightly. Log the seed on failure.

## Tools and prior art

- FoundationDB built its database around this approach and credits it for its reliability.
- Rust: `madsim`, `turmoil` (Tokio-based network simulation), `shuttle` and `loom` for concurrency schedules.
- TigerBeetle's VOPR simulator is a public, detailed example.
- Antithesis offers deterministic hypervisor-based simulation as a commercial service.

## Workflow

1. Start with one component behind the abstractions, then grow coverage.
2. Add faults gradually: delays, then drops, then crashes and restarts, then disk faults.
3. Make failures minimal: shrink the fault schedule or workload to the smallest that still fails.
4. Keep every failing seed as a regression test.

## Pitfalls

- Hidden nondeterminism: iteration order of hash maps with random seeds, system time calls in a library, real threads. One leak breaks reproducibility. Add a check that runs the same seed twice and compares traces.
- Simulator too kind: if faults never happen together, bugs hide. Tune fault probabilities and use bursts ("buggify" style).
- Only simulating the happy path workload.

## Checklist

- [ ] All time, randomness, network, disk, and scheduling behind interfaces
- [ ] Same-seed replay produces identical traces
- [ ] Fault injection covers crash, partition, reorder, and disk errors
- [ ] Invariants checked during runs
- [ ] Seed sweeps in CI and failing seeds kept

## Sources

- Will Wilson, "Testing Distributed Systems w/ Deterministic Simulation", Strange Loop 2014 (FoundationDB).
- Zhou et al., "FoundationDB: A Distributed Unbundled Transactional Key Value Store", SIGMOD 2021.
- TigerBeetle simulation (VOPR): https://github.com/tigerbeetle/tigerbeetle/blob/main/docs/internals/vopr.md
- turmoil: https://github.com/tokio-rs/turmoil
- madsim: https://github.com/madsim-rs/madsim
