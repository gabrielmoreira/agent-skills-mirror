---
title: Preparing data for analysis
applicability:
- When a conclusion is or will be drawn from recorded data
x-claim-provenance:
- claim: For most regression models, analysis of complete cases is unbiased when the chance of being a complete case does not depend on the outcome after taking the covariates into consideration, which includes situations where data are missing not at random; in some of these, multiple imputation that assumes data missing at random is biased.
  source: https://doi.org/10.1093/ije/dyz032
  scope: Hughes et al. 2019, abstract.
- claim: Substituting a fraction of the detection limit for values below it produces poor estimates of statistics and can hide or create differences and trends.
  source: https://doi.org/10.1016/j.chemosphere.2006.04.051
  scope: Helsel 2006, abstract; environmental chemistry.
---

Decisions made while cleaning data can change results as much as the analysis does, and a reader may never hear of them. Make each by a rule, before its effect on the outcome is known.

## What each file is

Establish the origin, date, and version of each file, what one row stands for, what each variable means, its unit, how it was measured, and how missing or impossible values are coded. A column's name is a guess at its meaning. Where no documentation or person can confirm it, treat the variable as unknown rather than using it under its apparent meaning. Zeros, blanks, and codes such as 99 or -1 need the same care, since any of them may stand for a missing value.

## From the data as supplied to the data analyzed

The files as supplied have to come through the work unchanged, so check that they did. Before any work on them, record a checksum of each one in the account of runs, or its size and date where no checksum can be made, and compare again before delivery. A file that differs was changed while the work was going on, so results drawn from it may not rest on the data supplied. Report which file it is and what ran on it, and repeat the work from the original before relying on a result. Where the original cannot be had, say that the results cannot be tied to it.

Put every step that changes, joins, selects, or derives anything in a script or a written sequence that starts from them, and record the number of cases before and after each step. The counts from collection to analysis must reconcile. A case that cannot be accounted for is a defect to find, not a rounding matter.

## Inspection

Look at the data before modeling them: ranges, units, types, spelling of categories, duplicates, impossible dates and combinations, and the shape of each distribution. Check that a join matched what it should and multiplied nothing. Find the structure that the analysis will have to respect, such as repeated measurements of one case, cases grouped by site or family, and order in time. Do this without comparing the outcome between the groups the question is about.

Look also for cases that repeat one another, since a search for equal rows finds only the plainest copies. Where cases have several readings each, those of one can be those of another with an amount added or a factor applied, throughout or over a stretch, which may stand at another place in the series. The eye passes over this, so have a script compare every pair of cases by the steps from each reading to the next, and long series at every shift of one against the other. Up to rounding, an added amount leaves the differences between readings as they were, and a factor leaves their ratios. Neither shows which group is higher.

Then ask whether chance could give the match. That depends on how much the steps vary beside the rounding, how many of them agree, and how many comparisons were made. Readings that hardly change from one to the next agree over long stretches by themselves, so compare them over wider steps, across which they change by clearly more than the rounding. Readings that take only a few values have to agree over more steps to show as much. Where the steps vary widely, a match of even a few readings means much, and more so where several pairs match in the same way. Where it is unclear, work out how often unrelated cases with steps like these would agree so closely.

Where chance does not explain it, the matching readings are not separate evidence until they are shown to have been measured separately, so show what is left of the conclusion without any of them. A reading known to be a copy counts only for the case in which it was measured. Tell the requester which cases match and by what amount or factor, with the ordinary ways this could happen, such as one sample recorded under two names or gaps filled from another case, and ask them for the first record of the readings. Do not suggest that anyone acted wrongly.

Where the data were collected under a plan, compare them with it at this point as well: the number of cases, how they were assigned, the ranges, and every departure. A departure that broke the design changes what can be claimed.

## Errors and extremes

A value that cannot be true is corrected only from its source. Otherwise it is set to missing and recorded. A reading that noise or a subtracted background has carried past the limit of the quantity, such as a slightly negative concentration, is not such a value. It stays, since removing it shifts the result. A value given as below what the instrument can detect is neither zero nor missing, since it says that the quantity lies under that limit. Keep it with its limit, and analyze it by a method made for such values. A fixed number put in its place, such as half the limit, distorts averages and can hide a difference or create one. A value that is merely extreme stays, since it may be the most informative one there is. Where a rule for excluding extremes is justified, fix it without reference to its effect on the result, and report the result with and without it.

## Missing values

Report how much is missing, in which variables, and for whom. Then ask why, because the answer decides what is safe. Dropping incomplete cases costs precision wherever they carried information on the result. In most regression models it does not bias the result as long as whether a case is complete does not depend on the outcome, once the other variables in the model are taken into account. Filling values in by a statistical method uses more of the data and, unless it models why values are missing, assumes that what is missing can be predicted from what was recorded. Where that fails, it can bias a result that dropping cases would not. State which assumption was made and why it is likely here, and carry the uncertainty of filled-in values into the result. Where the reason is unknown and much is missing, show how the conclusion changes under a pessimistic assumption.

## Derived variables

Fix how categories are merged, where thresholds are placed, and how scores are built before relating them to the outcome, and take them from the field's usage where it has one. Splitting a measured quantity into high and low discards information, and choosing the split by its result produces findings out of noise.
