---
name: gas-code-crdts
description: Use for /gas-code-crdts. Use when replicas must accept writes independently, offline or across regions, and converge without coordination, such as collaborative editing or local-first apps, using CRDTs like Automerge or Yjs.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# CRDTs

Conflict-free replicated data types let each replica update locally and merge later, with a guarantee that replicas that have seen the same updates reach the same state (strong eventual consistency).

## Two families

- **State-based (CvRDT):** replicas exchange full state; merge is a join on a semilattice (commutative, associative, idempotent).
- **Operation-based (CmRDT):** replicas exchange operations; delivery must be reliable and usually causal; concurrent operations must commute.
- Delta-state CRDTs send only recent changes, combining the benefits.

## Common types

| Type | Behavior |
|---|---|
| G-Counter, PN-Counter | Grow-only, and increment plus decrement counters |
| LWW-Register | Last writer wins by timestamp, simple but loses concurrent updates |
| MV-Register | Keeps all concurrent values for the app to resolve |
| OR-Set (observed-remove set) | Add wins over concurrent remove |
| Sequence CRDTs (RGA, Logoot, Fugue, the algorithms inside Yjs and Automerge) | Collaborative text and lists |
| JSON CRDTs | Nested maps and lists (Automerge) |

## Use a library

- **Yjs** for collaborative editors in the browser, with many editor bindings.
- **Automerge** for local-first apps with JSON-like documents and history (Rust core with JavaScript and other bindings).
- Database-level CRDTs exist in Riak, Redis Enterprise active-active, and AntidoteDB.

## Design questions

- What should happen on concurrent conflicting edits? Pick semantics deliberately (add-wins, remove-wins, LWW, keep both). CRDTs guarantee convergence, not that the result matches user intent.
- Metadata growth: tombstones and version vectors grow. Plan garbage collection or compaction, which usually needs some coordination.
- Invariants across objects (such as "balance never negative") cannot be guaranteed without coordination. Use consensus or escrow techniques for those.

## Test

- Property tests that merge in random orders and check convergence plus commutativity, associativity, and idempotence of merge (`gas-code-property-based-testing`).
- Simulate partitions and reordering (`gas-code-deterministic-simulation`).

## Checklist

- [ ] Conflict semantics chosen per field
- [ ] Library chosen, or merge laws proven and property tested
- [ ] Metadata growth and compaction planned
- [ ] Global invariants handled with coordination where needed

## Sources

- Shapiro, Preguica, Baquero, Zawirski, "Conflict-free Replicated Data Types", SSS 2011; and INRIA report RR-7506, "A Comprehensive Study of Convergent and Commutative Replicated Data Types", 2011.
- Kleppmann, Wiggins, van Hardenberg, McGranaghan, "Local-First Software: You Own Your Data, in Spite of the Cloud", Onward! 2019.
- Automerge: https://automerge.org/
- Yjs: https://docs.yjs.dev/
- crdt.tech resources: https://crdt.tech/
