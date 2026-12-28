---
title: Experiment design
applicability:
- When a run's result will be reported as a measurement
- When a run's result will decide which of several alternatives the work adopts or reports as better, such as a change or what it replaces
x-claim-provenance:
- claim: The sample size an experiment needs is influenced by the population standard deviation, the chosen error rates, and the difference or shift to be detected; lacking an exact standard deviation, start from an estimate based on a previous experiment or a sample standard deviation and iterate.
  source: https://www.itl.nist.gov/div898/handbook/prc/section2/prc222.htm
  scope: NIST/SEMATECH e-Handbook of Statistical Methods, section 7.2.2.2, Sample sizes required.
- claim: For approximately normal data, the confidence limits of a standard deviation are the sample value multiplied by the square root of n-1 over a chi-square quantile with n-1 degrees of freedom; from that distribution, three observations show less than half the true value with probability 1-exp(-1/4), about 0.22.
  source: https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/sdconfli.htm
  scope: The source gives the limits; the probability is computed from the distribution they use.
- claim: Varying one factor at a time does not show interactions between factors.
  source: https://www.itl.nist.gov/div898/handbook/pri/section2/pri212.htm
  scope: NIST/SEMATECH e-Handbook of Statistical Methods, section 5.2.1.2, One variable at a time.
- claim: Nuisance factors that can be controlled are held constant within blocks in which the factor of interest varies, and randomization reduces the effect of the rest.
  source: https://www.itl.nist.gov/div898/handbook/pri/section3/pri332.htm
  scope: NIST/SEMATECH e-Handbook of Statistical Methods, section 5.3.3.2, Randomized block designs.
- claim: Pseudoreplication is the use of inferential statistics to test for treatment effects where treatments are not replicated, though samples may be, or replicates are not statistically independent.
  source: https://doi.org/10.2307/1942661
  scope: Hurlbert, Pseudoreplication and the Design of Ecological Field Experiments, Ecological Monographs 54(2), 1984, abstract.
- claim: A significance calculation assumes a sample size fixed in advance, and stopping as soon as a result is significant makes a false positive several times more likely than the stated level.
  source: https://www.evanmiller.org/how-not-to-run-an-ab-test.html
- claim: Repeating a pairwise comparison procedure over all possible pairs does not keep the significance level specified for a single comparison.
  source: https://www.itl.nist.gov/div898/handbook/prc/section4/prc47.htm
  scope: NIST/SEMATECH e-Handbook of Statistical Methods, section 7.4.7, How can we make multiple comparisons?
- claim: A benchmark executed and then ignored until it has completed is passive benchmarking; analyzing performance while the benchmark is still running confirms that it tests what was intended.
  source: https://www.brendangregg.com/activebenchmarking.html
  scope: Page last updated 20-Apr-2014.
- claim: A warm-up phase before measurement keeps cold caches and just-in-time compilation from distorting the measurements, an estimate of iteration time taken during it scales the measurement that follows, and a confidence interval is more helpful than a single estimate.
  source: https://bheisler.github.io/criterion.rs/book/analysis.html
  scope: Criterion.rs user guide, Analysis Process.
- claim: Test data should never be used to make choices about the model.
  source: https://scikit-learn.org/stable/common_pitfalls.html
---

An experiment is worth what it lets someone decide. Design it backward from that decision and spend only what the decision needs: a long run whose result cannot be told from noise has settled nothing. A run shows only what happened in it; what it says about anything not run depends on how the runs were chosen.

## Question

State what will be decided or reported, the inputs and conditions it must hold for, who uses it, and the smallest difference between alternatives, or the precision of a figure, that would change what they do. Fix what will be observed and how it answers the question before any result is seen, including which result would count against the expected answer. Where what is observed only stands in for what is asked, say what ties the two. Where a case is judged rather than read off, fix how, and keep from the judge, where possible, which alternative produced it. If no possible result would change the decision, do not run.

## Influences on the answer

The answer can shift or reverse with the input, in its makeup as much as its size; with the state, configuration, machine, or load a run meets; and, where anything is random or judged, from one run to the next, which a fixed seed hides rather than removes. Work out from how the thing under test operates which of these can move the answer: a cache gains by how often keys repeat, however many there are, and a rule that matches text depends on how the text it meets is written. Vary each one that the answer must hold across, and include the conditions in which the thing under test should do worst, since runs made only where it should do well cannot show where it fails. Run those that can act on each other in combination too, since changing one at a time never shows what they do together. Where the way it operates does not tell, vary what varies in use.

