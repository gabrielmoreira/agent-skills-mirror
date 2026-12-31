---
title: Mathematics and proof
category: By data, method, or people, in any field
description: Results established by proof, statistics theory included.
x-claim-provenance:
- claim: The Kepler conjecture on dense sphere packings was given a formal proof in a combination of the HOL Light and Isabelle proof assistants.
  source: https://doi.org/10.1017/fmp.2017.1
  scope: Hales et al. 2017, abstract.
- claim: Alphabetical authorship is most common in mathematics, economics, and high energy physics, and nothing can be inferred from it about the relative contribution of the authors.
  source: https://doi.org/10.1016/j.joi.2012.07.008
  scope: Waltman 2012, abstract, read in the arXiv version 1206.4863; publications up to 2011.
---

A result here is its statement together with its proof. Whether it is worth stating depends on what it explains, unifies, or makes possible, and a true statement that follows at once from a known theorem is an exercise. Since a small change of hypothesis can turn an open problem into a known one, the exact form of the statement is what gets compared with earlier work.

The literature is hard to search by words. The same object has different names in different areas, notation varies, and a result may be stated in greater generality than the case one looks for, or be part of a proof and not of any abstract. Reviewing databases, subject classifications, encyclopedias of integer sequences, and the citations of a central theorem find what a text search misses. *Folklore* marks what specialists know and nobody published, and asking one of them is how it is confirmed.

A published proof can contain a gap or an error, and specialists in the area may know which. A preprint may have been withdrawn or corrected in a later version. A theorem that is quoted from a paper carries the hypotheses stated there, sometimes in a convention set many pages earlier.

Conventions carry meaning: whether rings have a unit, whether natural numbers begin with zero, whether *positive* includes zero, whether spaces are separable or graphs simple. Mismatched conventions between two sources are a ready origin of false results.

*Almost all*, *generic*, *with high probability*, and *asymptotically* have precise meanings that differ by area. Constants hidden in asymptotic notation may depend on parameters that a later step varies.

Computation has several roles. Experiments suggest conjectures, and a pattern that holds for very many cases can still fail later. Computer algebra systems simplify under generic assumptions that can fail for particular values. Floating-point results prove nothing without rigorous bounds, for which interval arithmetic exists. Proof assistants have been used to verify whole proofs of major theorems, and their libraries cover some areas well and others hardly at all.

In applied work, the theorem concerns the model. That the model describes the phenomenon is a separate claim, with separate evidence.

Papers state the main theorem early, explain the idea of the proof before its details, and separate what is new from what is recalled. Listing authors alphabetically is more common here than in most fields, and such an order says nothing about contribution. Refereeing can take years, and preprints are the working literature.
