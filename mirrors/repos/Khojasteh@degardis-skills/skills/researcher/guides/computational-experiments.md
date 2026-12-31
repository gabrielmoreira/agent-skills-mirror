---
title: Computational experiments and simulation
applicability:
- When evidence comes or would come from running a model, an algorithm, or a system
x-claim-provenance:
- claim: Verification and validation are distinct in computational science, succinctly "solving the equations right" and "solving the right equations", and verification of a code is distinct from verification of a calculation.
  source: https://doi.org/10.2514/2.457
  scope: Roache 1998, abstract; the quoted phrases are the paper's, credited there to earlier authors.
- claim: Most compared generative models reached similar scores with enough hyperparameter optimization and random restarts, which suggests that improvements can arise from computational budget and tuning more than from algorithmic changes.
  source: https://doi.org/10.48550/arXiv.1711.10337
  scope: Lucic et al. 2018, abstract; generative adversarial networks.
- claim: Variance due to data sampling, parameter initialization, and hyperparameter choice affects benchmark results markedly.
  source: https://doi.org/10.48550/arXiv.2103.03098
  scope: Bouthillier et al. 2021, abstract; machine-learning benchmarks.
---

A returned result is not yet evidence. Whether it is depends on two separate questions: whether the program computes what it is meant to, and whether what it is meant to compute stands for what is being claimed.

## Does it compute what it should

Test it where the answer is known: a case solved by hand, a limiting case, a quantity that must be conserved, a problem constructed to have a chosen solution. Refine the step, the grid, or the number of samples until the result stops changing by more than matters, and report that this was done. A calculation can be wrong in a correct program when it is too coarse or stopped too soon, so check the calculation as well as the code.

## Does it stand for the claim

Compare the model with observations that were not used to build or tune it. Where there are none, claims are about the model, and say so. Give each parameter its source, find which ones the conclusion depends on, and carry their uncertainty through to it.

## Fair comparison

A method is better than another only when both had the same chance. Compare with the strongest alternative available and not the most convenient, on the same cases, with the same data, computing budget, and effort in tuning. Include the simplest method that might do. Where a method has several new parts, remove each in turn, and together those that could stand in for each other, to show which of them matter.

Choose the test problems and the measure of success by a rule fixed before seeing results, include some where the method should do badly, and report all of them.

## Chance

Where anything is random, repeat with different seeds and report the number of runs and their spread, not the best one. A difference between methods means something only against the variation of each across seeds, data, and settings. Fixing one seed hides that variation and does not remove it.

## Selection

Tune on one set of cases and judge on another that had no part in any choice, once. Where cases are few, repeat the tuning and the judging together on many divisions of them instead. The best of many configurations is partly the luckiest, so the number tried belongs with the result.

## A result that looks too good

Before believing it, feed the experiment something that should fail: shuffled labels, random input, the method with its main idea removed. If the good result persists, the experiment measures something else. Look first for information from the answer that reached the method, then for a trivial solution or a defect in the scoring.

## Running it

Start with a small version that exercises every step from input to final table. It exposes defects cheaply. Save results as they are produced, together with the configuration that produced each, so that a stopped run loses little and every number can be followed to its run.
