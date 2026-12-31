---
title: Statistical analysis
applicability:
- When a conclusion is or will be drawn from numerical data
x-claim-provenance:
- claim: Pseudoreplication is the use of inferential statistics to test for treatment effects where treatments are not replicated or replicates are not statistically independent.
  source: https://doi.org/10.2307/1942661
  scope: Hurlbert 1984, abstract.
- claim: Conditioning on a common effect of two variables, one the exposure or its cause and the other the outcome or its cause, produces selection bias; adjusting for variables affected by prior exposure shares this structure.
  source: https://doi.org/10.1097/01.ede.0000135174.63482.43
  scope: Hernán, Hernández-Díaz, and Robins 2004, abstract.
- claim: Estimating direct effects without bias requires the absence of unmeasured confounding both for the exposure and the outcome and for the intermediate variable and the outcome, and stratifying on the intermediate variable may be flawed.
  source: https://doi.org/10.1093/ije/31.1.163
  scope: Cole and Hernán 2002, abstract.
- claim: With exposures or treatments that vary over time, standard approaches for adjustment of confounding are biased when there are time-dependent confounders that are also affected by previous treatment.
  source: https://doi.org/10.1097/00001648-200009000-00011
  scope: Robins, Hernán, and Brumback 2000, abstract.
- claim: Changes in statistical significance are often not themselves statistically significant.
  source: https://doi.org/10.1198/000313006X152649
  scope: Gelman and Stern 2006, abstract.
- claim: Using power calculations after the fact to interpret a nonsignificant result is fundamentally flawed.
  source: https://doi.org/10.1198/000313001300339897
  scope: Hoenig and Heisey 2001, abstract.
- claim: Teams given the same data and question reached widely varying estimates through defensible analytic choices.
  source: https://doi.org/10.1177/2515245917747646
  scope: Silberzahn et al. 2018, abstract; 29 teams; the corrigendum of 2018 could not be opened.
- claim: Seventy-three research teams testing one hypothesis with the same data reported widely diverging findings and conclusions.
  source: https://doi.org/10.1073/pnas.2203150119
  scope: Breznau et al. 2022, abstract; the correction of 2024 replaces Figure 1 only.
- claim: Data leakage was found in 17 fields that adopted machine learning, affecting 294 papers, in some cases leading to wildly overoptimistic conclusions.
  source: https://doi.org/10.1016/j.patter.2023.100804
  scope: Kapoor and Narayanan 2023, abstract.
- claim: Regression to the mean makes natural variation in repeated data look like real change, and is more noticeable when a sample is selected by its baseline value.
  source: https://doi.org/10.1093/ije/dyh299
  scope: Barnett, van der Pols, and Dobson 2005, abstract.
- claim: The use of correlation to assess agreement between two methods of measurement is misleading.
  source: https://doi.org/10.1016/S0140-6736(86)90837-8
  scope: Bland and Altman 1986, abstract; clinical measurement.
---

## The quantity

Name the quantity that answers the question before choosing a method: a difference, a rate, a risk, a slope, an error on new cases, in which population, and over what period. A method chosen from the type of the data alone answers whatever question it was made for.

## The unit

Settle first what the answer is about. For a population, the number of cases is the number of things that were independently sampled or assigned, whether single members or whole groups of them, and not the number of measurements: ten readings from each of three animals are three cases, and forty schools assigned by chance are forty, however many pupils were tested. For one object, one person, or a constant, it is the number of independent readings or periods, and the result holds for that one. Where the data hold every member and the answer is about exactly these, nothing was sampled: give the figure with its errors of counting and measurement, and no interval for sampling. Where the answer reaches beyond them, to a process or to another time, treat them as cases of that, and say so. Treating dependent measurements as independent misstates the uncertainty, and can make it look far smaller than it is. Use a method that carries the grouping, repetition, or order in time that the data have. Where cases had unequal chances of being included or assigned, as in a survey that samples some groups more heavily than others, carry those chances into the estimate as well, or the result will not hold for the population it names. This is not needed where the design or the model already makes the quantity independent of them, as with an odds ratio from a study that compares chosen cases with controls. A relation between the averages of groups is not a relation between their members.

## The model

