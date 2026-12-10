---
name: gas-code-jepsen-testing
description: Use for /gas-code-jepsen-testing. Use when you need evidence that a database, queue, or replicated service keeps its consistency promises under partitions, crashes, and clock skew, using Jepsen-style fault injection and history checkers such as Knossos, Elle, or Porcupine.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Jepsen-style testing

## The method

1. Run a real cluster (containers or VMs).
2. Drive concurrent client operations and record a history: invoke, ok, fail, or info (unknown outcome) for each operation, with timestamps.
3. Inject faults during the run: network partitions, process kills and pauses, clock skew, disk faults.
4. Check the history against the claimed consistency model (`gas-code-consistency-models`).

## Checkers

- **Knossos** and **Porcupine** (Go) check linearizability of single-object histories. Exponential in the worst case; keep histories modest.
- **Elle** checks transactional isolation levels (serializability, snapshot isolation, and weaker) by inferring dependency cycles, and scales to large histories.
- Simple invariant checks: no lost acknowledged writes, set contents, counter totals, bank balances conserved.

## Interpreting outcomes

- Operations that time out have unknown results ("info"). Checkers must consider both possibilities. Treating timeouts as failures produces false alarms or hides bugs.
- A clean run is evidence for the tested faults and workloads only. Report them.

## Tools

- Jepsen (Clojure) is the reference framework, with many published analyses at jepsen.io.
- Lighter options: Porcupine plus your own fault injection with tc and iptables, Toxiproxy for network faults, Chaos Mesh or similar for Kubernetes.
- Combine with deterministic simulation for fast, reproducible exploration (`gas-code-deterministic-simulation`).

## Checklist

- [ ] Claimed consistency model written down per operation type
- [ ] Histories recorded with unknown outcomes handled
- [ ] Partitions, kills, pauses, and clock skew injected
- [ ] Appropriate checker run, anomalies triaged
- [ ] Report lists faults, workloads, and versions tested

## Sources

- Jepsen analyses and docs: https://jepsen.io/
- Kingsbury and Alvaro, "Elle: Inferring Isolation Anomalies from Experimental Observations", VLDB 2020.
- Knossos: https://github.com/jepsen-io/knossos
- Porcupine: https://github.com/anishathalye/porcupine
- Toxiproxy: https://github.com/Shopify/toxiproxy
