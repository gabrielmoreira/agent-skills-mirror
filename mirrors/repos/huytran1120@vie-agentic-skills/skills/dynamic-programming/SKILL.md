---
name: dynamic-programming
description: Dynamic programming and memoization. Use for optimal substructure problems.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---
## Pattern

1. Define state clearly (what is known at a subproblem).
2. Write the recurrence.
3. Identify base cases.
4. Evaluate bottom-up or top-down with memo.
5. Reconstruct the solution if required (parent pointers).

## Common families

Knapsack / subset sum, LCS / edit distance, interval scheduling DP, tree DP, digit DP, path-count on DAGs.

## Complexity

State count × transition cost. If state explodes, reconsider greedy, graph search, or approximation.
