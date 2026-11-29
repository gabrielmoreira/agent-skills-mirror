---
name: neuromancer-code-hygiene
description: Use for a read-only code maintainability assessment, a material refactor, or a change whose safe implementation depends on understanding difficult code. Rank evidence-backed findings and propose verifiable refactor slices.
---
# neuromancer-code-hygiene

Read [the doctrine](references/doctrine.md) before acting. Use [the maintainability rubric](references/maintainability-rubric.md) to assess the affected code and [the assessment record](references/assessment-record.md) when a durable finding or handoff is needed. Preserve source and governance records during assessment.

1. Establish scope, revision, and the change the team needs to make. Identify the languages, frameworks, entry points, owners, and native build, test, and analysis tools. Read the applicable contract and local conventions. Record representative paths, exclusions, and verification limits. Focus on owned source and related configuration. Include generated or vendored code when it bears on the requested assessment.
2. Trace relevant behavior through dependencies, state changes, side effects, and tests. Look for actual change friction and opportunities to preserve behavior safely. A metric or smell suggests a path to inspect. Support findings with code, configuration, test, or runtime evidence. Use authorized isolated checks and [shared verification guidance](../neuromancer-review/references/verification.md) when checks are needed.
3. Rank findings by the consequences of changing the code, their scope, and the strength of the evidence. Link each finding to affected locations, the behavior to preserve, and a practical verification method. Identify an approved invariant when one applies. Record missing evidence and keep findings distinct from proposals. Use an optional weighted scorecard for broad or comparable repeat assessments.
4. For requested refactor planning, propose independent increments with dependencies and acceptance evidence. Where coverage is weak, propose focused characterization checks that demonstrate current observable behavior before changing it. Send behavior changes to `neuromancer-specify`, changes to approved boundaries or ownership to `neuromancer-design`, and material trust-boundary changes to `neuromancer-threat-model`. Send requested deviations to `neuromancer-exception`. Give `neuromancer-plan` the resulting proposals and verification prerequisites. Approved, ready work uses `neuromancer-implement` under the project's rules.
5. For reassessment, compare the affected scope with the original findings and verification baseline. Report fixed, remaining, and newly observed issues, and identify coverage changes. Give `neuromancer-review` the supporting evidence where review applies. The project's authorized delivery or review workflow records closure.

Return findings in the response for a report-only request. Save a scoped assessment or proposed plan in the project's existing records when the request includes those artifacts.

Use `neuromancer-test-hygiene` when substantial concerns involve test redundancy, brittle assertions, rot, flakiness, or suite maintenance cost. Keep the source-maintainability findings and the test-protection assessment linked within the requested scope. Do not turn every code assessment into a suite-wide audit.
