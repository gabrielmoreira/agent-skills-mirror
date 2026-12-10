---
name: gas-code-approximation-algorithms
description: Use for /gas-code-approximation-algorithms. Use when a problem is NP-hard at the needed scale and you must choose between exact solvers, approximation algorithms with guarantees, and heuristics, and report solution quality honestly.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Approximation algorithms and hard problems

## First, confirm hardness and size

- Many "hard" problems are fine at real sizes. Try an exact solver first (`gas-code-optimization-solvers`): MILP and CP-SAT solve many scheduling, routing, and packing instances with thousands of variables.
- Look for special structure that makes the problem easy: trees, bipartite graphs, bounded treewidth, small parameters (fixed-parameter tractable algorithms), or matroid structure where greedy is optimal.

## Options when exact is too slow

| Approach | Guarantee | Examples |
|---|---|---|
| Approximation algorithm | Provable ratio to optimum | Greedy set cover (ln n factor), 2-approximation for vertex cover, Christofides for metric TSP (1.5), PTAS for knapsack and Euclidean TSP |
| LP relaxation plus rounding | Ratio from the analysis, plus an instance-specific bound from the LP value | Facility location, scheduling |
| Local search and metaheuristics | Usually none, but strong in practice | 2-opt and Or-opt for routing, simulated annealing, tabu search, genetic algorithms, large neighborhood search |
| Solver with time limit | Reported optimality gap per instance | MILP with a gap |

## Report quality honestly

- Always compute a **lower bound** (for minimization) when possible: the LP relaxation, a Lagrangian bound, or the solver's best bound. Report the gap between your solution and the bound. "Within 3% of a proven bound" beats "looks good".
- Compare against a simple baseline (greedy) and the best known solutions for standard benchmark instances if the problem has a benchmark library (TSPLIB, MIPLIB, and similar).
- State the approximation ratio only if you implemented the algorithm that carries it, exactly as specified.

## Engineering tips

- Start with greedy plus local search. It is often within a few percent.
- Use incremental evaluation in local search (update the objective by the delta of a move) for big speedups.
- Seed and log randomness in metaheuristics (`gas-code-randomized-algorithms`); report results over several seeds.

## Pitfalls

- Claiming a guarantee for a heuristic.
- Tuning heuristics on the same instances you report results on.
- Ignoring constraints that the theoretical algorithm assumed (metric TSP requires the triangle inequality).

## Checklist

- [ ] Exact solver tried at real size
- [ ] Special structure checked
- [ ] Lower or upper bound computed, gap reported
- [ ] Results over several seeds and separate tuning and test instances

## Sources

- Vijay V. Vazirani, *Approximation Algorithms*, Springer, 2001.
- David P. Williamson and David B. Shmoys, *The Design of Approximation Algorithms*, Cambridge University Press, 2011: https://www.designofapproxalgs.com/
- Cygan et al., *Parameterized Algorithms*, Springer, 2015.
- Garey and Johnson, *Computers and Intractability: A Guide to the Theory of NP-Completeness*, W. H. Freeman, 1979.
- Gerhard Reinelt, "TSPLIB: A Traveling Salesman Problem Library", ORSA Journal on Computing 3(4), 1991.
