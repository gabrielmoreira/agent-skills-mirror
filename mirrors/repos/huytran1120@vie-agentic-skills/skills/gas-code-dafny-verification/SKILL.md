---
name: gas-code-dafny-verification
description: Use for /gas-code-dafny-verification. Use when you want code-level verification with preconditions, postconditions, and loop invariants checked automatically by an SMT solver, using Dafny, or Verus, Prusti, or Kani for Rust, or Frama-C for C.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Auto-active verification (Dafny and friends)

You write specifications next to the code. The verifier turns them into logic and asks an SMT solver to prove them. No manual proof scripts for most code, but you must supply invariants.

## Dafny workflow

1. Write the method with `requires` (preconditions) and `ensures` (postconditions).
2. For every loop, add `invariant` clauses that hold before and after each iteration, and a `decreases` clause for termination.
3. Run the verifier (`dafny verify`, or the VS Code extension for live feedback).
4. When verification fails, add assertions to find where the reasoning breaks, then strengthen invariants or add lemmas.
5. Compile to C#, Java, Go, Python, or JavaScript when needed (`dafny build` with a target).

## Writing good invariants

- State the relation between loop variables and the final goal, for example "the prefix `a[..i]` is sorted and every element in it is less than or equal to every element after it".
- Include bounds (`0 <= i <= n`) explicitly.
- If the postcondition mentions a whole array, the invariant usually mentions the processed prefix.

## Rust and C options

- **Verus**: verified Rust with specs in a Rust-like syntax, SMT based.
- **Prusti**: annotations on normal Rust code, built on the Viper infrastructure.
- **Kani**: bounded model checker for Rust; proves properties for all inputs up to bounds, good for unsafe code and panics.
- **Frama-C with WP**: ACSL annotations for C.
- **SPARK**: subset of Ada with industrial use for proving absence of runtime errors.

## Pitfalls

- Specifications that are too weak (`ensures true`) verify trivially. Review specs as carefully as code.
- Timeouts on nonlinear arithmetic and quantifiers. Split lemmas, add triggers, or reduce quantifier use.
- `assume` statements or `{:axiom}` left in the code. Each one is a hole in the proof.

## Checklist

- [ ] Every public method has meaningful requires and ensures
- [ ] Every loop has invariants and a decreases clause
- [ ] No `assume` or axioms left without a written reason
- [ ] Verification runs in CI with a time limit

## Sources

- Dafny reference and tutorial: https://dafny.org/
- K. Rustan M. Leino, *Program Proofs*, MIT Press, 2023.
- Leino, "Dafny: An Automatic Program Verifier for Functional Correctness", LPAR 2010.
- Verus: https://github.com/verus-lang/verus
- Kani Rust Verifier: https://model-checking.github.io/kani/
- Frama-C: https://frama-c.com/
