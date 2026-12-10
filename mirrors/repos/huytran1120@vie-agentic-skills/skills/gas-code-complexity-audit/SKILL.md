---
name: gas-code-complexity-audit
description: Use for /gas-code-complexity-audit. Use when a slow path might hide a bad growth rate, such as an accidental quadratic loop, and you want to confirm the complexity empirically before rewriting.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Complexity audit

Most real speedups of 10x or more come from fixing growth rate, not from tuning constants.

## Find hidden quadratics

Common shapes:

- `x in list` inside a loop (linear lookup in a loop). Use a set or dict.
- String concatenation in a loop in languages with immutable strings. Use a builder or `join`.
- `list.pop(0)` or `insert(0, ...)` in a loop. Use a deque.
- Nested loops that join two collections by key. Build a hash index first.
- Repeated sorting inside a loop. Sort once or keep a heap.
- ORM lazy loading inside a loop (N+1 queries). Prefetch or join.
- Re-parsing or re-reading the same file or config per item.
- Recomputing a prefix sum or aggregate from scratch each iteration.

## Confirm empirically

Do not trust a reading of the code alone. Measure time at several input sizes, for example n = 1k, 2k, 4k, 8k, 16k:

- Time doubles when n doubles: linear.
- Time roughly quadruples: quadratic.
- Plot log(time) against log(n). The slope is the exponent.

Keep the script. It becomes a regression test for growth rate.

## Pick the replacement

- Lookups: hash tables, or sorted arrays plus binary search for read-mostly data.
- Ranges and order statistics: balanced trees, Fenwick or segment trees (`gas-code-advanced-data-structures`).
- Top k: heap, or `nth_element` / `numpy.partition` instead of a full sort.
- Repeated subproblems: dynamic programming (`packs/domains/algorithms/skills/dynamic-programming`).
- Huge inputs where exact is too slow: sketches (`gas-code-sketching-streaming`).

## Amortized and worst case

- Know which you need. A hash table is O(1) on average and O(n) in the worst case; adversarial input can trigger it (hash flooding). Use a keyed hash such as SipHash for untrusted keys; Python, Rust, and others already do.
- Dynamic arrays are O(1) amortized append; reserving capacity removes the occasional copy spikes.

## Pitfalls

- Big-O ignores constants. For n under a few hundred a linear scan over a contiguous array often beats a hash map or tree. Measure at the real n.
- Memory complexity matters too. An O(n) extra copy of a 20 GB input is a failure even if it is "linear".

## Checklist

- [ ] Hot loop inspected for the shapes above
- [ ] Timing at 4 or more input sizes, exponent estimated
- [ ] Replacement chosen for the real n, not the textbook n
- [ ] Growth-rate script kept as a regression check

## Sources

- Cormen, Leiserson, Rivest, Stein, *Introduction to Algorithms*, 4th ed., MIT Press, 2022.
- Jon Bentley, *Programming Pearls*, 2nd ed., Addison-Wesley, 1999.
- Crosby and Wallach, "Denial of Service via Algorithmic Complexity Attacks", USENIX Security 2003.
