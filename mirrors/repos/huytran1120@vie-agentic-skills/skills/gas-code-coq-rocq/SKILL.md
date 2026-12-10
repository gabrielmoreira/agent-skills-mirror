---
name: gas-code-coq-rocq
description: Use for /gas-code-coq-rocq. Use when working in the Rocq Prover (formerly Coq) to prove program or algorithm properties, extract verified code, or follow Software Foundations style development.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Rocq (formerly Coq)

Rocq is a proof assistant based on the Calculus of Inductive Constructions. The project was renamed from Coq to the Rocq Prover; older material and many libraries still say Coq.

## Typical uses

- Proving properties of functional programs and data structures.
- Verified compilers and systems (CompCert is the best-known example).
- Extracting certified code to OCaml or Haskell.

## Workflow

1. Define types and functions (`Inductive`, `Fixpoint`, `Definition`).
2. State lemmas (`Theorem`, `Lemma`).
3. Prove with tactics: `intros`, `induction`, `destruct`, `simpl`, `rewrite`, `apply`, `reflexivity`, `lia` (linear arithmetic), `auto` and `eauto`, `inversion`.
4. Build small helper lemmas; big proofs should be chains of small ones.
5. Finish with `Qed`. `Admitted` marks an unproved lemma; track and remove them. `Print Assumptions` lists axioms a theorem depends on.

## Libraries and tooling

- The standard library, plus math-comp and SSReflect for large-scale mathematics, stdpp and Iris for program logics and concurrency.
- Equations for well-founded recursion with nice reasoning principles.
- Use the Rocq Platform for a consistent set of packages; manage projects with `dune` or `_CoqProject` plus `coq_makefile`.
- Editors: VsRocq or coq-lsp for VS Code, Proof General for Emacs.

## Extraction

`Extraction` produces OCaml, Haskell, or Scheme code from definitions. The proof covers the Rocq definitions, not the extraction process or the target runtime. Note that in reports.

## Pitfalls

- Induction on the wrong variable or without generalizing (`generalize dependent`) first.
- Over-reliance on automation that makes proofs brittle when definitions change.
- Mixing library versions; pin them through the platform or opam lock files.

## Checklist

- [ ] Definitions and statements reviewed against intent
- [ ] No `Admitted` left; `Print Assumptions` reviewed
- [ ] Versions pinned, project builds from scratch
- [ ] Extraction trust assumptions written down if used

## Sources

- Rocq Prover: https://rocq-prover.org/
- Pierce et al., *Software Foundations*: https://softwarefoundations.cis.upenn.edu/
- Bertot and Casteran, *Interactive Theorem Proving and Program Development: Coq'Art*, Springer, 2004.
- Xavier Leroy, "Formal Verification of a Realistic Compiler", Communications of the ACM 52(7), 2009 (CompCert).
- Adam Chlipala, *Certified Programming with Dependent Types*, MIT Press, 2013: http://adam.chlipala.net/cpdt/
