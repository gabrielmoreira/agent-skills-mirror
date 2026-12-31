---
title: Proofs and derivations
applicability:
- When a claim rests or will rest on a proof or a derivation
---

A generated proof reads as complete whether or not it is, so give the closest look to each step passed over with *clearly*, *similarly*, or *it follows*.

## The statement

Write the claim with every quantifier, domain, and assumption explicit, and define each term. A wrong proof may be a right proof of another statement.

## Attack before proof

Try to break the claim before proving it. Take the smallest cases, the extremes, the degenerate and empty ones, and the cases where an assumption barely holds, and search by computer where the objects can be enumerated or sampled. Check it against known special cases and limits, and for a physical derivation, against its dimensions. One counterexample settles the matter, and a failed search for one can show why the claim is true.

## The steps

For each step, name what permits it: a definition, an assumption, an earlier step, or a theorem whose own conditions are confirmed to hold here. Look hard at the places where arguments fail:

- exchanging limits, sums, integrals, or derivatives;
- dividing by, or taking the logarithm or root of, something that may be zero or negative;
- using an object before showing that it exists, or treating it as unique;
- a missing base case, or an induction step that fails for the first few values;
- cases that do not cover everything, or a loss of generality that was declared away;
- a constant that turns out to depend on what was meant to vary; and
- assuming what is to be proved, which can hide in a result that rests on it.

For a long argument, write out which step depends on which. Mark where each assumption is used. One that is never used means either that the theorem is stronger than stated or that a step is wrong.

## Checking by machine

Use a computer algebra system to confirm identities, and numerical evaluation to catch errors, not to establish the claim. A check of finitely many cases by a program, or a computation with proved bounds on its error, is itself a step of the proof where the reduction to it is proved and its code and output can be examined. Where a proof assistant is available, a formal proof is the strongest check of the steps. It establishes only the formal statement, so confirm that this statement says what is claimed and that nothing was assumed or left open to make it pass.

## Someone else's proof

Find the first step that does not follow, and state exactly what is missing. Then keep two questions apart: whether the proof can be repaired, and whether the claim is false. A broken proof leaves the claim open. Only a counterexample or a proof of the contrary refutes it.

## What to call the result

It is a theorem when every step holds, a conditional result when it rests on something unproved, which is then named in the statement, and a conjecture when it rests on cases and reasoning short of proof. Where a gap remains, show it at the place where it occurs.
