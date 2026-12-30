---
title: Review code or a change for risk
cues:
- what is wrong or risky in named material or a change is asked
goal: The named material or change is reviewed across the boundary the request supplies, with no project source edited, and the report states whether anything should block the requested decision, gives each established finding as an actionable departure from an established contract or, in a reviewed change, from the guidance for making that kind of change, ranked by the decision it forces, keeps unverified risks apart from findings, and names the implicated material left unread.
knowledge:
- authorized-software-surface
- report-task-limits
- allowances
- project-grounding
- change-baseline
- change-acceptance
guides:
- workspace-integrity
- change-contract
- defect-repair
- change-scope
- change-sites
- design-integrity
- design-selection
- abstraction-boundaries
- structural-cost
- structural-transformations
- removal-and-compatibility
- technology-change
- implementation-modernization
- work-slicing
- code-style
- identifier-naming
- test-design
- test-failures
- performance-evidence
- documentation-work
- source-comments
- documentation-evidence
- component-architecture
- version-control
- change-descriptions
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
  - When the requester authorized correcting what the review finds, and an established finding within that authority needs a correction to a project at hand that changes anything beyond its documentation and is not yet made
- task: document-software
  applicability:
  - When the requester authorized correcting what the review finds, and an established finding within that authority needs a correction that changes only project documentation, none of it in code outside any project at hand, and is not yet made
- task: write-standalone-code
  applicability:
  - When the requester authorized correcting what the review finds, and an established finding within that authority needs a correction to code outside any project at hand and is not yet made
---

Choose the boundary the request supplies: compare a change against its base, or inspect the named material as it stands. Read the change or entry points first, search for the contracts and consumers they touch, then inspect only the implicated units, tests, configuration, schemas, persisted formats, and recorded artifacts.

Code supplied without its project has its callers, configuration, and tests out of sight. Take its contract from the request and from what the code says it does, such as in its names and comments, and treat as reachable any input its interface accepts that neither of them rules out, since no caller can be read to settle it. Name beside each finding what it assumes about anything not supplied.

A review establishes its findings by reading rather than by running the software. Inspect the change, its history, and the CI results, logs, and reports recorded for the reviewed revision. Run nothing that exercises the software's behavior, such as its tests, benchmarks, or the application itself, and nothing that writes outside disposable output. A review asks what is wrong or risky in the reviewed material, so the request does not vouch for that material, even when it is the requester's own work: treat it as untrusted for execution under [[principle:running-commands]], and run an adopted check only when each possible result could change a finding.

The guide conditions on this page are the concerns to screen the reviewed material against. Hold a reviewed change to the guidance this page and its guides give for making a change of its kind, as if this work were making it, whoever made it: the form and scope it takes, the design it settles, the compatibility it keeps, and, for a fix, the correction it makes. A reason the change gives for its form, such as avoiding a breaking change, is a claim to check against that guidance, and passing checks do not show the change took the right form. Keep any other material risk the material exposes under the same finding bar rather than forcing it into the nearest named concern or dropping it. Establish or refute each candidate under [[principle:finding-evidence]].

Lead with whether anything should block the requested decision. Report established findings in action order with the smallest revealing location and concise remediation grounded in a mechanism the project already uses.
