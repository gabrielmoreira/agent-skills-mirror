---
title: Natural experiments
category: By data, method, or people, in any field
description: "Effect of a cause the study did not assign: policy change, cutoff, instrument, matching."
x-claim-provenance:
- claim: Conventional standard errors in difference-in-differences studies with serially correlated outcomes severely understate the variation of the estimator, giving an effect significant at the 5 percent level for up to 45 percent of placebo interventions.
  source: https://doi.org/10.1162/003355304772839588
  scope: Bertrand, Duflo, and Mullainathan 2004, abstract.
- claim: Linear regressions with period and group fixed effects estimate weighted sums of treatment effects with weights that may be negative, so the coefficient can be negative while every average effect is positive.
  source: https://doi.org/10.1257/aer.20181169
  scope: de Chaisemartin and D'Haultfoeuille 2020, abstract.
- claim: Instruments that explain little of the variation in the explanatory variable can lead to large inconsistencies, and in finite samples the estimates are biased in the direction of ordinary least squares.
  source: https://doi.org/10.1080/01621459.1995.10476536
  scope: Bound, Jaeger, and Baker 1995, abstract.
- claim: Tests for earlier differences in trends can have low power, and going on only when they are passed can distort the estimate.
  source: https://doi.org/10.1257/aeri.20210236
  scope: Roth 2022, abstract.
- claim: High-order polynomials in regression discontinuity designs lead to noisy estimates, sensitivity to the degree of the polynomial, and poor coverage of confidence intervals.
  source: https://doi.org/10.1080/07350015.2017.1366909
  scope: Gelman and Imbens 2019, abstract.
- claim: Standard tests with cluster-robust errors can over-reject with few clusters, five to thirty.
  source: https://doi.org/10.1162/rest.90.3.414
  scope: Cameron, Gelbach, and Miller 2008, abstract.
- claim: Common models without a small-sample correction inflated type I error in trials that assigned groups, even with as many as 70 groups.
  source: https://doi.org/10.1186/s13063-016-1571-2
  scope: Kahan et al. 2016, abstract; simulation.
- claim: An instrument identifies the average effect for those whose participation it changes, under a condition on how it affects participation.
  source: https://doi.org/10.2307/2951620
  scope: Imbens and Angrist 1994, abstract.
---

Where a cause was not assigned by the study, an argument for causation has to say why the compared cases would have fared alike without it. Some designs find variation that is as good as chance, and others rest on a further assumption. Each common design has one that the data cannot prove:

- **Difference in differences:** without the change, both groups would have moved in parallel. Parallel movement beforehand supports this and does not establish it, and a test that finds no earlier difference may only have been too weak to find one. Where groups were affected at different times and to different degrees, the usual regression mixes comparisons and can even have the wrong sign.
- **Instrumental variables:** the instrument is itself as good as chance, changes the cause and moves nobody the opposite way, and affects the outcome only through the cause. A weak instrument gives estimates that can be far off and are biased toward the unadjusted one, and the estimate concerns only those whose conduct the instrument changed.
- **Regression discontinuity:** nothing else changes at the threshold, and people cannot place themselves on the better side of it. The estimate holds near the threshold, and curves of high degree fitted to all of the data make it unreliable.
- **Interrupted time series:** nothing else happened at the time of the change, and the earlier trend would have gone on. A series elsewhere without the change tests this.
- **Synthetic control:** a weighted mix of other places that followed the affected one before the change shows what it would have done after. With one affected place, the evidence is how unusual its gap is among the gaps found for places where nothing happened.
- **Matching and adjustment:** everything that matters was measured.

The strength of such a study lies in how it argues for its assumption, and in the places it looked where an effect should not appear: an earlier date, a group that was not touched, or an outcome that the cause cannot reach. How the change came about is the center of that argument, since a policy may be introduced where things were already changing. People may also act before a change that was announced, and a change in one place can reach its neighbors.

Observations share states, firms, schools, and years. In a difference in differences, outcomes that persist from year to year make the usual standard errors much too small, and a small number of groups needs methods made for it. No number is safe in general: the usual tests found too much with five to thirty groups in one study, and with as many as 70 in simulated trials that assigned groups.
