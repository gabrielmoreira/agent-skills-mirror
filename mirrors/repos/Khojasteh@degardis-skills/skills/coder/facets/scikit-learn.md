---
title: scikit-learn
category: Framework and library
x-claim-provenance:
- claim: Test data should never be used to make choices about the model; the general rule is to never call fit on the test data; transformations must be learnt only from the training data; the scikit-learn pipeline is a way to prevent data leakage; for reproducible results across executions, no use of random_state=None remains.
  source: https://scikit-learn.org/stable/common_pitfalls.html
- claim: There are no supported ways to load a model trained with a different version of scikit-learn, and loading a pickle-based format can execute arbitrary code.
  source: https://scikit-learn.org/stable/model_persistence.html
---

Every estimator learns from the data passed to `fit`, and that includes preprocessing. A scaler, an imputer, an encoder, a feature selector, and a dimensionality reduction each store statistics of what they were fitted on, so fitting one on the full dataset before splitting lets information from the test rows into training. The scores that follow look better than the model is, and nothing fails. The same leak happens through cross-validation when preprocessing is fitted once outside the folds, through target-derived features, through duplicate or near-duplicate rows on both sides of a split, and through time-ordered or grouped data split at random.

A pipeline ties preprocessing to the estimator so that each fold or split fits the transformers on its training part only and applies them to the rest. Test data is likewise spent once a choice has been made with it: a model, a hyperparameter, a threshold, or a feature set chosen by its test score makes that score an optimistic estimate, which is what a separate validation split or nested cross-validation is for.

Randomness enters through splitters, estimators, and shuffling, each with its own `random_state`. Left at `None`, results differ between runs; an integer makes a call repeatable; passing one random-state instance around makes results depend on call order. A difference in a score after a change means something only against the spread across seeds and splits of the unchanged code.

An estimator's fitted state is defined by the library version that fitted it. A pickled model is not guaranteed to load or to predict identically under another version, and loading a pickle from an untrusted source runs code. The order and names of the input columns, the classes seen during fitting, and how unknown categories and missing values are handled at prediction time are part of a fitted model's contract with whatever calls it.

A metric answers one question. Accuracy on an imbalanced target, a score averaged one way across classes, and a default decision threshold can each hide the behavior the outcome depends on. Evidence about a modeling change is the metric the outcome names, on data the model has not influenced, with its variation across splits, under the scikit-learn version the project resolves.