Know which assumptions the result depends on, and check those by looking at the data and at what the model leaves unexplained rather than only by a test, since a test can pass a serious failure in a small sample and flag a trivial one in a large sample. Where an assumption fails, use a method that does not need it, or show that the result does not turn on it.

**For a causal question,** choose what to adjust for from what is known about how the variables cause one another, and state that picture. Adjust for common causes of the supposed cause and the outcome. For the whole effect of the cause, do not adjust for anything the cause itself affects, and do not select cases by something that both influence, since either can create or hide an effect. What fits best, or changes the estimate most, is no guide. Check that comparable cases exist on both sides, and, where chance did not assign the cause, say how strong an unmeasured common cause would have to be to explain the result.

Compare cases in the groups to which they were assigned, whatever they went on to receive or do, because those who took part, stayed, or complied differ from those who did not. What the cause does in those who received it is another question, with assumptions of its own. Where nothing was assigned, as in existing records, fix who is eligible and one rule, the same for all groups, for when a case's time starts, and place each case by what was known at that point. A case placed by what happened later has, by that placing alone, already come through the time before it. Where the cause reaches cases at different dates, compare each from its own date with cases that it has not reached yet.

Two causal quantities need more than that. The part of an effect that runs through something in between, or the part that does not, needs adjustment for the common causes of that intermediate and the outcome as well. The effect of a cause that varies over time needs a method made for it where something the cause has already affected influences both its later values and the outcome, since adjusting for that in the usual way and leaving it out both mislead.

**For a prediction question,** divide the data in the way new cases will differ from old ones, by person, site, or time rather than at random where that is how the rule will be used. Everything learned from data, including scaling, selecting variables, and filling in missing values, is learned from the training part only. Where cases are few, do not spend them on one part set aside: repeat the whole procedure, every choice included, on many divisions or resamples of the data. How the rule does at another place or time is a further claim, and needs cases from there. Compare with the simplest rule that could work. Judge the rule by what it will be used for. Where the chances it states will be acted on, check that they match how often the thing happened, since a rule can rank cases well and state every chance too high.

**For a Bayesian analysis,** state the priors and why, show how the conclusion moves under other reasonable ones, and confirm that the sampling converged before reading its output.

**Cases chosen for being extreme,** such as the worst clinics or the lowest scores, tend to lie nearer the average when measured again, even where nothing was done to them. A change in them is an effect only as far as it goes beyond what would have come by itself. Cases that were chosen in the same way and left alone show that most plainly. Several measurements before the start, or a known figure for how much single readings vary, can show it as well.

**To show that one way of measuring can stand in for another,** give how far single readings of the same thing differ, over the whole range, and set that against the difference that would matter. A high correlation does not show it, since two instruments can rise and fall together while one always reads higher.

## Many analyses

Each additional outcome, subgroup, model, or look at growing data is another chance for noise to look like a finding. Name one main analysis, and either adjust the rest for their number or present them as exploratory. Data examined repeatedly while they accumulate need a rule for stopping that was fixed beforehand and allows for the looks.

To claim that an effect differs between groups, test the difference. An effect that is significant in one group and not in the other does not show that the groups differ.

## The report

Give the estimate, its unit, its interval, the number of independent cases, and the method. Give a relative difference together with the level it starts from, since a doubling of something rare may be very little. An interval leaves out the errors that all the measurements share, such as a wrong calibration, however many there are, so name those beside it. Read the whole interval: say what its two ends would each mean in practice, and which answers it leaves open. Where a test is reported, give its exact p-value. Do not explain a null result by a power, or a detectable size, computed once the result is known. Taken from the observed effect it restates the p-value, and for any other effect the interval already says whether it was excluded. What the study was planned to detect belongs to the account of its design.

## Checks on the analysis

Run the analysis many times on made-up data with a known answer, built with the structure of the real data. It should recover the answer as often as its intervals promise and, where there is nothing to find, report a finding no more often than its error rate allows. One run shows neither, since a sound analysis also errs at that rate. Compare the main result with a plain summary or plot of the data: a finding that cannot be seen in any simple view needs an explanation. Recompute one key number by an independent path. Check that signs, units, and magnitudes are possible.

Analysts given the same data and question make different defensible choices and reach different results. Repeat the main analysis under the choices a careful critic would have made, and report the range rather than the favorite.