## Cases

A case is one input under one set of conditions. Evidence about what was not run comes from cases that differ in the ways the answer must hold across. Repeating one case shows how much that case varies and nothing about another, and cases made by one generator, taken from one source, or altered from one original differ only in what that origin varies, however many there are. Where the answer covers few enough cases, run them all. Otherwise take them from real use where the work can, by a rule blind to how any alternative does on them, the rare and hard ones included. Where cases have to be made, make them differ in what can move the answer, and say that they were made.

A case that an alternative was built or tuned on, the one that prompted a change included, shows that alternative at its best, not how it does elsewhere. Where the answer must hold beyond such cases, decide it on others. Choosing among variants, measures, or groups of cases by their results uses cases up in the same way, since the best of many is partly the luckiest, so confirm the choice on cases that had no part in it.

## Comparison

Between alternatives, hold equal everything except what distinguishes them, including the effort spent tuning each and when and in what order they run, and where something else had to differ, say so beside the result. Run every alternative on the same cases and compare them case by case, so that differences among cases do not hide the one between alternatives. When it applies, read [[guide:performance-comparisons]] for what that takes.

## Cheapest sufficient run

Prefer, in this order: evidence that already exists and still matches the question; an observation that does not vary between runs, such as a count of operations, which needs no repetition but as many different cases as any other; a reduced run; and only then the full one. A run can be reduced in any respect whose effect on the answer is known. Where the quantity asked about grows with size, measure several sizes, since two cannot show whether the growth bends, extend the trend only as far as they support it and only for the kind of input measured, and say that the figure is extrapolated. Run in full when the question is about an effect that appears only there, such as a resource being exhausted, and say what makes it so.

Prepare once what the runs share, and supply what differs between them as each one starts, unless that would change what is observed, as when a compiler would otherwise have built the value into the code.

## Pilot

Before a run not already known to be short, carry out a few small units of whatever it repeats, such as iterations or cases. The pilot gives the cost of a unit, and from it that of the full run; a first estimate of the spread between units, once any effect of starting up is past; and evidence that the setup observes the intended thing in the intended configuration and can tell alternatives apart. One alternative run against itself shows the difference that arises when nothing differs, and cases that every alternative handles fully, or that none does, separate nothing.

## Amount

The number of units needed follows from the spread and the difference to detect: more where the observation is noisier or the difference smaller, few where the difference is many times the spread. Repeating beyond that buys nothing. For an answer about many inputs, the spread that counts is how much the difference varies from case to case, which more runs of the same cases do not reduce. Rare events and tails are settled by how often they turn up, not by how many units ran: a fault that strikes one run in ten stays out of twenty runs about one time in eight.

A few units cannot be made to say more by calculation. The spread they show is a guess: that of three is less than half the true one about one time in five. An average, an interval, or a significance test only makes the guess look settled. A few can show that something happens, or that a difference is many times the spread. They cannot settle a small difference, a rate, or an answer for inputs unlike them, and where leaving out one case would change such an answer, there are too few: run more, or answer a narrower question.

## Limit and stop

Set the limit [[principle:running-commands]] requires in proportion to what the decision is worth, and name the observations that stop the run before it: the answer is clear by a mark set before the run, the run cannot finish inside the limit, or it shows a sign of measuring the wrong thing. Without that mark, a run stops when chance favors the hoped-for result. Where the estimate exceeds the limit, reduce the design rather than the rigor: fewer alternatives, a run reduced in the ways above, or a narrower question whose boundary is stated, never fewer units than the question needs.

## Observation during the run

While it runs, check that it exercises what the question is about, in the intended configuration, and that nothing else is deciding the result, as when a load test is limited by the machine generating the load. Left unattended, it can spend its whole limit on a misconfiguration.

## Result

Look at the cases before any summary. Where alternatives win on different kinds of case, an average only reflects the mix that was run: report each kind, and weigh them by their share in use where one answer is needed. Every case run counts, failed, unfinished, and odd ones included, unless a rule fixed before the run excludes it.

Report the result with its spread, or unit by unit where there are only a few, with the number of cases and of runs and the conditions that produced it. Say which of the stated outcomes it supports, and name what it must hold for that was not tried. A result that cannot separate the outcomes is reported as inconclusive, not as showing the alternatives equal, with what would separate them. Running the same design again does not make it conclusive: change the design, as by adding cases, or stop.
