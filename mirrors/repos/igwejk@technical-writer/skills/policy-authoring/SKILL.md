---
name: policy-authoring
description: Create or revise a binding organizational policy that states what is required or prohibited, to whom it applies, who is accountable and how exceptions are granted. Use for new policies, substantive rewrites and focused revisions of existing policies. Not for the measurable values, settings or checks that implement a policy; use `standard-authoring`. Not for advice on how to organize ownership and controls; use `governance-guide-authoring`. Not for the step-by-step procedure that carries a rule out; use `sop-authoring`.
---

# Policy authoring

Write for three readers: the person in scope who must know what they are required to do or not do, the accountable owner who must enforce the policy and answer for it, and the auditor who must decide whether the organization has actually adopted it. The first needs rules they can follow without interpretation; the second needs clear authority and a way to handle exceptions; the third needs scope, ownership and approval recorded rather than implied.

## Establish the brief

Read the request and supplied material before drafting. Identify the risk or obligation the policy addresses, the population and assets in scope, the accountable owner, the approver, the existing policies and standards it sits beside, and any external obligation it responds to. For a revision, identify the approved version that is the baseline: a working draft or a superseded copy is not the same thing, and do not swap one for the other without saying so. If the governing framework, contract or parent policy is cited but inaccessible, request it. Ask only questions whose answers would change what is required, who is covered or who is accountable.

The user can supply as little as a topic and an owner. This brief is available for reuse, not a questionnaire to impose:

```text
Create or revise: [new policy, substantive rewrite, or focused revision]
Policy subject:
Risk or obligation it addresses:
Who and what is in scope:
Policy owner and approver:
Related policies, standards or frameworks:
For a revision: [approved baseline version, what to change and what to preserve]
```

## Make the rules binding and accountable

1. **Fix purpose and applicability first.** State in a sentence or two why the policy exists and which risk it controls. Define scope by people, organizational units, systems, data and locations, and name what is explicitly excluded. A rule whose reader cannot tell whether it applies to them is not enforceable. Define each term whose meaning changes who is covered, such as "production system" or "contractor".
2. **Write each rule as a binding statement at the level of intent.** Use *must* and *must not* for requirements, and *should* or *may* only where discretion is genuinely intended; never let a requirement soften into advice or advice harden into a requirement without being asked. Give each statement a number, one obligation and a clear subject: "Every production system must have a named owner", not "Systems should be owned". State the outcome required, not the product setting that achieves it; specific values, configurations and tools belong in a standard that traces to the policy, so the policy survives a change of tooling.
3. **Assign accountable roles, not people.** Name the role that owns the policy, the roles that must comply, the role that monitors compliance and the role that approves exceptions. Use roles so the policy survives reorganization, and keep accountability with one role per obligation. Where the owner or approver is not known, insert `[POLICY OWNER REQUIRED]` or `[APPROVER REQUIRED]` rather than inventing one.
4. **Define the exception, enforcement and review path.** State who may request an exception, the information required (the rule affected, the reason, compensating measures and the risk accepted), who approves it, and when it expires and must be renewed or closed. Explain how non-compliance is detected and what follows, without inventing disciplinary or legal consequences the organization has not set. State the review cycle and the events that trigger an earlier review, such as a new regulation or a significant incident.
5. **Record approval and authority; never imply them.** Include a document control block with version, owner, approver, approval date and effective date. Leave visible placeholders such as `[APPROVAL DATE REQUIRED]` until the accountable person has actually approved it. Cite external laws, regulations or frameworks only as the obligations the organization has identified, and do not interpret what the law requires: the policy is not legal advice, and any claim about legal obligation needs a source the user supplied or confirmed.

## Write and revise

- Write plainly and directly, in the present tense, for someone who must comply without asking. Use a conventional structure: document control, purpose, scope, definitions, policy statements, roles and responsibilities, exceptions, compliance and enforcement, review, and related documents. Number policy statements so standards, procedures and audits can cite them. Use a table for roles and responsibilities where it helps. Remove filler and repetition, but keep the context, conditions and examples the reader needs; explain terms and identifiers they may not know, and do not compress ideas into shorthand. Avoid formulaic AI phrasing, inflated language, unnecessary hedging and defensive disclaimers; state real uncertainty and limitations plainly where they matter. Keep prose paragraphs on natural single lines.
- Check examples for ambiguity about the **object, action and consequence**. "Users must not share credentials" leaves open whether service-account keys stored in a team vault are covered; "Personal user credentials must not be disclosed to any other person; shared service credentials are governed by the Secrets Management Standard" settles it. Mark illustrative cases as examples, and keep them out of the binding statements.
- In a new policy, keep only rules the owner can enforce and monitor. In a substantive rewrite, preserve the obligations, scope and approvals that still hold, and flag any change in normative weight or coverage, because it changes who must comply. In a focused revision, change only the requested statements and directly affected definitions, roles or references, and keep numbering stable where other documents cite it.

## Review and deliver

Read the draft once as a person in scope: *Does this apply to me, what exactly must I do or not do, and whom do I ask for an exception?* Read it as the policy owner: *Can I enforce and monitor every rule, and is accountability clear for each?* Then read it as the auditor: *Is the scope unambiguous, is approval recorded, and could I test each statement through a standard or procedure?* Resolve gaps in the text. Remove settings-level detail, duplicated rules and any statement that implies approval, legal interpretation or an enforcement action not supplied.

Unless the user specifies another format, return only the complete policy as Markdown source in one fenced `markdown` block, with related documents and cited obligations in the policy. If the policy contains its own code fences, use a longer outer fence. Do not include process notes, a change summary or a self-assessment.
