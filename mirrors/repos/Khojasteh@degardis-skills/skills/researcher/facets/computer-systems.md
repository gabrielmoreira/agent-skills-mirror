---
title: Computer systems and networks
category: By field
description: Hardware, operating systems, databases, cloud services, and networks.
x-claim-provenance:
- claim: Changing a seemingly innocuous aspect of an experimental setup can introduce a significant bias into a computer system evaluation, and such measurement bias is commonplace.
  source: https://doi.org/10.1145/1508244.1508275
  scope: Mytkowicz et al. 2009, abstract.
- claim: Prevalent methodologies for evaluating the performance of Java programs can be misleading and can lead to incorrect conclusions.
  source: https://doi.org/10.1145/1297027.1297033
  scope: Georges, Buytaert, and Eeckhout 2007, abstract.
- claim: In a survey of 415 file system and storage benchmarks from 106 papers, most popular benchmarks were found to be flawed, and slowing down read operations by a factor of 32 slowed one popular compile benchmark by 2 to 5 percent.
  source: https://doi.org/10.1145/1367829.1367831
  scope: Traeger et al. 2008, abstract.
---

A measurement of a system holds for one implementation, machine, and workload. What it says about the design behind them is a further claim, which measurements of the parts, or of versions with one idea removed, can support.

Performance measurements shift with things that look irrelevant: the order in which files are linked, the size of the environment, the placement of memory, the state of caches, frequency scaling, warm-up of a compiling runtime, and other load on the machine. Such effects can be as large as the improvement claimed. Repeating a run inside one process, or on one machine on one day, repeats the same accident. Starting again, on several machines, does not.

Speedup is relative to a baseline, and a parallel program compared with itself on one core looks better than one compared with the best sequential program. An average hides the tail, where a user of a service meets the slowest requests. A load generator that waits for each answer before it sends the next request sends fewer while the system is slow, and so misses the delays that users would have met.

Workloads carry the result. A synthetic trace can be regular where a real one is skewed and bursty. Benchmark suites age, and systems get tuned to them. A benchmark may hardly use the part that was changed, so that a large change in that part leaves its score almost as it was. Throughput and delay trade against each other, so either alone can be improved at the cost of the other.

Internet measurements depend on where they were made from and on routes that change by the hour. Results on a simulated network or an emulated machine are about the simulator until compared with a real one. Reliability is a claim about rare events, for which faults put in on purpose show only how the system handles faults of the kinds that were put in.

The field publishes in conferences as well as journals, with preprints alongside, so the newest related work may not be in a journal. A venue may evaluate the software and data behind a paper separately and mark the papers that pass.
