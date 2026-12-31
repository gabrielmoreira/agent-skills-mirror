---
title: Text as data
category: By data, method, or people, in any field
description: Many texts counted or classified by a program instead of being read one by one.
x-claim-provenance:
- claim: Automated methods for analyzing texts are no substitute for close reading and require extensive validation for each problem.
  source: https://doi.org/10.1093/pan/mps028
  scope: Grimmer and Stewart 2013, abstract; political texts.
- claim: Almost three fourths of the words that the Harvard Dictionary marks as negative are typically not negative in financial contexts.
  source: https://doi.org/10.1111/j.1540-6261.2010.01625.x
  scope: Loughran and McDonald 2011, abstract; annual reports of companies in the United States, 1994 to 2008.
---

A program finds patterns in words. What a pattern means is a claim about people or texts that needs evidence of its own, and methods that worked on one collection have to be checked again on the next. Reading some of the texts closely, before and after, shows what a count stands for.

Which texts are there comes first. A collection holds what someone kept, digitized, and was allowed to share. Long documents and busy authors supply most of the words, and standard phrases, quotations, and copies are counted as though they had been written anew. The author, the document, or the event is the case, and not the word.

Scanned text contains errors of machine reading, more of them for old print, poor paper, and some scripts. They are not spread evenly over years and places, so a word can seem to become rarer because it was misread.

A word list made for one kind of text misreads another: a word such as *liability* sounds negative in ordinary speech and is neutral in the report of a company. Words change their meaning over time and between groups, and irony, negation, and quotation defeat counting.

A classifier, a language model that labels texts included, is tested against the labels of people, on a sample drawn by chance from these texts, beside how far those people agreed with each other. Overall accuracy hides poor results on a rare class. Errors that differ between dialects, topics, languages, or years look like differences between them. The share of texts that a classifier puts in a class is not the true share until its errors are allowed for.

Topics found by a program have no names. Their number, the words removed beforehand, and the random start change them, and the name that a researcher gives to one is an interpretation. A sound study shows that its finding survives other settings.

Likeness of style can point to one author among several candidates, and says nothing of those who were not compared. The version of the model and the exact instructions given to it belong to the methods, since a hosted model can change.
