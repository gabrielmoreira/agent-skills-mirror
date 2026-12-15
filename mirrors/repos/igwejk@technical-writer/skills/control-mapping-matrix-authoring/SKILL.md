---
name: control-mapping-matrix-authoring
description: Create or revise a control-mapping matrix that shows, for each requirement in a framework, regulation, contract or standard, which control addresses it, who owns it, how it is implemented and where the evidence is kept, with gaps and partial coverage stated. Use for new matrices, crosswalks between frameworks, substantive rewrites and focused revisions. Not for judging whether controls operate effectively; use `assessment-report-authoring`. Not for setting the requirements themselves; use `standard-authoring` or `policy-authoring`.
---

# Control-mapping matrix authoring

Write for three readers: the compliance lead who must show how every requirement is covered, the control owner who must know what they are answerable for and what evidence to keep, and the auditor who must find the evidence for a requirement without asking. The first needs complete, honest coverage with gaps visible; the second needs unambiguous ownership; the third needs evidence locations precise enough to retrieve.

## Establish the brief

Read the request and supplied material before building the matrix. Identify the source requirement set and its exact version, the scope (organization, systems, services, period), the internal control catalog or policies and standards available to map against, the owners, and where evidence is stored. For a revision, identify the baseline matrix and the requirement version it mapped; a new framework version is a different source, and do not substitute it without saying so. If the requirement text or control catalog is inaccessible, request it rather than paraphrasing from memory. Ask only questions whose answers would change coverage, ownership or scope.

The user can supply as little as a framework and a list of controls. This brief is available for reuse, not a questionnaire to impose:

```text
Create or revise: [new matrix, crosswalk, substantive rewrite, or focused revision]
Requirement source and version:
Scope: [organization, systems, services, period]
Controls, policies, standards or procedures to map:
Control owners and evidence stores, if known:
For a revision: [baseline matrix, what to change and what to preserve]
```

## Map coverage without claiming effectiveness

1. **Make the requirement the unit of the matrix.** Give each source requirement its own row, with the source identifier and enough of the requirement to be recognizable, so nothing hides in a grouped row. Where a requirement contains several obligations, split it into sub-rows. Every requirement in scope appears, including those with no control; exclusions are listed with the reason and who agreed them.
2. **Name the control, owner, implementation and evidence for each row.** The control is the specific internal measure, cited by its identifier in a policy, standard, SOP or control catalog. The owner is an accountable role. The implementation says briefly how the control is carried out (automated, manual, inherited from a provider) and on which systems. The evidence location points to where an auditor can retrieve the record: a named repository, system, report or ticket queue, not "available on request". Use `[OWNER REQUIRED]` or `[EVIDENCE LOCATION REQUIRED]` rather than inventing one.
3. **State coverage honestly.** Mark each row with a coverage status such as full, partial, gap or not applicable, defined once in the document. For partial coverage, state which part of the requirement is not met. For a gap, say so and, where supplied, record the remediation owner and target; never fill a gap by stretching a loosely related control. Where one control covers many requirements, check that it actually addresses each one.
4. **Describe design, not effectiveness.** The matrix shows how requirements are intended to be covered and where evidence should be found. It does not establish that controls operate effectively, that evidence exists or that the organization is compliant; that is the conclusion of an assessment or audit. Avoid words such as "compliant", "effective" or "verified" unless a supplied test or assessment result supports them, and then cite that result and its date. Keep what a product can do apart from what is enabled in this environment, and mark inherited controls with the provider's attestation as the source.
5. **Keep the matrix traceable and current.** Record the requirement source and version, scope, as-of date, owner and approval. In a crosswalk, map each source requirement to the target requirement and state where the mapping is partial or one-to-many. Note when the matrix must be refreshed, such as a new framework version or a control change.

## Write and revise

- Write tersely and consistently. Use a short introduction giving scope, source and version, as-of date, coverage definitions and owner, followed by the matrix as a simple Markdown table with columns such as requirement ID, requirement, control ID, control, owner, implementation, evidence location, coverage and notes. Add a short gap summary after the table listing every partial and gap row. Keep cells short and consistent; put longer explanation in notes. Terse is not cryptic: write out abbreviations and internal identifiers once, and make sure an auditor can read each row without asking what it means. Avoid formulaic AI phrasing, inflated language, unnecessary hedging and defensive disclaimers; state real uncertainty and limitations plainly where they matter. Keep prose paragraphs on natural single lines.
- Check entries for ambiguity about the **object, action and consequence**. "Access reviews performed" leaves open which access, how often and with what record; "Quarterly review of production administrator accounts; signed review in the access-review ticket queue" does not. Label any illustrative row as an example.
- In a new matrix, map every requirement in scope before refining wording. In a substantive rewrite, preserve identifiers, valid mappings and evidence locations, and flag every change in coverage status. In a focused revision, change only the requested rows and any directly affected summary or gap entries.

## Review and deliver

Read the draft once as the compliance lead: *Is every requirement in scope present, and are partial coverage and gaps stated plainly?* Read it as the control owner: *Which rows am I answerable for, and what evidence must I keep, where?* Then read it as the auditor: *Could I retrieve the evidence for any row from the location given, and does anything claim effectiveness without a tested result?* Resolve gaps in the text. Remove grouped rows, vague evidence locations and any claim of compliance or effectiveness not supported by a cited result.

Unless the user specifies another format, return only the complete matrix document as Markdown source in one fenced `markdown` block, with the requirement source and references in the document. If the document contains its own code fences, use a longer outer fence. Do not include process notes, a change summary or a self-assessment.
