---
title: Create or revise software documentation
cues:
- project documentation, such as documents, comments, or docstrings, rather than text the running software shows, should be written or changed
goal: The authorized project documentation states the requested software behavior or procedure from established sources of truth, reaches its intended reader, passes evidence sensitive to the reader path, and leaves executable software, including the text it displays or emits, and operational state unchanged.
knowledge:
- authorized-software-surface
- allowances
- project-grounding
guides:
- workspace-integrity
- change-sites
- work-slicing
- performance-evidence
- documentation-work
- source-comments
- documentation-evidence
- version-control
- change-descriptions
- user-interface-work
- interface-contracts
- security-boundaries
- algorithmic-and-numeric-correctness
- dependency-and-artifact-integrity
- observability-and-diagnostics
handoffs:
- task: implement-change
  applicability:
  - When the documentation cannot be made true without changing the executable software of a project at hand, the requester authorized that change, and it is not yet made
- task: write-standalone-code
  applicability:
  - When the documentation cannot be made true without changing code outside any project at hand, the requester authorized that change, and it is not yet made
---

This task's writable surface is the documentation prose, source comments, docstrings, examples, and documentation configuration the request authorizes. Text the running software displays or emits, such as interface copy, messages, and command-line help, lies outside it even when only its wording changes: tests, translations, and consumers that parse it depend on that text, so changing it is a software change verified as one.

Establish the intended reader, the task or decision the material must support, the current software behavior it describes, and the project location that owns that reader path. Map only the components, boundaries, data or control paths, extension points, operating procedures, and verification mechanisms that the documentation outcome consumes. Establish each claim from declarations, configuration, tests, help, history, and implementation paths as it needs, under [[guide:documentation-evidence]].

Decide the reader contract and the evidence that will show the material serves it before drafting, under [[guide:documentation-work]] and [[guide:source-comments]] when they apply. Verify links, examples, generated results, or other reader-visible behavior with the narrowest evidence sensitive to them, and reconcile every page or navigation edge whose truth changed. A failed check or discovered contradiction reopens the claim, scope, or source decision that produced it rather than authorizing a code change to make the documentation true.

When more than one independently verifiable documentation slice is required, order shared concepts and prerequisites before the pages that depend on them. After the slices pass, follow the combined reader path and inspect the complete documentation diff for unsupported claims, duplication, stale navigation, temporary artifacts, and accidental executable changes.

Report what the intended reader can now do or understand, the documentation surface changed, the decisive validation, and any software or operational mismatch that remains outside this task's write authority.
