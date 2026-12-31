---
title: Computer security and privacy
category: By field
description: Attacks, defenses, cryptography, and protection of data.
x-claim-provenance:
- claim: Thirteen defenses against adversarial examples, published at machine learning conferences and evaluated with attacks meant to be adaptive, could be circumvented.
  source: https://doi.org/10.48550/arXiv.2002.08347
  scope: Tramèr et al. 2020, abstract; defenses chosen for illustration.
- claim: Problems were found in the experimental evaluation of every one of 32 papers on fuzz testing that were assessed, and such problems can lead to wrong or misleading assessments.
  source: https://doi.org/10.1145/3243734.3243804
  scope: Klees et al. 2018, abstract.
- claim: The false alarm rate is the limiting factor for the performance of an intrusion detection system, because of the base-rate fallacy.
  source: https://doi.org/10.1145/357830.357849
  scope: Axelsson 2000, abstract; under a stated set of assumptions.
- claim: In 50 papers on systems defenses from top venues, an average of five benchmarking mistakes per paper was found, and one paper had none.
  source: https://doi.org/10.48550/arXiv.1801.02381
  scope: van der Kouwe et al. 2018, abstract.
---

The claim is relative to a threat model: what the attacker knows, can do, and wants. A system is secure against that attacker and not in general, so two results with different threat models are not in conflict.

A defense tested only against attacks that did not know of it shows little about one that does. An attack made for the defense, called adaptive, is the test that counts, and even defenses that were tested with attacks meant to be adaptive have been broken by better ones. That no attack is known is not evidence of security unless capable people have tried.

In cryptography, a proof shows that breaking the scheme would mean solving a problem believed to be hard, within a model of what the attacker sees. It says nothing about an implementation that leaks through timing, power, or errors, and the strength it gives depends on how tightly the two problems are tied and on the size of the keys.

An attack is shown by carrying it out, under conditions that say what access it needed, how often it worked, and on which versions. A detector meets few attacks among very many harmless events, so a false alarm rate that sounds small can still bury the true alarms. Collections of malware and network traffic age, hold many near copies, and label events by the verdict of other tools.

How a tool that looks for weaknesses was evaluated can decide whether it seems better than another, so the setup is read before the comparison is believed. The cost of a defense in speed belongs beside its benefit, and measuring it goes wrong in the ways that all measurements of performance do.

Privacy claims also need an adversary. Removing names is not anonymity, and a formal guarantee such as differential privacy holds for its stated parameters and for the unit it protects, such as one record or one person.

Testing a system that belongs to someone else can be a crime as well as a harm. A weakness is listed under a number in public catalogs, and an account of it may come out only after a period agreed on for the repair. The newest work appears in conferences and preprints.
