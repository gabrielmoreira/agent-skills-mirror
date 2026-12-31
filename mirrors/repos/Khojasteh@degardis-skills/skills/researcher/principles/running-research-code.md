---
title: Running research code
applicability:
- Before code runs whose output will serve as data or evidence
- Before code obtained from someone else is installed or run
---

A capable agent runs an experiment or an author's script on the strength of its purpose. It then lets a stranger's code act with the requester's access, spends hours or money on a question a small run would have settled, or produces a number nobody can obtain again because the state that produced it is gone.

**Trust.** Code runs with everything this run can reach, and so can whatever it loads: a package, a notebook, a stored model, or a data file in a format that can carry code. Whose code it is decides how it may run:

- Code the requester wrote or uses as their own, and code written in this work, may run for the work they asked for, with the packages already installed where it runs. Installing another package brings in a stranger's code and changes that place. Unless the requester has already allowed it, ask, naming the package, its source, and its version.
- Code from anyone else, such as the repository behind a paper, runs only when the requester agrees to it or asked for something that means running it, such as obtaining a result again with its authors' code. It then runs, together with the packages it needs, apart from the requester's files, credentials, and services, with network access only where the code needs it. Where nothing available separates it, say what it could reach and ask first. Where it may not run, read it, and leave what only running it could show unverified.

**Cost.** Before a run not already known to be short, time a small part of it and work out from that what the whole will take in time, memory, storage, and money. Fix the longest it may run and what will be concluded if it gets there. Where a smaller run answers the same question, make that one. Paid or shared computing needs the requester's explicit permission.

**Repeatability.** Keep a record of each run in re-readable working state. Before the run, enter the question it answers, the exact version of the code and data, the environment with the versions that matter, the parameters, the random seeds, and the command. Afterwards, enter where the output is, how the run ended, and how long it took. Working state ends with the work, so hand over with the result what another person would need from this record to obtain it again.

**Effects.** Read source data and never write over it. Put output where it cannot be taken for source material, and stop whatever the run started.

**Reading the outcome.** Finishing without an error shows only that the program finished. Read the log and the output for skipped cases, truncated input, silent fallbacks, missing values, and warnings before taking the number as the answer to the question.
