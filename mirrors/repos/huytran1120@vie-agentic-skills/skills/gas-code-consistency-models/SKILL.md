---
name: gas-code-consistency-models
description: Use for /gas-code-consistency-models. Use when choosing or explaining what a database, cache, or replicated service guarantees, such as linearizability, serializability, snapshot isolation, causal or eventual consistency, and you need to match the guarantee to the application's invariants.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Consistency models

## The vocabulary

- **Linearizability:** each operation appears to take effect atomically at one point between its start and end, consistent with real time. Single-object, strongest common model.
- **Sequential consistency:** a single total order consistent with each client's program order, but not necessarily with real time.
- **Causal consistency:** operations related by cause and effect are seen in that order by everyone; concurrent ones may differ.
- **Eventual consistency:** replicas converge if updates stop. No ordering promises in between.
- Session guarantees: read your writes, monotonic reads, monotonic writes, writes follow reads.

Transactions (multi-object):

- **Serializable:** equivalent to some serial order of transactions.
- **Strict serializable:** serializable plus real-time order (what Spanner offers).
- **Snapshot isolation (SI):** each transaction reads a consistent snapshot; prevents many anomalies but allows write skew.
- **Read committed:** default in PostgreSQL; allows nonrepeatable reads and lost updates without care.

## Match to invariants

1. List the application invariants ("no double booking", "balance never negative", "a user sees their own post after posting").
2. For each, find the weakest model that preserves it. Write skew breaks "at least one doctor on call" under SI; that needs serializable or explicit locking (`SELECT ... FOR UPDATE`).
3. Check what the system actually provides, at the configured settings. Defaults are often weaker than marketing suggests; PostgreSQL defaults to read committed, MySQL InnoDB to repeatable read.

## The trade-off

- CAP: during a network partition, a system must choose between availability and linearizability for those operations.
- PACELC adds that even without partitions there is a latency versus consistency trade-off.

## Verify

- Jepsen analyses document real behavior of many databases. Read the one for your database version.
- Test your own stack with history checkers (`gas-code-jepsen-testing`).

## Checklist

- [ ] Invariants listed
- [ ] Weakest sufficient model chosen per invariant
- [ ] Database isolation level and replica read settings confirmed in config
- [ ] Anomalies such as write skew and lost updates tested

## Sources

- Herlihy and Wing, "Linearizability: A Correctness Condition for Concurrent Objects", ACM TOPLAS 12(3), 1990.
- Berenson et al., "A Critique of ANSI SQL Isolation Levels", SIGMOD 1995.
- Adya, "Weak Consistency: A Generalized Theory and Optimistic Implementations for Distributed Transactions", PhD thesis, MIT, 1999.
- Jepsen consistency models map: https://jepsen.io/consistency
- Daniel Abadi, "Consistency Tradeoffs in Modern Distributed Database System Design", IEEE Computer 45(2), 2012 (PACELC).
- Gilbert and Lynch, "Brewer's Conjecture and the Feasibility of Consistent, Available, Partition-Tolerant Web Services", SIGACT News 33(2), 2002.
- PostgreSQL transaction isolation: https://www.postgresql.org/docs/current/transaction-iso.html
