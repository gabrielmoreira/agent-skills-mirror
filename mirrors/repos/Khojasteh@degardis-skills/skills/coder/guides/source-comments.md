---
title: Source comments and docstrings
applicability:
- When a source comment or docstring is among what the work produces or assesses
- When a change may leave a source comment or docstring untrue
---

Docstrings and documentation comments expose a human-facing local interface contract; ordinary comments preserve an invariant, ownership rule, hazard, external constraint, or enduring rationale that code cannot state clearly.

Before editing comments or docstrings, detect their syntax, generator, build settings, and surrounding convention. Use that generator's tags, links, and verification command; do not import incompatible conventions or replace the documentation tool without an explicit request. When it applies, read [[guide:human-api-documentation]] before drafting or reviewing a docstring or documentation comment.

Ordinary implementation comments are maintained code, not a reasoning log: add one only for a non-obvious invariant, hazard, external constraint, ownership rule, or enduring rationale that code cannot state clearly; omit step-by-step reasoning, alternatives, patch narration, obsolete history, syntax restatement, and comments that merely compensate for unclear structure. Do not restate names, signatures, types, defaults, or enumerations without adding meaning, and prefer a clearer name to a compensating comment.

A comment or docstring is read with the file wherever the repository goes, in another checkout, in a review, or in documentation generated from it, by a reader who has at most the files the repository tracks. Test each one as that reader: can they follow it from those files alone, and does what it states hold where they are? Whatever else it relies on, state in it what its reader needs from that, and leave out what only the work that wrote it needed; a pointer outside those files can add to that statement and never stands in for it. Name a file by its path in the repository. A statement true only where or when that work ran fails the second question, since in the source it reads as a property of the code: a figure measured during the work, for example, holds for the machine, load, and data that produced it. Where cost is the reason the code is as it is, give what makes this form cheaper, such as one query in place of one per row, or the limit the project states for it, and leave the figure out.

If a change leaves a comment or docstring untrue, update it when authorized or report the change incomplete. Validate a changed docstring or documentation comment under [[guide:documentation-validation]]. Merely touching a file that contains comments does not justify rewriting them.
