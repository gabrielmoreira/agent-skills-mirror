---
title: Software engineering
category: By field
description: How programs and programming languages are made, tested, and maintained.
x-claim-provenance:
- claim: The majority of projects on GitHub were personal and inactive, and almost 40% of pull requests did not appear as merged even though they were.
  source: https://doi.org/10.1145/2597073.2597074
  scope: Kalliamvakou et al. 2014, abstract.
- claim: 70% of the code on GitHub consists of clones of previously created files, measured over 4.5 million non-fork projects.
  source: https://doi.org/10.1145/3133908
  scope: Lopes et al. 2017, abstract; Java, C++, Python, and JavaScript.
- claim: In a manual examination of more than 7,000 issue reports from five open-source projects, 33.8% of bug reports were misclassified, and on average 39% of files marked as defective never had a bug.
  source: https://doi.org/10.1109/icse.2013.6606585
  scope: Herzig, Just, and Zeller 2013, abstract.
- claim: A reanalysis of a study that associated 11 programming languages with software defects found an association for only 4, with exceedingly small practical effects.
  source: https://doi.org/10.1145/3340571
  scope: Berger et al. 2019, abstract.
- claim: Random sampling is rare in empirical software engineering research.
  source: https://doi.org/10.1007/s10664-021-10072-8
  scope: Baltes and Ralph 2022, abstract.
---

The field accepts several kinds of evidence, and each supports its own claims. A proof about a program or a type system holds for the language as formalized. A run of a tool on a set of programs shows what it finds in those programs. A claim that a tool or a practice is useful needs evidence from people doing the work it is for.

What is mined from public software repositories depends on which projects were picked and on what people keep there. Many projects are personal or inactive, many files are copies of files elsewhere, and a platform's own record can be wrong, such as on whether a change was merged. A commit log records what was committed, not what happened. Labels in an issue tracker were made for managing the work, so a report filed as a bug may be something else.

Comparisons between languages, tools, or practices are open to rivals such as the age and size of the project, the kind of program, and the people who chose them. An association between a programming language and defects can shrink or vanish when the data are checked and analyzed again.

A tool that looks for defects is judged by what it reports wrongly and by what it misses, and the second is known only where the defects are known. Defects planted by a program differ from those that people make. A test suite that a repaired or generated program passes shows that it passes those tests, not that it is correct. Coverage shows which code ran, not that its results were checked.

Projects and developers are rarely drawn at random, so results hold for a kind of project that has to be described. Students and professionals differ in some tasks and not in others. Measures such as lines of code, complexity, or time to close an issue stand for quality or effort only as far as that link has been shown.

The field publishes in conferences as well as journals, with preprints alongside, so the newest related work may not be in a journal. A venue may evaluate the software and data behind a paper separately and mark the papers that pass.
