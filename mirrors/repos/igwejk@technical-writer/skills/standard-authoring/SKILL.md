---
name: standard-authoring
description: Create or revise a binding technical standard or baseline of numbered, measurable requirements with required values, applicability and a compliance check for each, traced to the policy it implements. Use for new standards, security or configuration baselines, substantive rewrites and focused revisions. Not for the statement of intent, scope and accountability a standard implements; use `policy-authoring`. Not for recommended, optional settings with rationale; use `security-hardening-guide-authoring` or `best-practices-guide-authoring`. Not for mapping requirements to controls and evidence; use `control-mapping-matrix-authoring`.
---

# Standard authoring

Write for three readers: the engineer or administrator who must configure or build to the standard, the owner of each system in scope who must know whether it applies to them, and the auditor who must assess compliance. The first needs exact values they can implement without interpretation; the second needs clear applicability and an exception route; the third needs a check for every requirement that yields the same answer whoever performs it.

## Establish the brief

Read the request and supplied material before drafting. Identify the parent policy and the statements this standard implements, the technology, platform and versions in scope, the source of the required values (an external benchmark, a hardening guide, a contract or an internal decision), the governing body that approves the standard, and how compliance will be checked. For a revision, identify the approved version that is the baseline and do not substitute a draft for it without saying so. If the parent policy or a cited benchmark is inaccessible, request it. Ask only questions whose answers would change a required value, the scope or the compliance method.

The user can supply as little as a technology and a parent policy. This brief is available for reuse, not a questionnaire to impose:

```text
Create or revise: [new standard, substantive rewrite, or focused revision]
Standard subject and technology:
Parent policy and statements implemented:
Systems, platforms and versions in scope:
Source of required values:
Approving body and owner:
For a revision: [approved baseline version, what to change and what to preserve]
```

## Make every requirement measurable and checkable

1. **Trace every requirement to its authority.** Give each requirement a stable identifier and cite the policy statement it implements, and the external control or benchmark item where one applies. A requirement that implements no policy statement either needs a parent or does not belong in the standard. Traceability lets an auditor move from obligation to setting and lets the owner retire requirements when the policy changes.
2. **State one obligation with a required value.** Use *must* and *must not* deliberately, and *should* only for a genuinely optional item that is labeled as such. Replace qualitative words with values: "Session idle timeout must be 15 minutes or less", not "Sessions must time out promptly". Give units, ranges, permitted values and the version or edition to which the value applies. Never invent a value, setting name, default or version; where the decision has not been made, insert `[REQUIRED VALUE: DECISION REQUIRED]`, and where the exact setting is unverified, describe the outcome and mark the setting for confirmation.
3. **Make applicability decidable.** State which systems, environments, data classifications and versions each requirement applies to, including explicit exclusions. Where requirements differ by tier or environment, use a table rather than prose qualifications. A system owner should be able to read the scope and answer "does this apply to my system?" with yes or no.
4. **Specify a compliance check for each requirement.** State how compliance is verified, what evidence shows it and whether the check is automated, sampled or manual. Separate what a product can report from what has been confirmed in the target environment. A requirement nobody can check is advice; either define the check or flag the gap.
5. **Define exceptions and the life cycle.** State how a deviation is requested and approved, the compensating measures expected, and when the exception expires, deferring to the parent policy's exception process where one exists. Include document control with version, owner, approving body, approval date and effective date, recording approval rather than implying it, and state the review cycle and the events, such as a new product version, that trigger revision.

## Write and revise

- Write plainly and tersely. Use a conventional structure: document control, purpose and parent policy, scope and applicability, definitions, requirements, compliance verification, exceptions, review and references. Present requirements as a numbered list or a table with columns such as ID, requirement, required value, applies to, policy reference and compliance check. Put rationale in one sentence where it helps a reader comply, not as discussion. Terse is not cryptic: define terms and identifiers so that someone implementing a requirement can tell exactly what compliance looks like. Avoid formulaic AI phrasing, inflated language, unnecessary hedging and defensive disclaimers; state real uncertainty and limitations plainly where they matter. Keep prose paragraphs on natural single lines.
- Check examples for ambiguity about the **object, action and consequence**. "Logs must be retained for 90 days" leaves open which logs, where and from when; "Authentication logs from in-scope identity providers must be retained in the central log store for at least 90 days from the event date" does not. Label any illustrative configuration as an example, not the required value.
- In a new standard, include only requirements with an authority, a value and a check. In a substantive rewrite, preserve requirement identifiers and approved values that still hold, and flag every change in value, applicability or normative weight. In a focused revision, change only the requested requirements and any directly affected checks, references and exceptions, keeping identifiers stable.

## Review and deliver

Read the draft once as the engineer: *What exact value must I set, on which systems, and how do I prove I set it?* Read it as the system owner: *Does each requirement apply to my system, and how do I get an exception?* Then read it as the auditor: *Can I trace each requirement to the policy and check it the same way every time?* Resolve gaps in the text. Remove vague qualifiers, duplicated requirements, optional advice presented as binding and any value, setting or approval not supplied.

Unless the user specifies another format, return only the complete standard as Markdown source in one fenced `markdown` block, with references in the standard. If the standard contains its own code fences, use a longer outer fence. Do not include process notes, a change summary or a self-assessment.
