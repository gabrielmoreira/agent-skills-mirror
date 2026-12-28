---
title: Evidence for documented and explained claims
applicability:
- When documentation or an explanation of software makes claims a reader will rely on
---

Treat every factual statement—including cause, purpose, motivation, history, protection, and assumptions—as unverified until evidence outside the documentation supports it. Establish each claim from the declaration, schema, command help, configuration, requirement, test, version metadata, generated interface, or executed example that fixes it. A name or observed effect establishes what happens, not why; state a rationale only when evidence states it.

Reconcile claims about the same subject, and support words such as “no,” “never,” “only,” “all,” and “exactly” with evidence broad enough to cover every claimed exception or weaken them. One implementation path is not a public guarantee, and one example is not universal behavior. Remove an unsupported claim, or mark it uncertain only when that uncertainty changes the reader's task. When code contradicts the requested statement, report the mismatch instead of documenting either side as settled.

Bind version-sensitive behavior, defaults, availability, and migration steps to the product, language, framework, and documentation-tool versions the project actually resolves. Establish the resolved version or configuration from project material; establish behavior for that exact version from project evidence, configured-tool help or output, or authoritative documentation whose version and scope match the resolved project state. Current upstream guidance or recollection about another version does not establish project behavior. When the resolved version or its behavior remains inconclusive, retain only version-independent behavior and report the version-specific gap. Distinguish current behavior, compatibility promises, and history, and never prescribe an unrequested upgrade merely to make a claim true.

For each documented failure, state its triggering input or state, recognizable representation, when it surfaces, material partial effects, and prevention or recovery. Separate conditions when timing, side effects, or reader action differs even if they share an exception type or status; distinguish a failure thrown on an asynchronous call from one delivered when its result is awaited or enumerated. Include a propagated failure only when a requirement, test, or verified applicable callee contract establishes the concrete condition and this reader must handle it. Link task guidance to an authoritative error catalog or runbook for exhaustive detail; do not copy the catalog into every page or enumerate plausible failures from memory.

In a review, rank incorrect claims before missing task information, unsafe or undiscoverable information, set-level conflicts, and optional editorial improvements.
