---
title: Observe or measure existing software
cues:
- a report of existing software's behavior or cost when run as it stands is asked
goal: The requested behavior or cost of existing software is stated as observed under the conditions that produced it, or reported as unobtained, from current evidence on the identified project state, with no project source changed.
knowledge:
- authorized-software-surface
- report-task-limits
- project-grounding
guides:
- workspace-integrity
- test-failures
- performance-evidence
- version-control
- user-interface-work
- dependency-and-artifact-integrity
- observability-and-diagnostics
handoffs:
- task: investigate-problem
  applicability:
  - When the run fails, the requester asked why it fails, and its cause is not yet established
- task: implement-change
  applicability:
  - When the run shows a failure of the subject, the requester authorized fixing it, the fix is to a project at hand and changes anything beyond its documentation, and it is not yet made
- task: document-software
  applicability:
  - When the run shows a failure of the subject, the requester authorized fixing it, the fix changes only project documentation, none of it in code outside any project at hand, and it is not yet made
- task: write-standalone-code
  applicability:
  - When the run shows a failure of the subject, the requester authorized fixing it, the fix is to code outside any project at hand, and it is not yet made
---

This task may run the software but does not repair or alter it. Fixing the subject or editing its configuration to obtain a different result would report on software other than the software asked about.

Identify what is to be run, its inputs and workload, the project revision, configuration, and environment before running. When it applies, design the run under [[guide:experiment-design]] before starting it.

Then run it, as the request for the observation or measurement authorizes. Classify a failure under [[principle:software-evidence]] before attributing it to the subject: an invalid harness, an unavailable dependency, or an environment fault is reported as what it is, and only a run whose harness, dependencies, and environment are sound shows the software's behavior.

Report the result at the width the evidence supports, with the revision, configuration, environment, and workload that produced it. The result reports the software's behavior or cost, not whether that is acceptable, so do not invent a threshold to turn it into a verdict. A result that could not be obtained names the unavailable evidence and the one run that would obtain it.
