---
name: governance-guide-authoring
description: Create or revise a governance guide that advises platform owners, security leads and architects how to organize ownership, decision rights, controls, exceptions and metrics for a platform or practice, with control options and trade-offs proportionate to risk. Use for new guides, substantive rewrites and focused revisions of governance or operating-model guidance. Not for the binding rule an organization adopts; use `policy-authoring`. Not for exact, measurable required values; use `standard-authoring`. Not for arguing whether to adopt an approach at all; use `whitepaper-authoring`.
---

# Governance guide authoring

Write for two readers: the platform owner or leader who must decide how the platform or practice will be governed, and the security lead, architect or team lead who will operate that governance day to day. The leader needs to know which decisions to make, the options and what each costs in control, speed and staffing. The operator needs to know who decides what, which controls run where, how exceptions are handled and how to tell whether governance is working.

## Establish the brief

Read the request and supplied material before outlining. Identify the platform or practice, the organization's size and structure, the risks governance must address, existing policies, standards or regulatory obligations, the current operating model and its pain points. For a revision, identify the intended baseline: the documented model may differ from what teams actually do. Do not silently substitute one for the other. If an indispensable source such as an existing policy or org model is inaccessible, request it. Otherwise ask only questions whose answers would materially change the guide.

The user can supply as little as a platform and a concern. This brief is available for reuse, not a questionnaire to impose:

```text
Create or revise: [new guide, substantive rewrite, or focused revision]
Platform or practice:
Organization shape: [size, central vs. federated teams, business units]
Risks and obligations to address:
Who decides the model and who operates it:
Existing policies, standards or sources:
For a revision: [what to change and what to preserve]
```

## Advise on how to govern

1. **Make decision rights explicit.** For each recurring decision, such as creating resources, granting access, approving integrations, changing shared configuration or accepting risk, name the role that decides, who is consulted and who is informed. Distinguish central from delegated decisions and say what a team may do without asking. Governance fails most often where two roles each assume the other decides. Use roles, not named people, and never invent owners or approvals; insert `[OWNER REQUIRED]` where an indispensable owner is unknown.
2. **Offer control options with their trade-offs.** For each risk, describe credible ways to control it, such as preventive enforcement, automated detection, review gates, guardrail defaults or education, and what each costs in friction, staffing and coverage. Separate what the platform *can* enforce from what the reader has enabled, and trace capability claims to current documentation. Recommend an option and say when another is better.
3. **Keep controls proportionate to risk.** Match the strength of a control to the impact and likelihood of what it prevents, and prefer automated guardrails over manual approval where they give equivalent assurance. A review gate on every low-risk change teaches teams to route around governance. A one-time migration problem is not by itself a reason for a permanent control.
4. **Design the exception process.** Explain who can request and grant an exception, what information and compensating controls are required, how long it lasts, how it is recorded and when it is reviewed or expires. An exception process that is slow or invisible produces unrecorded exceptions.
5. **Measure whether governance works.** Propose metrics tied to outcomes, such as time to grant access, share of resources covered by guardrails, open exceptions past expiry or policy violations found by detection, and define each metric's source, denominator, period and the decision it informs. Label example targets as illustrations, not commitments. Describe how and when the model itself is reviewed.

## Write and revise

- Write like an experienced platform owner advising a peer. The guide advises; it does not bind. Use *recommend*, *should* and *consider*, and do not turn advice into policy language unless asked. Where the reader will need a binding rule, point to the policy or standard that should be derived from the guide and the accountable approver it needs. Use tables for decision rights and control options. Remove filler and repetition, but keep the context, conditions and examples the reader needs; explain terms and identifiers they may not know, and do not compress ideas into shorthand. Avoid formulaic AI phrasing, inflated language, unnecessary hedging and defensive disclaimers; state real uncertainty and limitations plainly where they matter. Keep prose paragraphs on natural single lines.
- Check examples for ambiguity about the **object, action and consequence**. “Require approval for new integrations” leaves open who approves, which integrations and what happens meanwhile. “Organization owners approve third-party apps that request write access to repositories; until then, the request waits in a queue visible to the requester” makes all three clear. Mark illustrative scenarios as such.
- In a substantive rewrite, preserve the organization's real constraints, agreed decisions and useful controls while restructuring and correcting. In a focused revision, change the requested sections and any affected decision rights, controls, exceptions or metrics; leave unrelated content intact.

## Review and deliver

Read the draft once as the leader adopting the model: *Which decisions am I being asked to make, what does each option cost, and is the control proportionate to the risk?* Then read it as the operator: *Who decides this, what do I do when someone needs an exception, and how will I know governance is working?* Resolve gaps in the text. Check that no advice reads as a binding rule, that no owner or approval is invented and that every control has a stated reason.

Unless the user specifies another format, return only the complete governance guide as Markdown source in one fenced `markdown` block, with supporting references in the guide. If the guide contains its own code fences, use a longer outer fence. Do not include process notes, a change summary or a self-assessment.
