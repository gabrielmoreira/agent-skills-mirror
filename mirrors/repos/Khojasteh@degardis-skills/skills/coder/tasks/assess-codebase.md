---
title: Assess a codebase and prioritize improvements
cues:
- existing software should be assessed for which improvements it needs and in what order
- the quality of existing code as it stands should be appraised, overall, in a named concern, or against a named standard
goal: An evidence-backed account of the named software surface at the fixed depth, made of the quality of its code, overall, in the named concern, or against the named standard, when the request asks for it and a prioritized roadmap unless the request asks only for that quality, distinguishes inspected, sampled, and unreached parts, and leaves project source unchanged.
knowledge:
- authorized-software-surface
- report-task-limits
- allowances
- project-grounding
- codebase-health-dimensions
guides:
- workspace-integrity
- failure-investigation
- abstraction-boundaries
- structural-cost
- structural-transformations
- removal-and-compatibility
- technology-change
- implementation-modernization
- work-slicing
- identifier-naming
- test-design
- test-failures
- performance-evidence
- documentation-work
- source-comments
- documentation-evidence
- component-architecture
- version-control
- user-interface-work
- interface-contracts
- value-boundaries
- data-and-state
- concurrency-and-resources
- failure-behavior
- security-boundaries
- algorithmic-and-numeric-correctness
- dependency-and-artifact-integrity
- observability-and-diagnostics
- rollout-and-operations
handoffs:
- task: implement-change
  applicability:
  - When the requester authorized carrying out what the assessment recommends, and an established action within that authority changes a project at hand beyond its documentation and is not yet carried out
- task: document-software
  applicability:
  - When the requester authorized carrying out what the assessment recommends, and an established action within that authority changes only project documentation, none of it in code outside any project at hand, and is not yet carried out
- task: write-standalone-code
  applicability:
  - When the requester authorized carrying out what the assessment recommends, and an established action within that authority changes code outside any project at hand and is not yet carried out
---

**Scope and depth.** Before analysis, establish the named surface, its current revision or working tree, the reader who will act on the result, whether the concern is broad or named, and the reading depth. The present codebase is the subject; do not invent a base revision. A narrowed assessment stays within its named concern except where evidence establishes a prerequisite of that concern or a limit on it. Fix the depth before reading units: if it covers the whole mapped surface, inspect every unit in it; otherwise partition the surface and sample from evidence of risk rather than convenience.

**Map.** Map the named surface before prioritizing: use manifests, build and deployment declarations, entry points, configuration, ownership boundaries, and directory structure to identify components and relationships, distinguishing maintained source from generated, vendored, lock, and output material.

**Evidence.** Spend reading from lower-cost, nearer evidence toward implicated code: applicable instructions and requester-supplied material; prior assessments, architecture decisions, and technical-debt registers; recorded CI, build, job, test, coverage, analyzer, audit, profile, and benchmark results; the structural map; change history for frequently changed or repair-heavy areas; targeted risk searches; then the mapped units those signals implicate. Place an unlisted source by its cost and distance from the question, and reuse a prior assessment that still matches the surface by assessing what changed. Do not fully read generated, vendored, lock, minified, or dependency material when its source or a targeted search settles the concern.

Bind recorded evidence to the revision, configuration, date, and scope it can describe. A confirmed revision mismatch makes it unavailable for the present claim; when identity is incomplete, use history to test whether later changes reached its scope where possible, and otherwise carry its currency as an assumption. Record missing evidence in re-readable working state and continue from what exists, lowering confidence only where the missing source matters.

**Commands.** An assessment describes the repository as received. Read the tests and their recorded results instead of running the suites: a test or benchmark run exercises the software, which makes it verification rather than assessment. Run no fix mode, snapshot update, code generation, dependency installation or upgrade, migration, persistent service, or command that mutates application or external state. An adopted build, linter, analyzer, diagnostic, or other command that exercises no behavior runs only when the project has adopted it, its effects are understood and confined to disposable output on the local machine, and each possible result could change a finding, action, or priority; a run wanted only to raise confidence in an established finding does not meet the last of these.

**Stopping.** Set each line of inquiry's stopping condition before reading it: stop when the concern is established or refuted, its affected surface is closed, required evidence is unavailable, or the fixed depth is exhausted and more reading cannot change a finding, action, or priority.

**Dimensions and findings.** A broad assessment follows every material concern the evidence exposes: it weighs the three dimensions every broad assessment weighs and checks what opens each of the seven others, and a dimension that does not open is closed without being shown healthy. A narrowed assessment applies the same finding bar inside its scope. Let the request and observed project state decide which concerns are material rather than a conventional audit checklist, and consult external authority only after a dimension opens and only for a claim its finding needs. The ten dimensions are common owners, not an exhaustive taxonomy: retain another material concern when it meets the same finding bar, with its cause, reaching scenario, impact, and why no named dimension owns it. Admit every candidate under [[principle:finding-evidence]]; architecture labels, code size, dependency age, and hypothetical extensibility are signals, not findings.

**Roadmap.** Unless the request asks only for the quality of the code, recommend actions, and order and detail them, under [[guide:improvement-roadmap]].

Write the result for the reader who will act on it, including a later reader who did not observe the assessment. Name the assessed surface, revision or working tree, intended reader, coverage boundary, and any first action before background. When the request asks for the quality of the surface's code, lead with it: for each dimension in scope, name the established findings it holds by identifier, or state that the covered material showed none or that the dimension did not open, each of which reports coverage rather than health. If the evidence supports no action, say so without implying health for sampled or unreached material. Keep demonstrated defects distinct from the actions that address them, and give a defect a stable identifier when more than one action or later reference needs to point to it. Rank defect severity, when useful, by impact and confidence.

Close with only material that changes what the reader does: unverified risks, unavailable evidence, commands run or skipped where that affects confidence, assumptions and open questions, pre-existing failures, coverage limits, and what was deliberately withheld. Keep those separate from confirmed findings, and, unless the request already authorized carrying out the recommendations, state that implementation needs a separately scoped request. Do not reproduce code or tool output in place of citations.
