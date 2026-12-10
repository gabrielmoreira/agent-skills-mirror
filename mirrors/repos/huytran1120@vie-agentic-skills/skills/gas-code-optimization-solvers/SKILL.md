---
name: gas-code-optimization-solvers
description: Use for /gas-code-optimization-solvers. Use when a problem is really an optimization model, such as scheduling, routing, allocation, or fitting under constraints, and you want to formulate it for LP, MILP, CP-SAT, or convex solvers instead of hand-writing a heuristic.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Mathematical optimization solvers

## Recognize the class

| Model | Shape | Solvers |
|---|---|---|
| Linear program (LP) | Linear objective, linear constraints, continuous variables | HiGHS, GLPK, Gurobi, CPLEX, CLP |
| Mixed integer (MILP) | LP plus integer or binary variables | HiGHS, SCIP, CBC, Gurobi, CPLEX |
| Constraint programming | Discrete variables, logical and combinatorial constraints (all-different, intervals, no-overlap) | Google OR-Tools CP-SAT |
| Convex | Convex objective and constraints (least squares, norms, SOCP, SDP) | CVXPY with Clarabel, OSQP, SCS, MOSEK |
| Nonlinear nonconvex | General smooth functions | IPOPT (local), global solvers for small cases |
| Black box | No formula, expensive evaluations | Bayesian optimization, CMA-ES |

Modeling layers: PuLP, Pyomo, JuMP (Julia), CVXPY, OR-Tools model APIs, linopy.

## Workflow

1. Write the model on paper: decision variables, objective, constraints, units.
2. Start with a tiny instance where you know the answer.
3. Implement in a modeling layer, solve, check the solution satisfies every constraint independently in plain code.
4. Scale up. Watch solve time and the optimality gap for MILP.
5. Add a time limit and accept a gap when exact optimality is not needed.

## Formulation tips

- Tight formulations solve faster. Avoid big-M constraints with huge M; use the smallest valid M, or indicator constraints if the solver supports them.
- Break symmetry (identical machines, identical vehicles) with ordering constraints.
- Scale coefficients to similar magnitudes to avoid numerical trouble.
- For scheduling with intervals and no-overlap, CP-SAT is often much better than MILP.
- Use warm starts from a heuristic solution.

## Pitfalls

- Writing a custom greedy heuristic before checking whether a solver solves the real size in seconds.
- Nonconvex problems handed to convex tools; CVXPY checks disciplined convex programming rules and will reject them, which is a feature.
- Trusting a solution without verifying constraints in independent code.

## Checklist

- [ ] Problem class identified
- [ ] Paper model with variables, objective, constraints
- [ ] Tiny instance with known answer verified
- [ ] Independent constraint checker on solutions
- [ ] Time limit and accepted gap stated

## Sources

- Stephen Boyd and Lieven Vandenberghe, *Convex Optimization*, Cambridge University Press, 2004: https://web.stanford.edu/~boyd/cvxbook/
- H. Paul Williams, *Model Building in Mathematical Programming*, 5th ed., Wiley, 2013.
- Google OR-Tools: https://developers.google.com/optimization
- HiGHS: https://highs.dev/
- CVXPY: https://www.cvxpy.org/
- Diamond and Boyd, "CVXPY: A Python-Embedded Modeling Language for Convex Optimization", JMLR 17(83), 2016.
