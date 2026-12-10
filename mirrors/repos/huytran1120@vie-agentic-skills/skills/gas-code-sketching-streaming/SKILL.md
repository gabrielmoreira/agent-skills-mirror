---
name: gas-code-sketching-streaming
description: Use for /gas-code-sketching-streaming. Use when data is too big or too fast to store exactly and approximate answers are acceptable, such as distinct counts, heavy hitters, quantiles, or membership, using HyperLogLog, Count-Min, Bloom filters, and quantile sketches.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Sketches and streaming algorithms

Sketches use small memory to answer questions about huge streams with bounded error. They are mergeable, so they work well in distributed systems.

## Pick by question

| Question | Sketch | Notes |
|---|---|---|
| Is x in the set? (no false negatives) | Bloom filter; cuckoo or xor filters for less space or deletion | False positive rate set by bits per item and hash count |
| How many distinct items? | HyperLogLog (HLL), HLL++ | About 1.04 / sqrt(m) relative standard error with m registers |
| How often does x appear? Top items? | Count-Min sketch (overestimates), Count sketch, Space-Saving or Misra-Gries for heavy hitters | Error proportional to total count over width |
| Quantiles, p99 of a stream | t-digest, KLL sketch, DDSketch, HdrHistogram for latencies | Relative error options matter for tails |
| Uniform sample | Reservoir sampling | Exact sample, fixed size |
| Similarity of sets | MinHash, plus locality-sensitive hashing for near-duplicate search | Jaccard estimate |

## Engineering

- Use a vetted library: Apache DataSketches (Java, C++, Python), Redis HyperLogLog and Bloom modules, database built-ins (`approx_count_distinct` in many SQL engines, PostgreSQL extensions such as `hll`).
- Choose parameters from the target error and confidence, not defaults. Write the formula next to the code.
- Merge sketches from shards rather than merging raw data. Confirm the sketch type is mergeable with the same parameters.
- Hash quality matters. Use the library's hash; do not plug in a weak one.

## Validate

- On a sample where exact answers are computable, measure the actual error distribution and compare with the theoretical bound.
- Test worst cases: highly skewed data for Count-Min, very small cardinalities for HLL (HLL++ includes small-range corrections).

## Pitfalls

- Using sketches where exact answers are legally or financially required.
- Comparing p99 values from different sketch types with different error guarantees.
- Bloom filters that grow past their designed capacity, so the false positive rate climbs silently.

## Checklist

- [ ] Sketch picked from the question table
- [ ] Parameters derived from target error and confidence
- [ ] Mergeability across shards confirmed
- [ ] Actual error measured against exact answers on a sample

## Sources

- Burton H. Bloom, "Space/Time Trade-offs in Hash Coding with Allowable Errors", CACM 13(7), 1970.
- Flajolet, Fusy, Gandouet, Meunier, "HyperLogLog: the Analysis of a Near-Optimal Cardinality Estimation Algorithm", AofA 2007.
- Heule, Nunkesser, Hall, "HyperLogLog in Practice", EDBT 2013.
- Cormode and Muthukrishnan, "An Improved Data Stream Summary: The Count-Min Sketch and its Applications", Journal of Algorithms 55(1), 2005.
- Ted Dunning and Otmar Ertl, "Computing Extremely Accurate Quantiles Using t-Digests", arXiv:1902.04023, 2019.
- Karnin, Lang, Liberty, "Optimal Quantile Approximation in Streams", FOCS 2016 (KLL).
- Apache DataSketches: https://datasketches.apache.org/
