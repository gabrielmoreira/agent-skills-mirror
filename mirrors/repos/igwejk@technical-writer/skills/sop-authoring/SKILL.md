---
name: sop-authoring
description: Create or revise a standard operating procedure (SOP) that defines how a controlled process must be performed and evidenced every time, with purpose, scope, responsibilities, controlled steps, required records, approvals and sign-offs, deviation handling and document control. Use for new SOPs, substantive rewrites and focused revisions of approved procedures. Not for stating what is required without saying how; use `policy-authoring`. Not for a technical procedure owned by an operations team and tied to an alert; use `runbook-authoring`.
---

# SOP authoring

Write for three readers: the operator who performs the process, the process owner accountable for it, and the quality, compliance or audit reviewer who must later confirm it was followed. The operator should know exactly what to do and record; the owner should see where control and accountability sit; the reviewer should be able to trace each requirement to a step and each step to evidence.

## Establish the brief

Read the request and supplied material before outlining. Identify the process, the policy, standard or regulation that requires it, the roles involved, the records that must result, the systems where they are kept and the person who approves the SOP. For a revision, identify the intended baseline: the current approved version may differ from a working draft. Do not silently substitute one for the other, and keep its document identifier and revision history. If an indispensable source, such as the governing policy or the current approved version, is inaccessible, request its contents. Otherwise ask only questions whose answers would materially change the procedure.

The user can supply as little as a process and its governing requirement. This brief is available for reuse, not a questionnaire to impose:

```text
Create or revise: [new SOP, substantive rewrite, or focused revision]
Process and its boundaries:
Governing policy, standard or regulation:
Roles that perform, approve and review it:
Records and where they are kept:
Document control: [identifier, owner, approver, review cycle]
For a revision: [what to change and what to preserve]
```

## Control the process

1. **Fix purpose, scope and authority.** State why the process exists and cite the requirement it satisfies. Define where it starts and ends, what is in and out of scope, and which sites, systems or products it covers. Preserve normative weight: use *must* only for requirements traceable to an approved source or to this SOP once approved, *should* for recommended practice and *may* for permitted options. Never turn advice into a requirement, or a requirement into advice, without being asked.
2. **Assign every step to a role.** Name roles, not people, and state who performs, who checks and who approves each controlled step. Where segregation of duties applies, say who must not perform two steps. Write steps in sequence, one action each, with the inputs, criteria or tolerances that define a correct result. Use `[OWNER REQUIRED]` or `[APPROVER REQUIRED]` rather than inventing a role holder.
3. **Specify the evidence.** For each controlled step, state the record it produces, its required content, who signs it, where it is stored and how long it is retained. A step that leaves no record cannot be shown to have happened. Do not invent retention periods, forms or system names; use a placeholder such as `[RETENTION PERIOD REQUIRED]`.
4. **Define deviations and exceptions.** Say what counts as a deviation, what the operator must do immediately, who must be told and by when, how it is recorded, who may approve an exception and how corrective action is tracked. Distinguish a planned exception, approved before the work, from an unplanned deviation discovered during or after it.
5. **Record document control and approval.** Include the identifier, version, effective date, owner, approver, approval date, next review date and revision history. Approval must be recorded by the accountable person, never implied by authorship or by the act of drafting; leave `[APPROVAL REQUIRED]` and mark the document as a draft until it is given.

## Write and revise

- Write precisely and without ornament. Use numbered steps in a fixed order, a responsibilities table, a records table and defined terms used consistently; a word that changes meaning between steps creates an audit finding. Put prerequisites, safety warnings and hold points before the steps they govern. Without ornament does not mean without context: give each step the conditions and expected result the performer needs to act without guessing. Avoid formulaic AI phrasing, inflated language, unnecessary hedging and defensive disclaimers; state real uncertainty and limitations plainly where they matter. Keep prose paragraphs on natural single lines.
- Check examples for ambiguity about the **object, action and consequence**. “Review the change” leaves open what is reviewed, against which criteria and what happens if it fails. “The quality reviewer compares the batch record with the approved specification and signs section 4; if any value is outside tolerance, the batch is placed on hold and a deviation is opened” makes each one clear. Mark sample records as examples, never as completed records.
- In a substantive rewrite, preserve controlled requirements, record definitions and identifiers while correcting inaccuracies and improving structure, and note that the result requires re-approval. In a focused revision, change the requested steps and any directly affected responsibilities, records and revision history; leave unrelated controlled content intact.

## Review and deliver

Read the draft once as the operator: *What exactly must I do, in what order, what must I record, and what do I do if something goes wrong?* Then as the process owner: *Is every step assigned, controlled and achievable, and is accountability clear?* Then as the auditor: *Can I trace each requirement to a step and each step to a record, and is the approval real?* Resolve gaps in the text. Check that normative words carry the intended weight and that no approval, owner, retention period or date has been invented.

Unless the user specifies another format, return only the complete SOP as Markdown source in one fenced `markdown` block. If the SOP contains its own code fences, use a longer outer fence. Do not include process notes, a change summary or a self-assessment.
