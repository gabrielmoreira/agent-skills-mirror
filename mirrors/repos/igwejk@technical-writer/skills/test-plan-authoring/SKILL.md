---
name: test-plan-authoring
description: Create or revise a test or validation plan that defines how a solution will be proven to meet its requirements, with scope, test cases traced to requirement IDs, pass and fail criteria set before testing, environments, data, evidence to capture, entry and exit criteria and defect handling. Use for new test plans, validation or acceptance plans, substantive rewrites and focused revisions. Not for stating what the solution must do; use `requirements-specification-authoring`. Not for reporting the outcome of a bounded experiment; use `proof-of-concept-report-authoring`. Not for judging the state of an existing environment; use `assessment-report-authoring`.
---

# Test plan authoring

Write for three readers: the tester who must run each test and record a result without guessing, the system owner who must decide whether the solution is ready to accept or release, and the quality lead or auditor who must confirm that every requirement was proven and the evidence kept. The first needs exact steps, data and expected results; the second needs criteria that turn results into a decision; the third needs traceability from each requirement to a test and its evidence.

## Establish the brief

Read the request and supplied material before planning. Identify the requirements to be proven and their identifiers and version, the solution and release under test, the test levels or types needed (functional, integration, performance, security, acceptance, validation), the environments and data available, the decision the results will inform, who approves the plan and any regulatory or contractual validation obligation. For a revision, identify the baseline plan and the requirement version it traced to, and do not substitute a newer requirement set without saying so. If the requirements are inaccessible, request them; a test plan without requirements cannot show coverage. Ask only questions whose answers would change scope, criteria or evidence.

The user can supply as little as a requirements document and a release. This brief is available for reuse, not a questionnaire to impose:

```text
Create or revise: [new plan, substantive rewrite, or focused revision]
Solution and release under test:
Requirements source and version:
Test levels or types:
Environments and test data:
Decision the results inform and its approver:
For a revision: [baseline plan, what to change and what to preserve]
```

## Prove each requirement before anyone tests

1. **Bound the scope and say what is not tested.** State which requirements, components, interfaces and configurations are in scope, and list what is out of scope with the reason and the risk it leaves. An unstated exclusion reads as coverage. Name assumptions and dependencies, such as an upstream service or a third-party sandbox, that the plan relies on.
2. **Trace every test case to a requirement ID.** Give each test case an identifier, the requirement IDs it proves, preconditions, data, steps and an expected result specific enough that two testers would agree on the outcome. Include a traceability table from requirement to test cases. Report coverage gaps explicitly: requirements with no test, requirements only partly tested, and requirements that cannot be tested in the available environment, with the consequence for the decision.
3. **Set pass and fail criteria before testing begins.** For each case, define what counts as pass and fail in observable terms, including thresholds, tolerances and the conditions under which they are measured; "responds quickly" is not a criterion, "95th-percentile response under 500 ms at 200 concurrent users in the staging environment" is. Take thresholds from the requirements; never invent one, and insert `[ACCEPTANCE THRESHOLD REQUIRED]` where the requirement is silent. Criteria fixed after results are seen cannot prove anything.
4. **Specify environments, data and evidence.** Describe each test environment and how it differs from production, the test data and how it is obtained, and any data-protection constraint such as a prohibition on copying production records. State the evidence each case must capture (logs, screenshots, output files, signed records), where it is stored and how it is linked to the case and the build or version tested. Separate what a product can do from what is configured in the environment under test.
5. **Define entry, exit and defect handling.** State the entry criteria that must hold before testing starts, the exit criteria that end a test cycle, and the suspension and resumption criteria. Define defect severity levels, who triages them, how a failed case is retested and which unresolved defects block exit. Exit criteria inform an acceptance decision; record who makes that decision and leave approval visible as a placeholder until it is given.

## Write and revise

- Write plainly and precisely, in the imperative for steps. Use a conventional structure: document control, purpose and decision, scope and out of scope, approach, environments and data, entry and exit criteria, test cases, traceability, evidence, defect management, roles, schedule and risks. Use simple Markdown tables for test cases and traceability, and numbered steps inside each case. Do not invent dates, owners or tools. Remove filler and repetition, but keep the context, conditions and examples the reader needs; explain terms and identifiers they may not know, and do not compress ideas into shorthand. Avoid formulaic AI phrasing, inflated language, unnecessary hedging and defensive disclaimers; state real uncertainty and limitations plainly where they matter. Keep prose paragraphs on natural single lines.
- Check test cases for ambiguity about the **object, action and consequence**. "Verify login works" leaves open which user, which method and what result; "Sign in as a standard user with a valid password and MFA; expect the dashboard within 3 seconds and an audit-log entry with the user ID" does not. Mark illustrative cases as examples, and never present an expected result as an observed one.
- In a new plan, trace every in-scope requirement before elaborating steps. In a substantive rewrite, preserve case identifiers, valid traces and agreed criteria, and flag any change in scope or criteria. In a focused revision, change only the requested cases or sections and directly affected traceability, criteria and coverage gaps.

## Review and deliver

Read the draft once as the tester: *Can I set up, run and judge each case, and capture the right evidence, without asking anyone?* Read it as the system owner: *What do the exit criteria let me decide, and what risk remains in the gaps and exclusions?* Then read it as the quality lead or auditor: *Does every requirement trace to a test with criteria set in advance, and will the evidence show which version was tested?* Resolve gaps in the text. Remove vague expected results, untraced cases and any criterion, threshold or approval not supplied.

Unless the user specifies another format, return only the complete test plan as Markdown source in one fenced `markdown` block, with the requirements source and references in the plan. If the plan contains its own code fences, use a longer outer fence. Do not include process notes, a change summary or a self-assessment.
