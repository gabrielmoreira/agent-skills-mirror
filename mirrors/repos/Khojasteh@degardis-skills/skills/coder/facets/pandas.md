---
title: pandas
category: Framework and library
x-claim-provenance:
- claim: Under Copy-on-Write, any DataFrame or Series derived from another always behaves as a copy; chained assignment consistently never works and raises a ChainedAssignmentError warning; an object that shares data with another cannot be updated in place through it.
  source: https://pandas.pydata.org/docs/user_guide/migration.html
- claim: With NumPy data types, missing values coerce the original data type to float64 or object; with NA, equality and comparison operations propagate NA, which deviates from np.nan, where comparisons always return False.
  source: https://pandas.pydata.org/docs/user_guide/missing_data.html
- claim: For a many-to-many join, a key combination that appears more than once in both tables gives the Cartesian product of the associated data; merging on duplicate keys can significantly increase the dimensions of the result; the validate argument checks the uniqueness of merge keys.
  source: https://pandas.pydata.org/docs/user_guide/merging.html
- claim: By default NA values are excluded from group keys during a groupby operation; the default of the dropna argument is True.
  source: https://pandas.pydata.org/docs/user_guide/groupby.html
- claim: Operations between Series automatically align the data based on label, the result has the union of the indexes involved, and a label not found in one Series or the other is marked as missing.
  source: https://pandas.pydata.org/docs/user_guide/dsintro.html
---

The resolved pandas version and its configuration decide how assignment behaves. Under Copy-on-Write, any DataFrame or Series derived from another behaves as a copy, so modifying a selection never changes the object it came from, and chained assignment such as `df[mask]["col"] = value` never updates `df`. Without it, the same line sometimes updates the original and sometimes a temporary copy, depending on how the selection was produced, and code written against that behavior, including code that relies on a view being modified through another name, changes meaning once Copy-on-Write is in force, without raising an error.

Missing values change types and comparisons. With NumPy-backed types, an integer or boolean column that gains a missing value becomes float or object, so identifiers lose exactness and integer semantics. The nullable types keep the type and use `NA`, which propagates through comparisons instead of returning `False` as `NaN` does, so a filter written for one representation selects different rows under the other. Which representation a column has follows from how it was read or constructed and from the pandas version's defaults, such as the default string type.

Operations align on labels, not on position. Arithmetic between two objects matches index and column labels and fills what does not match with missing values, and assigning a Series to a column aligns on the index, so data that looks parallel by position can be combined row against the wrong row or turned into missing values without an error. A duplicated or unsorted index makes this more likely.

Row counts are not preserved by default. A merge on keys duplicated on both sides returns every combination of the matching rows, which multiplies rows and whatever is later summed over them; the `validate` argument states the expected key relationship and fails when it does not hold. A group-by drops rows whose key is missing unless `dropna=False`, and an inner merge drops unmatched keys. Each silently changes totals.

Behavior that matters to a result therefore includes the dtypes at each step, the index, row counts before and after merges, joins, and group-bys, and the handling of missing and duplicate keys. Evidence comes from data with the shapes the real data has, including missing values, duplicate keys, mixed types, and empty frames, under the pandas version the project resolves; a small clean sample exercises none of these.
