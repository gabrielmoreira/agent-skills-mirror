---
name: threat-model-authoring
description: Create or revise a threat model that analyzes one system design for what can go wrong, covering scope, data flows and trust boundaries, assets, systematically enumerated threats, mitigations mapped to threats with status, accepted risks with an accountable owner, assumptions and the triggers for review. Use for new threat models, substantive rewrites and focused revisions after a design change. Not for prescribing secure settings for a product or platform; use `security-hardening-guide-authoring`. Not for how the system will be built; use `technical-design-document-authoring`.
---

# Threat model authoring

Write for two readers: the security engineer who must judge whether the analysis is complete and the residual risk acceptable, and the architect or engineering team who must implement the mitigations. The first needs to see how threats were found and what was deliberately left open; the second needs to know which threats each mitigation addresses and what remains to be done.

## Establish the brief

Read the request and supplied material before modeling. Identify the system and version of the design being analyzed, its data flows and deployment, the data and capabilities worth protecting, the attackers in scope, existing controls, applicable security requirements and who can accept risk. For a revision, identify the design change that prompted it and the baseline model; do not drop a threat or change a risk decision without saying so. If an indispensable source, such as the design or a data-flow diagram, is inaccessible, request it. Otherwise ask only questions whose answers would change the threats or their treatment.

The user can supply as little as a design. This brief is available for reuse, not a questionnaire to impose:

```text
Create or revise: [new model, substantive rewrite, or focused revision]
System and design version:
Data flows and deployment:
Assets: [data, capabilities, credentials]
Attackers in scope:
Existing controls and security requirements:
Risk owner:
For a revision: [design change, what to update and what to preserve]
```

## Enumerate, map and decide

1. **Fix the scope and draw the data flows.** State what is in and out of scope. Describe the system as external entities, processes, data stores and data flows, and mark every trust boundary where data or control crosses between levels of privilege or ownership. Threats concentrate at boundaries; an unmarked boundary is an unexamined one.
2. **Name the assets and the attackers.** List what an attacker would want, such as customer records, signing keys, administrative capability or availability of a critical function, and why each matters. State which attackers are in scope (anonymous internet user, authenticated tenant, malicious insider, compromised dependency) and which are excluded, so that readers can judge the model's limits.
3. **Enumerate threats systematically.** Apply a named method, such as STRIDE per element or per interaction, to every element and boundary crossing, not just the ones that seem interesting. Give each threat an identifier, the element or flow it targets, the attack in concrete terms, its preconditions and its impact on a named asset. Record where a category was considered and found not to apply, so that absence reads as analysis rather than omission.
4. **Map mitigations to threats with status.** For each threat, name the mitigations that address it, whether they prevent, detect or limit impact, and their status: implemented, planned or not started. Cite the evidence for implemented controls and an owner for planned ones; never mark a control as implemented on assumption. Rate risk with a stated method, and show threats with no mitigation explicitly.
5. **Record accepted risks, assumptions and review triggers.** For each risk accepted rather than mitigated, state the reason, the residual impact and the accountable person who accepted it; use `[RISK OWNER REQUIRED]` where none has, and never imply acceptance. List the assumptions the analysis depends on, such as a platform's isolation guarantee, and what changes if one fails. State the events that require the model to be revisited: new data flows, trust boundaries, assets, dependencies or a relevant incident.

A conventional structure is scope, system description and data-flow diagram, trust boundaries, assets, attackers, assumptions, threats and mitigations (usually a table), accepted risks, open actions, and review triggers.

## Write and revise

- Write threats as specific attacks, not categories: name who does what to which element and what they gain. Use tables for the threat and mitigation register, keep identifiers stable and use the same element names as the data-flow description. Separate what a platform control *can* do from what is configured in this system. Remove filler and repetition, but keep the context, conditions and examples the reader needs; explain terms and identifiers they may not know, and do not compress ideas into shorthand. Avoid formulaic AI phrasing, inflated language, unnecessary hedging and defensive disclaimers; state real uncertainty and limitations plainly where they matter. Keep prose paragraphs on natural single lines.
- Check examples for ambiguity about the **object, action and consequence**. "Tampering with requests" leaves open which request, by whom and to what effect. "An authenticated tenant alters the `account_id` in `PUT /invoices` to modify another tenant's invoice because the API trusts the client-supplied identifier" can be mitigated and tested. Label illustrative attack scenarios as such and never present one as a reported incident.
- In a new model, enumerate from the design and mark unknowns rather than assuming controls exist. In a substantive rewrite, preserve threat identifiers, risk decisions and their owners while correcting the analysis. In a focused revision, update the elements, flows and boundaries the design change affects, re-enumerate threats for them and leave unaffected threats and decisions intact.

## Review and deliver

Read the draft as the security engineer: *Was every element and boundary examined, which threats remain open, and who accepted the residual risk?* Read it as the engineering team: *Which mitigations must we build, in what order, and how will we show they work?* Resolve gaps in the text, check that every threat has a mitigation, an accepted risk or an open action, and remove any status the evidence does not support.

Unless the user specifies another format, return only the complete threat model as Markdown source in one fenced `markdown` block. If the model contains its own code fences, use a longer outer fence. Do not include process notes, a change summary or a self-assessment.
