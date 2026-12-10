---
name: gas-code-experiment-rigor
description: Use for /gas-code-experiment-rigor. Use when comparing methods, models, or optimizations experimentally and you need sound baselines, ablations, multiple seeds, confidence intervals, and significance testing so the claimed improvement is real.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Experimental rigor

## Design

- **Baselines.** Include the simplest reasonable method and the strongest published one, tuned with the same budget as yours. Under-tuned baselines are the most common way to fake progress.
- **Ablations.** Remove one component at a time to show what each contributes. One factor per run.
- **Held-out evaluation.** Tune on validation data only. Touch the test set once, at the end.
- **Pre-register the metric** and the comparison before running. Changing the metric after seeing results inflates false positives.

## Variance

- Run multiple seeds (at least 3, more for noisy settings such as reinforcement learning). Report mean with a confidence interval or standard deviation, and say which.
- Use bootstrap confidence intervals for metrics without simple formulas.
- For paired comparisons on the same test items, use paired tests (paired bootstrap, Wilcoxon signed-rank, McNemar for classifier disagreements).
- Correct for multiple comparisons (Holm-Bonferroni) when testing many variants.
- Effect size matters more than a p-value. A significant 0.1% gain may be useless.

## Performance experiments

The same rules apply to speed claims: multiple runs, distributions, interleaved A/B, fixed hardware (`gas-code-benchmarking`).

## Reporting

- Tables with mean, spread, number of seeds, and compute budget per method.
- Negative results and failed ablations belong in the report.
- Plots with error bars or shaded intervals, axes labeled with units.

## Pitfalls

- Selecting the best seed.
- Data leakage between train and test (duplicates, time leakage, same subject in both).
- Comparing numbers copied from papers that used different evaluation protocols.

## Checklist

- [ ] Simple and strong baselines tuned with equal budget
- [ ] Ablations, one factor each
- [ ] Test set used once
- [ ] Multiple seeds with intervals, paired tests where applicable
- [ ] Compute budget and negative results reported

## Sources

- Henderson et al., "Deep Reinforcement Learning that Matters", AAAI 2018.
- Agarwal et al., "Deep Reinforcement Learning at the Edge of the Statistical Precipice", NeurIPS 2021.
- Dror, Baumer, Shlomov, Reichart, "The Hitchhiker's Guide to Testing Statistical Significance in Natural Language Processing", ACL 2018.
- Efron and Tibshirani, *An Introduction to the Bootstrap*, Chapman and Hall, 1993.
- Lipton and Steinhardt, "Troubling Trends in Machine Learning Scholarship", ACM Queue 17(1), 2019.
