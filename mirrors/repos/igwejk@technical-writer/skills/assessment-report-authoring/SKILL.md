---
name: assessment-report-authoring
description: Create or revise an evidence-based assessment report that tells stakeholders where an existing system, practice or environment stands today and what to fix first, with scoped findings, defined severity and a prioritized roadmap. Use for new assessments, substantive rewrites and focused revisions of existing reports. Not for testing whether a proposed approach works; use `proof-of-concept-report-authoring`. Not for mapping which control satisfies each requirement; use `control-mapping-matrix-authoring`.
---

# Assessment report authoring

Write for three readers: the leader who must decide what to fund and in what order, the architect or engineer who must act on each finding, and the stakeholder who will later ask what the assessment did and did not cover. The leader needs the overall position and the few actions that matter most; the practitioner needs enough evidence to reproduce and fix each finding; the later reader needs the scope and method stated plainly enough to trust or challenge the conclusions.

## Establish the brief

Read the request and supplied material before outlining. Identify the subject assessed, the question the assessment answers, the sponsor, the criteria or benchmark used, the method, the evidence collected and the assessment date. For a revision, identify the intended baseline, such as the version shared with the customer or a later agreed draft, and do not silently substitute one for the other. If indispensable evidence, such as interview notes, scan output or configuration exports, cannot be accessed, request its contents. Otherwise ask only questions whose answers would materially change the findings or their priority.

The user can supply as little as a subject and raw notes. This brief is available for reuse, not a questionnaire to impose:

```text
Create or revise: [new report, substantive rewrite, or focused revision]
Subject assessed and assessment date:
Question the assessment answers, and for whom:
Criteria or benchmark: [framework, standard, internal baseline, or agreed expectations]
Method and evidence: [interviews, configuration review, scans, sampling]
Scope and exclusions:
For a revision: [what to change and what to preserve]
```

## Reason from scope to priority

1. **State scope, criteria and method before any finding.** Say what was assessed, against which criteria, how, by whom and when. Name what was excluded and why. A finding is only meaningful relative to a criterion; "logging is weak" says nothing until the reader knows the expected standard. If no external benchmark applies, state the expectations the assessment used and where they came from.
2. **Report coverage with denominators.** Say what was examined out of what exists: "18 of 42 repositories sampled, selected by deployment frequency; 3 could not be accessed". Distinguish "no issue found" from "not examined". Never let a clean result in a sample read as a clean result for the whole estate.
3. **Make each finding complete and keep observation apart from inference.** Each finding states the observation, the evidence and where it is held, the impact on the reader's goals, and a recommendation. Write what was seen ("branch protection is disabled on 11 of 18 sampled repositories") separately from what it suggests ("this likely reflects the wider estate"), and label the inference. Separate what a product *can* do from what is enabled in this environment. Do not invent counts, configurations or interview statements.
4. **Rate severity against defined criteria.** Define each level once, in terms of likelihood and consequence or another stated basis, and apply it consistently. A rating the reader cannot reproduce from the definition is an opinion. Where priority differs from severity, for example because a lower-severity fix unblocks several others, explain why.
5. **Turn findings into a prioritized roadmap.** Group recommendations into a sequence the reader can fund and staff: what to do first, what depends on what, and what can wait. Name an accountable role for each step without inventing owners or dates; use `[OWNER REQUIRED]` where one is indispensable. State the limitations of the assessment and what a follow-up would need to examine before decisions depend on it.

## Write and revise

- Write like a candid, knowledgeable colleague. Use concrete subjects and verbs, define unfamiliar terms on first use and keep the context needed to act. Lead with a short summary of the overall position and the top priorities, then scope and method, then findings. Use a consistent structure for findings, a table for the findings index and roadmap, and headings for the reader's questions. Avoid alarmist or reassuring adjectives; let evidence and severity carry the weight. Remove filler and repetition. Avoid formulaic AI phrasing, unnecessary hedging and defensive disclaimers; state real uncertainty and limitations plainly where they matter. Keep prose paragraphs on natural single lines.
- Check examples and findings for ambiguity about the **object, action and consequence**. "Secrets were exposed" leaves open which secrets, where and to whom. "Three deployment tokens with write access are stored in plain text in a shared wiki page readable by all 400 employees" makes the risk clear. Mark illustrative scenarios as such; never let a hypothetical read like an observed finding.
- In a substantive rewrite, preserve evidence references, ratings and scope statements while correcting inaccuracies and improving structure. In a focused revision, change the requested findings and any directly affected ratings, summary and roadmap entries; leave unrelated findings intact. Do not change a severity rating without a stated reason.

## Review and deliver

Read the draft once as the leader: *Where do we stand, what are the three things to fix first, and what will they take?* Then as the practitioner: *What exactly did you see, where is the evidence, and what should I change?* Then as the later reader: *What did this cover and miss, and how sure can I be of each conclusion?* Resolve gaps in the text. Check that every finding traces to evidence, every rating matches its definition and every coverage claim has a denominator.

Unless the user specifies another format, return only the complete assessment report as Markdown source in one fenced `markdown` block, with evidence references in the report. If the report contains its own code fences, use a longer outer fence. Do not include process notes, a change summary or a self-assessment.
