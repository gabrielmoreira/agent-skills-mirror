---
title: Algorithms and optimization
category: By field
description: Complexity, solvers, and operations research.
x-claim-provenance:
- claim: For any optimization algorithm, elevated performance over one class of problems is offset by performance over another class.
  source: https://doi.org/10.1109/4235.585893
  scope: Wolpert and Macready 1997, abstract; the theorems treat all algorithms uniformly.
- claim: The performance of mixed-integer programming solvers varies when the computing platform changes, when rows or columns of a model are permuted, or when seemingly neutral changes are made to the solution process, and benchmark results can be severely misread if this is not taken into account.
  source: https://doi.org/10.1287/educ.2013.0112
  scope: Lodi and Tramontani 2013, abstract.
- claim: Most of the many recent metaheuristic methods presented as novel are based on a metaphor of some natural or man-made process, a line of research said to threaten scientific rigor.
  source: https://doi.org/10.1111/itor.12001
  scope: Sörensen 2015, abstract.
---

A theorem about an algorithm holds for its model of computation and says nothing about what the model leaves out, such as constants, the memory hierarchy, or typical inputs. A test holds for the implementation, the machine, and the problems it ran on. Neither replaces the other, and a paper is judged by the kind of evidence it chose.

Asymptotic bounds depend on the model of computation and on what is counted. Worst case, average over a stated distribution, amortized, and expected over the algorithm's own randomness are different claims. A lower bound applies only to the class of algorithms it was proved for, and a hardness result may rest on an unproved conjecture, which then belongs in the statement.

In optimization, a claim says how good a solution is and how that is known. An exact method proves that its solution is the best, or reports the gap between it and a bound. An approximation algorithm guarantees a ratio to the best solution in the worst case. A heuristic guarantees nothing, so its solutions are measured against a bound, against the best solution known, or against another method given the same time.

Averaged over all possible problems, no method that searches by trying solutions and seeing their value beats another, so a claim that one such method is better needs to say for which class of problems. This does not touch a method that uses known structure of the problem, or one that does the same work faster. Problems generated at random can have another structure than those that arise in practice, and a public collection of test problems can become what new methods are tuned to.

The running time of a solver moves with things that look irrelevant, such as the order of the rows and columns, the machine, or the random seed. A small advantage on a few problems can come from that alone. Averages over problems can be ruled by the hardest few, and problems that hit the time limit have no running time to average.

A general heuristic may be presented through a metaphor, such as a swarm or a flow of water. What can be compared with earlier work is the rule the method follows, stated without the metaphor, and the same rule can appear under two of them.

In a model for a decision, the best solution is best for the model. Whether it is good for the decision depends on the objective, the constraints, and the data, and on how well it holds when they turn out otherwise.

The field publishes in conferences as well as journals, with preprints alongside, so the newest related work may not be in a journal.
