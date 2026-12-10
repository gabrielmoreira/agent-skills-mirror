---
name: gas-code-advanced-data-structures
description: Use for /gas-code-advanced-data-structures. Use when standard maps and arrays are not enough and you need range queries, order statistics, persistence, external memory, cache-efficient search trees, or compact representations, and want the right structure with its trade-offs.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Advanced data structures

## Pick by operation

| Need | Structure | Cost |
|---|---|---|
| Prefix sums with point updates | Fenwick tree (binary indexed tree) | O(log n) each |
| Range queries and range updates | Segment tree with lazy propagation | O(log n) |
| Order statistics, rank queries | Order-statistic tree, or a balanced tree augmented with sizes | O(log n) |
| Ordered map with fast iteration | B-tree (`BTreeMap` in Rust), sorted arrays for read-mostly data | Cache friendly |
| Write-heavy storage engine | LSM tree (RocksDB, LevelDB) | Fast writes, compaction cost |
| Priority queue with decrease-key | Pairing heap, or binary heap with lazy deletion | Pairing heaps are fast in practice |
| Disjoint sets, connectivity | Union-find with path compression and union by rank | Near constant (inverse Ackermann) |
| Prefix and string sets | Trie, radix tree, ternary search tree; FST for compact static sets | O(key length) |
| Immutable versions, undo, concurrency without locks | Persistent structures (hash array mapped tries, persistent vectors, finger trees) | O(log n) with sharing |
| Probabilistic ordered map | Skip list | Simple, concurrent variants exist |
| Compact static data | Succinct structures: rank and select bitvectors, wavelet trees, Elias-Fano for sorted integers | Near information-theoretic space |
| Integer keys in a small universe | van Emde Boas, x-fast and y-fast tries, or simply bitsets | O(log log U) |
| Spatial queries | k-d tree, R-tree, BVH, quadtree, geohash | Depends on dimension and distribution |

## Memory hierarchy matters

- Pointer-based trees cause a cache miss per level. B-trees and other wide nodes cut misses (`gas-code-cache-locality`).
- External-memory model: count block transfers, not operations. Sorting and B-trees are the core tools when data is on disk.
- Cache-oblivious layouts (van Emde Boas layout) perform well at every cache level without tuning.

## Engineering rules

- Use a well-tested library first: Rust std and crates (`im`, `roaring`), C++ Boost and Abseil, Java fastutil and Guava, Python `sortedcontainers`, `pyroaring`, `bitarray`.
- Roaring bitmaps are an excellent default for large integer sets.
- Benchmark against the simple option (sorted array plus binary search, hash map) at real sizes. Fancy structures lose at small n.
- Write invariant checks (`check_invariants()`) used in tests, and property tests against a simple model (`gas-code-property-based-testing`).

## Pitfalls

- Implementing a red-black tree when a B-tree map is in the standard library.
- Forgetting worst cases: plain skip lists and treaps are expected-time; adversaries with knowledge of the seed can hurt them.
- Persistent structures in hot paths where a mutable one plus copying at boundaries is faster.

## Checklist

- [ ] Operations and their frequencies listed
- [ ] Structure chosen from the table, library preferred
- [ ] Benchmarked against the simple option at real n
- [ ] Invariant checks and model-based property tests

## Sources

- Cormen, Leiserson, Rivest, Stein, *Introduction to Algorithms*, 4th ed., MIT Press, 2022.
- Chris Okasaki, *Purely Functional Data Structures*, Cambridge University Press, 1998.
- Aggarwal and Vitter, "The Input/Output Complexity of Sorting and Related Problems", Communications of the ACM 31(9), 1988.
- Frigo, Leiserson, Prokop, Ramachandran, "Cache-Oblivious Algorithms", FOCS 1999.
- Peter M. Fenwick, "A New Data Structure for Cumulative Frequency Tables", Software: Practice and Experience 24(3), 1994.
- O'Neil, Cheng, Gawlick, O'Neil, "The Log-Structured Merge-Tree (LSM-Tree)", Acta Informatica 33(4), 1996.
- Gonzalo Navarro, *Compact Data Structures*, Cambridge University Press, 2016.
- Roaring bitmaps: https://roaringbitmap.org/
