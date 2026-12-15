---
name: security-hardening-guide-authoring
description: Create or revise a security hardening guide that recommends settings to reduce a product's or platform's attack surface, tying each setting to a threat, its rationale, usability impact, default and recommended values, verification method and exceptions. Use for new guides, substantive rewrites and focused revisions of hardening or secure-configuration guidance. Not for a binding, audited baseline with required values; use `standard-authoring`. Not for analyzing the threats to one specific design; use `threat-model-authoring`. Not for a neutral list of every setting and its values; use `configuration-reference-authoring`.
---

# Security hardening guide authoring

Write for two readers: the security engineer who must decide which settings to adopt and defend that choice, and the administrator who will apply and maintain them. The security engineer needs to know which threat each setting addresses, what it costs and what risk remains. The administrator needs to know the exact setting, how to apply it safely, how to confirm it took effect and what breaks if it is wrong.

## Establish the brief

Read the request and supplied material before outlining. Identify the product or platform and its versions, the deployment type, the threats or incidents that prompted the guide, any threat model or assessment, the environment's constraints and any framework the reader may later map to. For a revision, identify the intended baseline: settings may have changed name, default or effect since the guide was written. Do not silently substitute one version for another. If indispensable product documentation or a configuration export is inaccessible, request it. Otherwise ask only questions whose answers would materially change the guide.

The user can supply as little as a product and a concern. This brief is available for reuse, not a questionnaire to impose:

```text
Create or revise: [new guide, substantive rewrite, or focused revision]
Product, versions and deployment type:
Threats or concerns to address:
Who adopts and who applies the settings:
Sources: [vendor docs, threat model, assessment, benchmarks]
Constraints, if relevant: [legacy clients, regulated data, user population]
For a revision: [what to change and what to preserve]
```

## Tie every setting to a threat

1. **Start each recommendation from the threat.** State what an attacker could do without the setting and what the setting prevents, detects or limits. A setting with no threat attached cannot be prioritized or defended, and a list of switches invites readers to adopt all of them or none. Group settings by threat or attack path, and rank them by the risk they reduce relative to their cost.
2. **Give the default, the recommended value and the reason for the difference.** For each setting, state the product's default for the stated version and deployment type, the recommended value and why. Trace defaults and setting behavior to authoritative documentation; never invent setting names, values, paths or commands. Where behavior differs by version, edition or deployment type, say so. Insert a visible placeholder such as `[SETTING NAME REQUIRED]` rather than guessing.
3. **State the impact and trade-off honestly.** Say what the setting may break or slow down: legacy clients, automation, integrations, user workflows or recovery procedures. Recommend a staged rollout, audit-only mode or pilot group where the product supports one. A setting that silently locks out administrators or breaks backups does more harm than the threat it addresses.
4. **Make each setting verifiable.** Give a method to confirm the setting is in effect, such as a query, an API call, a policy report or an observable behavior, and the result that indicates success. Distinguish confirming the configuration from confirming the protection; where possible, describe a safe test that shows the control works. Say how drift would be detected.
5. **Recommend; do not mandate.** A hardening guide advises. Use *should* and *consider* for recommendations and reserve *must* for technical facts, such as a dependency between settings. Describe when an exception is reasonable, the compensating control to apply and what residual risk remains. If the reader needs a binding baseline, point to a standard derived from this guide rather than writing requirements here.

## Write and revise

- Write like a security engineer briefing an administrator they trust. Present each setting consistently, for example threat, recommendation, default, recommended value, impact, how to apply, how to verify and exceptions, and use a summary table for quick review. Put commands and configuration in code blocks with the shell or file named. Remove filler and repetition, but keep the context, conditions and examples the reader needs; explain terms and identifiers they may not know, and do not compress ideas into shorthand. Avoid formulaic AI phrasing, inflated language, unnecessary hedging and defensive disclaimers; state real uncertainty and limitations plainly where they matter. Keep prose paragraphs on natural single lines.
- Check examples for ambiguity about the **object, action and consequence**. “Disable legacy authentication” leaves open which protocols, for whom and what stops working. “Block basic authentication for mailbox protocols for all users except the listed service account; older mail clients that cannot use modern authentication will stop syncing” makes all three clear. Mark illustrative attack scenarios as such; never let a hypothetical read like a reported incident.
- In a substantive rewrite, preserve verified settings, rationale and known breakages while restructuring around threats and updating for current versions. In a focused revision, change the requested settings and anything they affect, such as dependent settings, verification or exceptions; leave unrelated content intact.

## Review and deliver

Read the draft once as the security engineer: *Which threats does this address, which settings matter most, and what risk remains if we grant an exception?* Then read it as the administrator: *Exactly what do I change, what might it break, and how do I prove it is in effect?* Resolve gaps in the text. Check that every setting has a threat, a stated default, a verification method and a version, and that no recommendation reads as a mandate.

Unless the user specifies another format, return only the complete security hardening guide as Markdown source in one fenced `markdown` block, with supporting references in the guide. If the guide contains its own code fences, use a longer outer fence. Do not include process notes, a change summary or a self-assessment.
