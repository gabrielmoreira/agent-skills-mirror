---
name: implementation-guide-authoring
description: Create or revise a production implementation guide that takes delivery engineers, customer platform teams or partners from prerequisites to a deployed, verified solution, in phases with entry and exit criteria, decisions, verification and recovery. Use for new guides, substantive rewrites and focused revisions of deployment guidance. Not for a learning exercise in a sandbox; use `tutorial-authoring`. Not for a single task on a running system; use `how-to-guide-authoring`. Not for the design of one specific system; use `technical-design-document-authoring`.
---

# Implementation guide authoring

Write for two readers: the engineer who will deploy the solution into a real environment, and the solution or platform owner who must accept it. The engineer needs to know what must be true before starting, what to do in each phase, which choices are theirs and how to tell that each phase worked. The owner needs to know what the deployment will change, what it depends on and what state counts as done.

## Establish the brief

Read the request and supplied material before outlining. Identify the solution, target environment, deployment model, audience's starting skills, scope and the product versions in play. For a revision, identify the intended baseline: the current published guide may differ from a newer tested procedure. Do not silently substitute one for the other. If indispensable material such as tested commands, an architecture or a configuration export is inaccessible, request it. Otherwise ask only questions whose answers would materially change the guide.

The user can supply as little as a solution and a target environment. This brief is available for reuse, not a questionnaire to impose:

```text
Create or revise: [new guide, substantive rewrite, or focused revision]
Solution and end state:
Target environment and deployment model: [cloud, on-premises, hybrid; topology]
Who deploys and who accepts:
Product versions and sources: [docs, tested scripts, reference architecture]
Scope and constraints, if relevant: [exclusions, regions, compliance, length]
For a revision: [what to change and what to preserve]
```

## Build the guide for production

1. **Make prerequisites checkable.** List what must exist before step one: accounts, licenses, roles and the exact permissions each step needs, network paths, ports, DNS, certificates, quotas, client tools and their versions, and data or integrations the solution depends on. Give a way to confirm each one. A prerequisite discovered halfway through a deployment usually means a change request, a delay or an over-privileged workaround.
2. **Divide the work into phases with entry and exit criteria.** Each phase should end in a state the reader can observe and could stop at safely. State what must be true to start, what the phase changes and what evidence shows it finished, such as a healthy endpoint, a successful test sign-in or a log entry. Put a verification step after each phase, not only at the end, so a failure is found where it was caused.
3. **Surface the deployer's decisions.** Identify choices the reader must make, such as identity provider, sizing, region, high availability, network isolation or naming, and place each where it first takes effect. Give the options, the consequence of each, the default where one exists and whether the choice is hard to reverse later. Do not hide a decision inside a sample value.
4. **Plan for failure and recovery.** For steps that commonly fail or are expensive to undo, describe the symptom, the likely cause and how to recover or roll back. Say which changes are destructive or irreversible before the reader makes them. Cover what the deployment leaves behind for operations: monitoring, backups, credentials to rotate and the runbooks that should follow.
5. **Keep every command and value tested and traceable.** Never invent commands, flags, settings, API behavior or default values. Use commands from tested scripts or authoritative documentation and state the versions and date they were tested against. Separate what the product *can* do from what this guide configures. Where an exact value is unknown, insert a visible placeholder such as `[TESTED COMMAND REQUIRED]` rather than a plausible guess. Mark sample names, addresses and secrets as examples and never include real credentials.

## Write and revise

- Write like an experienced delivery engineer briefing a colleague. Use imperative numbered steps where order matters, one action per step, with the expected result after it. Put commands and configuration in code blocks with the shell or file named, and explain parameters the reader must change. Use tables for prerequisites and decision options. Remove filler and repetition, but keep the context, conditions and examples the reader needs; explain terms and identifiers they may not know, and do not compress ideas into shorthand. Avoid formulaic AI phrasing, inflated language, unnecessary hedging and defensive disclaimers; state real uncertainty and limitations plainly where they matter. Keep prose paragraphs on natural single lines.
- Check examples for ambiguity about the **object, action and consequence**. “Configure the connector” leaves open which connector, where and what changes. “On the gateway host, register the connector with the tenant; the host then accepts outbound traffic only to the listed endpoints” makes all three clear. Label illustrative values as examples.
- In a substantive rewrite, preserve tested steps, verified values and hard-won warnings while restructuring into phases and correcting inaccuracies. In a focused revision, change the requested steps and anything they affect downstream, such as later verification, prerequisites or rollback; leave unrelated content intact.

## Review and deliver

Read the draft once as the deployer: *Can I confirm every prerequisite before I start, do I know which decisions are mine, and how do I tell after each phase that it worked or how to recover?* Then read it as the accepting owner: *What will this change in my environment, what does it depend on, and what evidence shows the deployment is complete?* Resolve gaps in the text. Check that versions are stated, that no command or value is invented and that irreversible steps are flagged before they occur.

Unless the user specifies another format, return only the complete implementation guide as Markdown source in one fenced `markdown` block, with supporting references in the guide. If the guide contains its own code fences, use a longer outer fence. Do not include process notes, a change summary or a self-assessment.
