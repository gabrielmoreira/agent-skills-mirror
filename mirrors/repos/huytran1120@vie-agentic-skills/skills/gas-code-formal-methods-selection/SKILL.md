---
name: gas-code-formal-methods-selection
description: Use for /gas-code-formal-methods-selection. Use when someone asks for formal verification or proofs and you need to pick the right tool for the job, from lightweight model checking to SMT-backed verifiers to full proof assistants, and scope the effort honestly.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Choosing a formal method

Formal methods range from an afternoon of model checking to years of proof engineering. Pick the lightest tool that answers the question.

## Questions first

1. What property matters? Safety ("never two leaders"), liveness ("every request eventually completes"), functional correctness ("this sort sorts"), absence of runtime errors, security (noninterference)?
2. Is the risk in the design or in the code? Design bugs in distributed protocols are cheap to find with a model. Code bugs need code-level tools.
3. How much effort is acceptable? Hours, weeks, or a research project.

## Map

| Need | Tool family | Examples | Skill |
|---|---|---|---|
| Design of a concurrent or distributed protocol | Model checking a spec | TLA+ with TLC or Apalache, Alloy, P language, SPIN | `gas-code-tla-plus` |
| Function-level correctness in a verification-aware language | Auto-active verifiers backed by SMT | Dafny, Why3, Verus (Rust), Prusti (Rust), Frama-C WP (C), SPARK (Ada) | `gas-code-dafny-verification` |
| Constraint solving, symbolic execution, checking equivalence | SMT solvers | Z3, cvc5, KLEE, CBMC, Kani (Rust) | `gas-code-smt-solvers` |
| Deep mathematical proofs, verified compilers, kernels | Interactive proof assistants | Lean 4, Rocq (formerly Coq), Isabelle/HOL, Agda | `gas-code-lean-proofs`, `gas-code-coq-rocq` |
| Whole-codebase bug finding without proofs | Static analysis | CodeQL, Infer, Clang Static Analyzer, Astree | `gas-code-static-analysis` |
| Cheap high-yield checking of implementations | Testing with generated inputs | Property-based tests, fuzzing | `gas-code-property-based-testing`, `gas-code-fuzzing` |

## Honest scoping

- Model checking finds bugs in a bounded model. "TLC found no errors" means none within the explored state space, not a proof for all sizes. Say so.
- A proof is only as good as the specification. Review the spec with domain experts; verify that the spec rules out the bugs you care about.
- Verified code still depends on unverified parts: the compiler, OS, hardware, and the trusted base of the tool. List them.
- Industrial experience (Amazon Web Services, Microsoft, and others) shows lightweight specs of critical designs pay off quickly. Full functional verification is reserved for small, critical cores.

## Workflow

1. Write the property in plain language first.
2. Pick the tool from the map.
3. Start with the smallest model or function that exhibits the risk.
4. Run, fix spec or code, repeat.
5. Report what was verified, under which assumptions and bounds, and what was not.

## Checklist

- [ ] Property stated in plain language
- [ ] Design versus code risk decided
- [ ] Tool chosen from the map with effort estimate
- [ ] Bounds, assumptions, and trusted base written in the report

## Sources

- Newcombe et al., "How Amazon Web Services Uses Formal Methods", Communications of the ACM 58(4), 2015.
- Hillel Wayne, *Practical TLA+*, Apress, 2018; and https://learntla.com/
- Daniel Jackson, *Software Abstractions: Logic, Language, and Analysis* (Alloy), revised ed., MIT Press, 2012.
- Leino, *Program Proofs*, MIT Press, 2023 (Dafny).
