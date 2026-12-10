---
name: gas-code-consensus
description: Use for /gas-code-consensus. Use when a system needs replicated state, leader election, or a single source of truth across machines, and you must decide whether and how to use Raft or Paxos, preferably through a proven library or service.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Consensus (Raft, Paxos)

## First rule

Do not implement consensus from scratch for production unless that is the product. Use etcd, ZooKeeper, Consul, a database with built-in replication, or a mature library (etcd's `raft` package in Go, `openraft` or `raft-rs` in Rust, Apache Ratis on the JVM). Most bugs in this area are subtle and only show up under failures.

## When you need it

- Leader election and distributed locks with fencing.
- Replicated configuration and metadata.
- Replicated state machines for strongly consistent storage.

## Core ideas to get right

- **Majority quorums.** A cluster of 2f + 1 nodes tolerates f failures. Even sizes add cost without extra tolerance.
- **Terms or ballots** order leadership. A node rejects messages from stale terms.
- **Log matching and commitment.** An entry is committed once stored on a majority in the leader's current term (Raft's rule that a leader only commits entries from its own term by counting replicas).
- **Persistence before acknowledging.** Votes and log entries must reach stable storage before replying, or a crash can create two leaders in one term.
- **Membership changes** need a safe protocol (joint consensus or single-server changes in Raft).
- **Leases and locks need fencing tokens.** A paused old leader can wake up and act. Storage must reject writes with an older token.
- **Reads.** Linearizable reads need a quorum check or a lease with bounded clock drift (ReadIndex in Raft). Reading from a follower is stale unless designed otherwise.

## Verify

- Model the protocol or your changes in TLA+ (`gas-code-tla-plus`); Raft has a published TLA+ spec.
- Test with fault injection and linearizability checking (`gas-code-jepsen-testing`) and deterministic simulation (`gas-code-deterministic-simulation`).

## Pitfalls

- Using wall-clock time for correctness (`gas-code-clocks-ordering`).
- `fsync` disabled for speed in a consensus log.
- Treating a lock service lock as exclusive without fencing.

## Checklist

- [ ] Proven library or service chosen, or the custom work justified
- [ ] Cluster size odd, failure tolerance stated
- [ ] Durability before acknowledgments confirmed
- [ ] Fencing tokens on every lease or lock
- [ ] Read consistency level documented
- [ ] Fault-injection or model-checking evidence

## Sources

- Diego Ongaro and John Ousterhout, "In Search of an Understandable Consensus Algorithm", USENIX ATC 2014; Raft site: https://raft.github.io/
- Leslie Lamport, "Paxos Made Simple", ACM SIGACT News 32(4), 2001.
- Chandra, Griesemer, Redstone, "Paxos Made Live: An Engineering Perspective", PODC 2007.
- Martin Kleppmann, *Designing Data-Intensive Applications*, O'Reilly, 2017, chapter 9.
- Martin Kleppmann, "How to do distributed locking", 2016: https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html
