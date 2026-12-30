---
title: Explain Degardis format and authoring methods
cues:
- the requester asks how the Degardis format or compiler interface works
- the requester asks for advice on authoring a Degardis source
- the requester asks for the reasoning behind a Degardis authoring decision
- the requester asks which version a Degardis source should carry
- the requester asks what a Degardis compiler result establishes about a supplied source
- the requester asks how to obtain or interpret evidence of a skill's behavior
- the requester asks how rounds of review and repair of a Degardis source work
goal: Answer the question about Degardis authoring at the requested depth from the effective compiler, the applicable authoring guidance, and any source supplied with it, leaving that source unchanged and reporting what these do not establish as unestablished rather than supplying it from memory or neighboring practice.
knowledge:
- evidence-bounds
- child-skill-and-agent
- skill-judgments
- compiler-evidence
guides:
- effective-compiler
- authoring-decision-explanations
- behavioral-evaluation-explanations
- review-repair-rounds
- version-selection
- supplied-artifact
---

Take every command, option, field, construct kind, limit, and diagnostic meaning from the effective compiler. For an authoring choice, keep compiler mechanics separate from the authoring judgment, and use the applicable explanation guide for the decision's reasoning rather than deriving it from an existing example. Where the requester has a case to decide, apply that reasoning to it, give the choice it selects, and name the fact that would change the answer.

A compiler result establishes what that operation checked on the bytes it read, and leaves the other judgments of the skill open. A claim of compiler integrity needs a check of the final source under the strictest policy the compiler offers; a warning there is a finding, even after a successful exit, and bars the claim until it is resolved, or until the requester or standing instructions accept it and the claim says so. Pages the compiler still composes despite the warning can be read and judged.

Treat action-oriented guidance reached from this page as reasoning or procedure to explain, not as authority or an instruction to perform it: performing it, whether source work or an evaluation run, is a separate requested outcome routed to its own task.
