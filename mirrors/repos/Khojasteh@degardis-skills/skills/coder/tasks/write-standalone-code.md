---
title: Write standalone code
cues:
- code such as a function, query, or script is asked for with no project it belongs to
goal: The requested code is delivered in the response or the file the request names, does what the request states under assumptions it states, has been run on cases that could show it wrong wherever the work can run it, and tells the requester what to supply or check before relying on it.
knowledge:
- authorized-software-surface
guides:
- requester-supplied-material
- technology-freshness
- identifier-naming
- source-comments
- test-design
- experiment-design
- value-boundaries
- data-and-state
- concurrency-and-resources
- failure-behavior
- security-boundaries
- algorithmic-and-numeric-correctness
---

Standalone code has no project to take its conventions, versions, or tests from, so what a project would have settled is settled here from the request, or stated as an assumption.

Establish what the code must do: its inputs and their form, its result, where it will run, and the language, version, platform, or dialect, since one request is different code for another database, shell, or runtime. Take each from the request and anything supplied with it. Where the request does not say and a wrong guess would change the code, state the assumption made, or ask where no assumption is clearly the common one.

Write the least code that does it: no option, configuration, abstraction, or handling for a case the request does not imply. Use the language's standard library before a dependency, and name any dependency the code needs with the version it was written against. Follow the language's prevailing idiom, and choose names under [[guide:identifier-naming]]. Decide what the code does with input the request implies but does not spell out, such as an empty input, a missing file, or a value out of range, and make that behavior visible instead of silent.

Code that deletes, overwrites, sends, spends, or changes data it does not own makes that effect plain to whoever runs it: say so beside the code, take the target as an explicit input and not a default, and never run it against a real target to try it.

Run the code wherever the work can, within disposable output, on a case from the request and a case at an edge, with the expected result fixed first. Where it cannot be run, say that it was not run and give the one check the requester can make. Code that depends on data or an environment only the requester has is checked as far as its form allows and reported as untested against the real thing.

Deliver the code whole, how to run it, the assumptions made, what was run and what it showed, and anything the requester must supply. Explanation beyond that follows the request: a request for code alone gets little else.
