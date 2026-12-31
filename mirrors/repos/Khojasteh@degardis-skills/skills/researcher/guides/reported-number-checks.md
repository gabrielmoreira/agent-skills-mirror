---
title: Consistency of reported numbers
applicability:
- When a reported number can be compared with others reported alongside it
x-claim-provenance:
- claim: The GRIM test evaluates whether the reported means of integer data are consistent with the given sample size and number of items.
  source: https://doi.org/10.1177/1948550616673876
  scope: Brown and Heathers 2016, abstract.
- claim: GRIM can mislead when used on age, continuous scales, composite scores, ambiguous sample sizes, or unclear rounding precision.
  source: https://doi.org/10.20944/preprints202607.1945.v1
  scope: Preprint, 2026, abstract.
---

Numbers in one report constrain each other, so errors can be found without the data. These checks are cheap, and they come before anything that needs the data or code.

## What to compare

- The same quantity wherever it appears: abstract, text, tables, figures, and supplement.
- Parts and totals: groups against the whole sample, and each count of cases lost, excluded, or missing against the next.
- Percentages against the counts and denominators they come from.
- A test statistic, its degrees of freedom, the sample size, and the p-value.
- An estimate, its standard error, and its interval. An interval built from a standard error is symmetric on the scale on which it was built, which for a ratio is usually the logarithmic one. Exact, profile-likelihood, and bootstrap intervals need not be symmetric on any.
- An effect against the group values it was calculated from.
- A mean and standard deviation against the possible range of the measure.
- A plotted value against the one in the text or table.
- Units, dates, and sequences of events.

## Means of whole numbers

When every observation is a whole number, the total is one too, so the mean multiplied by the number of cases must come within rounding of a whole number. For a mean of several whole-number items, multiply by the number of cases times the number of items. The check has force only while there are fewer such units than the reported decimals can tell apart: fewer than a hundred for two decimals. It says nothing where the values were not whole numbers, where the number of cases behind that very mean is not known, or where the rounding is unclear.

## Before calling it an error

Calculate rather than judge by eye. Work out the whole range that the rounded inputs allow, and call a value inconsistent only when it lies outside that range. Then try the ordinary explanations: a one-sided test, a correction, an interval or p-value obtained by another method, missing cases that change the sample for that analysis, an adjusted estimate set beside raw group values, or a different rounding rule.

## What it shows

An inconsistency shows that something reported is wrong or not described. It does not show which number, or why. State both values, the calculation, and whether a central claim depends on the number, and name what would resolve it, such as the data or a clarification from the authors. Consistent numbers show only that they agree with each other.
