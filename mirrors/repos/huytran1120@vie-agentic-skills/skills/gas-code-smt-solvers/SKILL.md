---
name: gas-code-smt-solvers
description: Use for /gas-code-smt-solvers. Use when a problem can be stated as logical constraints, such as configuration checking, test input generation, scheduling puzzles, equivalence checks, or symbolic execution, and you want to encode it for Z3 or cvc5.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# SMT solvers

An SMT solver decides whether a formula over theories (integers, reals, bit-vectors, arrays, strings, uninterpreted functions) has a satisfying assignment, and returns a model if it does.

## Good uses

- Proving two implementations equivalent for all inputs (bit-vector arithmetic, compiler peephole rewrites).
- Finding inputs that reach a branch or violate an assertion (symbolic execution: KLEE for LLVM bitcode, angr for binaries, CBMC for C).
- Checking configurations or access policies for conflicts.
- Small scheduling and allocation problems with complex logical side conditions (for pure optimization at scale, prefer `gas-code-optimization-solvers`).

## Workflow with Z3 (Python API)

```python
from z3 import BitVec, Solver, sat
x = BitVec("x", 32)
s = Solver()
# claim: (x & (x - 1)) == 0 means x is a power of two or zero
s.add((x & (x - 1)) == 0, x != 0, (x & -x) != x)
print(s.check())  # unsat means the claim holds for all 32-bit x
```

1. Pick theories that match the semantics. Use bit-vectors for machine integers (overflow behaves like hardware), not mathematical integers.
2. Assert the negation of what you want to prove. `unsat` means proven; `sat` gives a counterexample.
3. Keep formulas quantifier-free when possible. Quantifiers can make solvers slow or return `unknown`.
4. Set timeouts and handle `unknown`.

## Encoding tips

- Name intermediate terms; incremental solving (`push`, `pop`) for many related queries.
- Symmetry breaking constraints can speed up search.
- For optimization, Z3 has `Optimize`; for big linear problems MILP solvers are usually faster.

## Pitfalls

- Using unbounded integers to model 32-bit code and missing overflow bugs.
- Reading `unknown` as `unsat`.
- Floating point: SMT has an IEEE float theory, but it is slow; consider bounds or abstraction.

## Checklist

- [ ] Theory matches real semantics (bit-vectors for machine ints)
- [ ] Negated goal asserted, result interpreted correctly
- [ ] Timeouts set, `unknown` handled
- [ ] Counterexamples turned into regression tests

## Sources

- Leonardo de Moura and Nikolaj Bjorner, "Z3: An Efficient SMT Solver", TACAS 2008.
- Programming Z3 (tutorial): https://theory.stanford.edu/~nikolaj/programmingz3.html
- cvc5: https://cvc5.github.io/
- Cadar, Dunbar, Engler, "KLEE: Unassisted and Automatic Generation of High-Coverage Tests for Complex Systems Programs", OSDI 2008.
- SMT-LIB standard: https://smt-lib.org/
- Kroening and Strichman, *Decision Procedures*, 2nd ed., Springer, 2016.
