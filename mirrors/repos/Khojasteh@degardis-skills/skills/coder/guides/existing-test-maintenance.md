---
title: Maintaining existing tests
applicability:
- When whether to keep, repair, or remove an existing test is in question
- When the quality of an existing test suite is in question
---

For each test under question, identify the contract it can distinguish, what change should make it fail, and whether that change is forbidden. A passing test is not useful merely because it executes code, and an awkward test is not removable merely because its value is hard to see.

Establish those answers from the contract, product code and consumers, or version-control history rather than from the test alone. When an assertion supplies a literal being searched, exclude test material from the product-side search, where the assertion's own copy of the literal would match.

Classify a test for repair when its contract remains required but its setup, assertion, fixture, or harness no longer expresses that contract correctly. Classify it for removal only when the contract was intentionally retired, the test cannot distinguish a prohibited change, or another named check demonstrably subsumes its failure space. Keep it when the evidence cannot establish one of those dispositions. State the evidence that decided each disposition and leave an unsettled overlap explicit.

Establish subsumption from the contract or subject: the retained check must fail in every case the candidate would. Similar names, shapes, or targets do not establish that relationship. A linked issue or history is evidence about the regression, not automatic retention. Keep the test when that evidence establishes a distinct surviving failure space or a project requirement for that test; when complete subsumption is established instead, include the history in the disposition evidence without letting it override the subsumption.

Signals such as no discriminating assertion, an expectation sourced from production, tautology, unspecified absence, a misleading name, a framework guarantee, permanent skip or focus, duplicated setup, broad mocks, brittle incidental assertions, nondeterminism, obsolete fixtures, excessive runtime, or unclear names are common but non-exhaustive prompts for investigation, not deletion criteria.

An authorized removal states in its report the coverage removed and the current evidence that still protects the surviving contract. It also accounts for every snapshot, golden file, recorded response, fixture, helper, parameter set, dependency, or configuration entry it makes unowned, after closing that supporting artifact's consumer set. Test count by itself establishes neither quality nor improvement.

When removing behavior or a test, preserve evidence for the surviving contract. An absence earns a maintained assertion only when an independent contract makes the absence itself observable to a consumer — for example a specified rejection, a closed finite domain, a security invariant, or a compatibility boundary pinned by a complete specified comparison such as a published API or schema surface. A case outside these examples qualifies only by meeting the same test. Otherwise cover the complete surviving result and establish static absence by search, build, or type check instead of inverting an old test; a removal may need no new test when surviving coverage and artifact deletion are its complete evidence.
