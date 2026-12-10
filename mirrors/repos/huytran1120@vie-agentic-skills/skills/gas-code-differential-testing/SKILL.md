---
name: gas-code-differential-testing
description: Use for /gas-code-differential-testing. Use when there is no easy oracle for correctness and you want differential testing against another implementation, metamorphic relations, or random program generation to expose bugs in compilers, numerics, and data systems.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Differential and metamorphic testing

When you cannot say what the right output is, you can still say that two things should agree.

## Differential testing

Run the same input through two or more implementations and compare.

- Old version versus new version (refactors, performance rewrites from `gas-code-perf-loop`).
- Your implementation versus a reference library or a slow, simple version.
- Two compilers or interpreters on the same program (Csmith found hundreds of bugs in GCC and LLVM this way).
- Two databases on the same query (SQLancer uses related ideas for DBMS testing).
- CPU versus GPU kernel output within tolerances.

Combine with generated inputs (`gas-code-property-based-testing`, `gas-code-fuzzing`).

## Metamorphic testing

Define relations between inputs and outputs that must hold even when the exact output is unknown.

- Search: adding a filter never increases the result count.
- Numerics: `sin(x) == sin(pi - x)` within tolerance; scaling inputs scales outputs for linear operators.
- ML models: small, label-preserving input changes should not flip predictions (robustness), with care about what counts as label-preserving.
- Compilers: adding dead code must not change program output (equivalence modulo inputs, EMI).
- Databases: a query partitioned into disjoint `WHERE` parts returns the union of the parts (ternary logic partitioning, as in SQLancer).

## Handling differences

- Decide the tolerance for floating point before you look at results (`gas-code-numerical-stability`).
- Canonicalize outputs (sort unordered results, normalize whitespace) before comparing.
- Minimize failing inputs automatically (delta debugging) before filing a bug.

## Pitfalls

- Both implementations sharing the same bug (same library underneath). Choose independent references.
- Undefined or implementation-defined behavior in generated programs causing false alarms. Generators must avoid it, as Csmith does.

## Checklist

- [ ] Independent reference or metamorphic relations written down
- [ ] Generated inputs with automatic minimization
- [ ] Tolerances and canonicalization fixed in advance
- [ ] Every difference triaged to a bug in one side, the spec, or the test

## Sources

- William McKeeman, "Differential Testing for Software", Digital Technical Journal 10(1), 1998.
- Yang, Chen, Eide, Regehr, "Finding and Understanding Bugs in C Compilers", PLDI 2011 (Csmith).
- Chen et al., "Metamorphic Testing: A Review of Challenges and Opportunities", ACM Computing Surveys 51(1), 2018.
- Le, Afshari, Su, "Compiler Validation via Equivalence Modulo Inputs", PLDI 2014.
- Rigger and Su, "Finding Bugs in Database Systems via Query Partitioning", OOPSLA 2020; SQLancer: https://github.com/sqlancer/sqlancer
- Andreas Zeller and Ralf Hildebrandt, "Simplifying and Isolating Failure-Inducing Input", IEEE TSE 28(2), 2002.
