---
name: gas-code-lean-proofs
description: Use for /gas-code-lean-proofs. Use when a result needs a machine-checked proof in Lean 4, whether a mathematical lemma, an algorithm's correctness, or a verified functional program, using Mathlib and tactic-based proving.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Lean 4 proofs

Lean 4 is a functional programming language and an interactive theorem prover. Mathlib is its large library of formalized mathematics.

## Setup

- Install with `elan` (the Lean toolchain manager). Create a project with `lake new myproj math` to depend on Mathlib, then `lake exe cache get` to download prebuilt Mathlib files.
- Use VS Code with the Lean 4 extension. The infoview shows goals and hypotheses at the cursor; you cannot work without it.

## Workflow

1. **State the theorem precisely.** Most time is lost on wrong or too-strong statements. Check the statement on examples with `#eval` or `#check` first.
2. **Search before proving.** Mathlib likely has the lemma. Use `exact?`, `apply?`, and `rw?` suggestion tactics, the Mathlib documentation search, and Loogle for searching by type pattern.
3. **Sketch with `sorry`.** Break the proof into `have` steps, each closed by `sorry`, then fill them in one by one.
4. **Use automation.** `simp`, `omega` (linear integer and natural arithmetic), `linarith` and `nlinarith`, `norm_num`, `ring`, `field_simp`, `decide` for small decidable goals, `aesop` for search.
5. **Induction and cases.** `induction n with ...`, `cases h`, `rcases`, `obtain`. Strengthen the induction hypothesis (generalize variables first) when the proof gets stuck.
6. **No `sorry` left.** `#print axioms myTheorem` shows whether it depends on `sorryAx` or extra axioms.

## Verifying programs

- Write the function in Lean, then prove properties about it (for example that a sort returns a sorted permutation).
- Prefer structural recursion; for other recursion provide a `termination_by` measure and prove it decreases.
- Keep executable code and proofs separate when performance matters.

## Pitfalls

- Fighting coercions between `Nat`, `Int`, and `Real`. Use `push_cast` and state lemmas in the type you actually work in.
- Natural number subtraction truncates at zero (`3 - 5 = 0` in `Nat`). Many false statements come from this.
- Version drift: Mathlib changes fast. Pin the toolchain and Mathlib revision in `lean-toolchain` and the lake manifest.

## Checklist

- [ ] Statement checked on examples
- [ ] Mathlib searched for existing lemmas
- [ ] No `sorry`; `#print axioms` reviewed
- [ ] Toolchain and Mathlib versions pinned
- [ ] Builds with `lake build` from a clean checkout

## Sources

- Theorem Proving in Lean 4: https://lean-lang.org/theorem_proving_in_lean4/
- Functional Programming in Lean: https://lean-lang.org/functional_programming_in_lean/
- Mathematics in Lean: https://leanprover-community.github.io/mathematics_in_lean/
- Mathlib documentation: https://leanprover-community.github.io/mathlib4_docs/
- de Moura and Ullrich, "The Lean 4 Theorem Prover and Programming Language", CADE 2021.
