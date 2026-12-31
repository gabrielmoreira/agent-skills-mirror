---
title: Machine learning
category: By data, method, or people, in any field
description: Models learned from data, and their evaluation, in any application.
x-claim-provenance:
- claim: Eight types of data leakage were identified, found across 17 fields and 294 papers, in some cases leading to wildly overoptimistic conclusions.
  source: https://doi.org/10.1016/j.patter.2023.100804
  scope: Kapoor and Narayanan 2023, abstract.
- claim: On newly built test sets that followed the original creation process, image classifiers lost 3 to 15 percent accuracy on CIFAR-10 and 11 to 14 percent on ImageNet, while accuracy gains on the original sets translated to larger gains on the new ones; the results suggest that the drops are caused not by adaptivity but by the inability to generalize to slightly harder images.
  source: https://doi.org/10.48550/arXiv.1902.10811
  scope: Recht et al. 2019, abstract.
- claim: Language models can incorporate benchmark data from their training data, which makes their evaluation unreliable.
  source: https://doi.org/10.48550/arXiv.2406.04244
  scope: Survey, 2024, abstract.
- claim: Language models used as judges show position, verbosity, and self-enhancement biases.
  source: https://doi.org/10.48550/arXiv.2306.05685
  scope: Zheng et al. 2023, abstract.
- claim: Non-determinism in environments and variance intrinsic to methods make reported deep reinforcement learning results difficult to interpret.
  source: https://doi.org/10.1609/aaai.v32i1.11694
  scope: Henderson et al. 2018, abstract.
- claim: Attention weights largely do not provide meaningful explanations for predictions.
  source: https://doi.org/10.48550/arXiv.1902.10186
  scope: Jain and Wallace 2019, abstract; natural language processing tasks.
- claim: Some saliency methods are independent both of the model and of the data generating process.
  source: https://doi.org/10.48550/arXiv.1810.03292
  scope: Adebayo et al. 2018, abstract.
- claim: Conventional probing performance is not correlated with task importance, and whether a property is used can be assessed by removing it from the representation.
  source: https://doi.org/10.48550/arXiv.2006.00995
  scope: Elazar et al. 2020, abstract; analyses of BERT.
---

Where a learned model is used in another field, the model is judged as set out here, and what it is said to show about that field by the field's own standards.

**Leakage** is a common way to a false result in the field. Information about the test cases reaches training through preprocessing fitted on all the data, duplicates or near-duplicates on both sides, several records of one person or scene split between them, features recorded after the outcome, or a random split of data that are ordered in time. Nothing fails, and the score is simply too good. A model that is far better than all earlier ones on a well-studied task is a sign to look for it.

**Test sets can wear out.** A benchmark that a whole community has tuned to may come to measure progress on that benchmark and little else. A lower score on freshly collected data of the same kind does not by itself show that this has happened. Where models that did better on the old set also do better on the new one, slightly harder cases are a likelier explanation of the fall than overuse of the old set. Performance on another population, site, or period is a separate matter again.

**Variation** comes from the initial weights, the order of the data, the sampled split, the tuning, and, in reinforcement learning, the environment. It can be as large as the improvements reported. Hardware and library versions can change results even with a fixed seed.

**Comparisons** can be decided by effort more than by method. A new method tuned at length against a baseline run with the defaults of its original paper compares budgets. Published baseline numbers were obtained with other data processing, other splits, and other compute.

**Ablations** show what a component adds in the presence of the others. Removing parts one at a time misses parts that substitute for each other.

**Metrics** can move without the ability that they stand for. Accuracy hides rare classes, one threshold hides the trade-off, and an automatic score for generated text stands in for what people prefer rather than measuring it. A model used as a judge favors certain positions, longer answers, and output like its own.

**Large pretrained models** may have seen the benchmark in training, wholly or in paraphrase, and the training data may not be disclosed. Results depend on the exact wording of the prompt, on the sampling settings, and on a hosted model's version, which can change or disappear without notice. Explanations that a model gives of its own output are further output, not evidence of how it was produced.

A probe shows that information is present in a model, not that the model uses it. Attention weights can fail to explain a prediction, so by themselves they do not show what the model used. Some saliency methods give much the same picture whatever the model has learned. Evidence of use comes from removing or altering the information and seeing whether the output changes.

A venue may ask for a checklist on data, compute, seeds, and limits, and for documentation of released datasets and models. Data collected from the web raise questions of license, consent, and people who can be identified.
