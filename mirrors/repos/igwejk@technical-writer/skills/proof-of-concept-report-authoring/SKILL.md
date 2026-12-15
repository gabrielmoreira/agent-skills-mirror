---
name: proof-of-concept-report-authoring
description: Create or revise a proof-of-concept report that tells sponsors and technical leaders whether a proposed approach worked well enough, against criteria set before testing, to justify further investment, with its limits and a go, no-go or modify recommendation. Use for new reports, substantive rewrites and focused revisions. Not for evaluating what already exists; use `assessment-report-authoring`. Not for describing a production outcome; use `case-study-authoring`.
---

# Proof-of-concept report authoring

Write for three readers: the sponsor deciding whether to invest further, the architect or technical leader who must judge whether the result will hold beyond the experiment, and the team that will build on it. The sponsor needs a clear recommendation and its conditions; the architect needs the setup, results and limits to test that recommendation; the team needs to know what was proven, what was not and what to try next.

## Establish the brief

Read the request and supplied material before outlining. Identify the approach tested, the decision it informs, the hypothesis, the success criteria and when they were agreed, the environment and data used, the duration, and the raw results. For a revision, identify the intended baseline and do not silently substitute one for the other. If the agreed success criteria or the results cannot be accessed, request them; they are indispensable. Otherwise ask only questions whose answers would materially change the recommendation.

The user can supply as little as the approach and the results. This brief is available for reuse, not a questionnaire to impose:

```text
Create or revise: [new report, substantive rewrite, or focused revision]
Approach tested and the decision it informs:
Hypothesis:
Success criteria, and when and by whom they were agreed:
Setup: [environment, data, versions, configuration, duration, participants]
Results and evidence:
For a revision: [what to change and what to preserve]
```

## Reason from criteria to recommendation

1. **Anchor the report in criteria set before testing.** State the hypothesis and each success criterion with its threshold and the date it was agreed. If criteria were defined or changed after results were known, say so; never present them as if they were set in advance. If no criteria were agreed, say that the report can describe behavior but cannot declare success, and mark the gap.
2. **Describe the setup and constraints that bound the result.** Record the environment, versions, configuration, data (synthetic, sampled or production), load, duration and who ran the tests. Note where the setup differs from the intended production context. A reader should be able to tell whether a different team, dataset or scale would plausibly get the same result.
3. **Report results against every criterion, including failures.** For each criterion, give the measured result, the threshold, the verdict and the evidence. Include criteria that failed, were partly met or were not tested, and explain why. Give denominators and conditions: "p95 latency 180 ms over 2,000 requests at 20 concurrent users" is evidence; "fast" is not. Do not round a near miss into a pass or omit an inconvenient run.
4. **State what the proof of concept does not prove.** Name what was out of scope or untested, typically scale, sustained load, production data, security, resilience, operability, cost at volume and integration with real systems. A bounded experiment can show that an approach is feasible; it never shows that it is production-ready. Do not write claims such as "ready for rollout" or "will scale" unless those were tested.
5. **Make the recommendation conditional and actionable.** Recommend go, no-go or modify, and tie it to the results. State the conditions attached to it, the risks carried forward and the next test needed to retire each one. Separate what the evidence shows from the team's judgment. Name an accountable role for each next step without inventing owners or dates; use `[OWNER REQUIRED]` where one is indispensable.

## Write and revise

- Write like a knowledgeable colleague reporting an experiment honestly. Use concrete subjects and verbs, define unfamiliar terms on first use and keep the context needed to act. Lead with the recommendation and a one-paragraph basis, then hypothesis and criteria, setup, results, limitations and next steps. Use a table of criteria, thresholds, results and verdicts. Avoid promotional language. Remove filler and repetition. Avoid formulaic AI phrasing, inflated language, unnecessary hedging and defensive disclaimers; state real uncertainty and limitations plainly where they matter. Keep prose paragraphs on natural single lines.
- Check examples for ambiguity about the **object, action and consequence**. "The migration worked" leaves open what was migrated, how much and with what loss. "The tool converted 120 of 125 sample pipelines without manual edits; the five failures used a custom plugin it does not support" makes the result clear. Label hypothetical figures and projected outcomes as such; never let an extrapolation read like a measured result.
- In a substantive rewrite, preserve the original criteria, measured results and stated limits while correcting inaccuracies and improving structure. In a focused revision, change the requested passages and any directly affected verdicts and recommendation; leave unrelated content intact. Never alter a criterion or threshold to fit a result.

## Review and deliver

Read the draft once as the sponsor: *Should we invest further, on what conditions, and what could still go wrong?* Then as the architect: *Were the criteria fair and set in advance, does the setup resemble reality, and what remains unproven?* Then as the team: *What can we build on, and what must we test next?* Resolve gaps in the text. Check that every criterion has a verdict, every verdict traces to evidence and no sentence implies production readiness.

Unless the user specifies another format, return only the complete proof-of-concept report as Markdown source in one fenced `markdown` block, with evidence references in the report. If the report contains its own code fences, use a longer outer fence. Do not include process notes, a change summary or a self-assessment.
