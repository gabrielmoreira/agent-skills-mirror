---
name: gas-code-clocks-ordering
description: Use for /gas-code-clocks-ordering. Use when distributed events must be ordered, deduplicated, or timestamped, and you need to choose between wall clocks, Lamport clocks, vector clocks, hybrid logical clocks, or bounded-uncertainty time.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Clocks and ordering

## Wall clocks lie

- Machine clocks drift and jump (NTP corrections, leap second smearing, VM pauses). Two machines can disagree by milliseconds or far more.
- Never use wall-clock time alone to decide which write wins or whether a lease is still valid across machines, unless the system bounds clock uncertainty.
- Use monotonic clocks for measuring durations on one machine (`CLOCK_MONOTONIC`, `time.monotonic`, `Instant`).

## Logical clocks

- **Lamport clocks:** a counter per process, incremented on events and set to max(local, received) + 1 on receive. If a happened before b then L(a) < L(b). The converse does not hold. Gives a total order with node id tiebreak.
- **Vector clocks:** one counter per process. Detect concurrency exactly: two events are concurrent if neither vector dominates the other. Cost grows with the number of processes; dotted version vectors reduce it for key-value stores.
- **Hybrid logical clocks (HLC):** combine physical time with a logical counter. Close to wall time for humans, still respects causality. Used in CockroachDB and others.

## Bounded uncertainty

Google Spanner's TrueTime exposes time as an interval with bounded error, and waits out the uncertainty on commit to get externally consistent transactions. Cloud providers offer precise time services (for example AWS Time Sync and Google's public NTP) that tighten bounds but do not remove the need to reason about them.

## Practical uses

- Ordering events for a log or feed: Lamport or HLC timestamps plus node id.
- Detecting conflicting concurrent writes: vector clocks or version vectors.
- Unique, roughly sortable IDs: ULID or UUIDv7 (RFC 9562) or Snowflake-style IDs; sortable by time only approximately across machines.
- Idempotency and deduplication: client-generated request IDs, not timestamps.

## Checklist

- [ ] No cross-machine correctness decision depends on raw wall-clock comparisons
- [ ] Monotonic clocks for durations
- [ ] Clock type chosen by need: total order, concurrency detection, or human-readable time
- [ ] Clock skew assumptions written down and monitored

## Sources

- Leslie Lamport, "Time, Clocks, and the Ordering of Events in a Distributed System", Communications of the ACM 21(7), 1978.
- Colin Fidge, "Timestamps in Message-Passing Systems That Preserve the Partial Ordering", 1988; Friedemann Mattern, "Virtual Time and Global States of Distributed Systems", 1989.
- Kulkarni, Demirbas, Madappa, Avva, Leone, "Logical Physical Clocks", OPODIS 2014 (HLC).
- Corbett et al., "Spanner: Google's Globally-Distributed Database", OSDI 2012.
- RFC 9562, Universally Unique IDentifiers (UUIDs): https://www.rfc-editor.org/rfc/rfc9562
